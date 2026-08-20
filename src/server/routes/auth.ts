import express, { Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getDatabase, saveDatabase, generateUUID } from '../db.js';
import { generateToken, authenticateToken, AuthRequest, isEmailVerificationRequired } from '../auth.js';
import {
  generateSecureToken,
  generateNumericOTP,
  hashToken,
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendEmailOTP
} from '../email.js';
import { createRateLimiter } from '../rateLimit.js';

const router = express.Router();

// Rate limiters
const loginLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 10, message: 'Too many login attempts. Please try again in 15 minutes.' });
const resetPasswordLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 5, message: 'Too many password reset requests. Please wait a few minutes.' });
const resendVerificationLimiter = createRateLimiter({ windowMs: 5 * 60 * 1000, max: 3, message: 'Too many verification requests. Please wait 5 minutes.' });
const otpLimiter = createRateLimiter({ windowMs: 5 * 60 * 1000, max: 3, message: 'Too many OTP requests. Please wait 5 minutes.' });

// GET /api/auth/check-username?username=...
router.get('/check-username', async (req, res: Response) => {
  try {
    const rawUsername = (req.query.username as string || '').trim().toLowerCase();

    if (!rawUsername) {
      res.status(400).json({ error: 'Username query parameter is required' });
      return;
    }

    if (rawUsername.length < 3) {
      res.status(400).json({ available: false, error: 'Username must be at least 3 characters long' });
      return;
    }

    if (rawUsername.length > 20) {
      res.status(400).json({ available: false, error: 'Username must not exceed 20 characters' });
      return;
    }

    if (!/^[a-zA-Z0-9_]+$/.test(rawUsername)) {
      res.status(400).json({ available: false, error: 'Username can only contain letters, numbers, and underscores' });
      return;
    }

    const db = await getDatabase();
    const result = await db.exec(`SELECT id FROM users WHERE LOWER(username) = ?`, [rawUsername]);

    if (result.length > 0 && result[0].values.length > 0) {
      // Username taken, generate and verify smart suggestions
      const potentialSuggestions = [
        `${rawUsername}01`,
        `${rawUsername}_dev`,
        `${rawUsername}hq`,
        `${rawUsername}builds`,
        `${rawUsername}_pro`,
        `${rawUsername}${Math.floor(Math.random() * 99)}`
      ];

      const validSuggestions: string[] = [];
      for (const suggestion of potentialSuggestions) {
        if (validSuggestions.length >= 3) break;
        const check = await db.exec(`SELECT id FROM users WHERE LOWER(username) = ?`, [suggestion.toLowerCase()]);
        if (check.length === 0 || check[0].values.length === 0) {
          validSuggestions.push(suggestion);
        }
      }

      res.json({
        available: false,
        message: 'That username is already taken.',
        suggestions: validSuggestions
      });
      return;
    }

    res.json({ available: true, message: 'Username available' });
  } catch (err: any) {
    console.error('Check username error:', err);
    res.status(500).json({ error: 'Server error checking username availability' });
  }
});

// POST /api/auth/signup
router.post('/signup', async (req, res: Response) => {
  try {
    const { email, password, fullName, username, phoneNumber } = req.body;

    if (!email || !password || !fullName || !username) {
      res.status(400).json({ error: 'All fields (email, password, fullName, username) are required' });
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedUsername = username.trim().toLowerCase();
    const trimmedPhone = phoneNumber ? phoneNumber.trim() : null;

    if (!trimmedEmail.includes('@') || password.length < 6) {
      res.status(400).json({ error: 'Invalid email or password must be at least 6 characters' });
      return;
    }

    if (trimmedUsername.length < 3 || trimmedUsername.length > 20 || !/^[a-zA-Z0-9_]+$/.test(trimmedUsername)) {
      res.status(400).json({ error: 'Username must be 3-20 characters long and contain only letters, numbers, and underscores' });
      return;
    }

    const db = await getDatabase();

    // Enforce database uniqueness
    const existing = await db.exec(
      `SELECT id, email, username FROM users WHERE LOWER(email) = ? OR LOWER(username) = ?`,
      [trimmedEmail, trimmedUsername]
    );

    if (existing.length > 0 && existing[0].values.length > 0) {
      const match = existing[0].values[0];
      if ((match[1] as string).toLowerCase() === trimmedEmail) {
        res.status(400).json({ error: 'An account with this email already exists' });
        return;
      }
      if ((match[2] as string).toLowerCase() === trimmedUsername) {
        res.status(400).json({ error: 'That username is already taken.' });
        return;
      }
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const userId = generateUUID();
    const now = new Date();
    const nowIso = now.toISOString();

    // Check user count for admin allocation
    const userCountRes = await db.exec(`SELECT COUNT(*) FROM users;`);
    const totalUsers = (userCountRes[0]?.values[0][0] as number) || 0;
    const adminEmail = process.env.ADMIN_EMAIL ? process.env.ADMIN_EMAIL.trim().toLowerCase() : null;
    const isAdmin = (adminEmail && trimmedEmail === adminEmail) || totalUsers === 0 ? 1 : 0;

    const verificationRequired = isEmailVerificationRequired();
    const emailVerifiedVal = verificationRequired ? 0 : 1;

    // Generate email verification token
    const rawVerificationToken = generateSecureToken(32);
    const verificationTokenHash = hashToken(rawVerificationToken);
    const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString(); // 24 hours

    try {
      await db.run(
        `INSERT INTO users (
          id, email, password_hash, full_name, username, is_admin,
          email_verified, phone_number, phone_verified,
          verification_token_hash, verification_token_expires_at,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId, trimmedEmail, passwordHash, fullName.trim(), trimmedUsername, isAdmin,
          emailVerifiedVal, trimmedPhone, 0,
          verificationTokenHash, expiresAt,
          nowIso, nowIso
        ]
      );
    } catch (insertErr: any) {
      const isUniqueConstraint = insertErr.code === '23505' || insertErr.code === 'SQLITE_CONSTRAINT' || (insertErr.message && insertErr.message.toLowerCase().includes('unique'));
      if (isUniqueConstraint) {
        const retryExisting = await db.exec(
          `SELECT email, username FROM users WHERE LOWER(email) = ? OR LOWER(username) = ?`,
          [trimmedEmail, trimmedUsername]
        );
        if (retryExisting.length > 0 && retryExisting[0].values.length > 0) {
          const match = retryExisting[0].values[0];
          if ((match[0] as string).toLowerCase() === trimmedEmail) {
            res.status(400).json({ error: 'An account with this email already exists' });
            return;
          }
          if ((match[1] as string).toLowerCase() === trimmedUsername) {
            res.status(400).json({ error: 'That username is already taken.' });
            return;
          }
        }
      }
      throw insertErr;
    }

    // Create profile
    await db.run(
      `INSERT INTO profiles (user_id, avatar_url, bio, experience_level, availability, location, timezone, portfolio_url, github_url, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        `https://api.dicebear.com/7.x/identicon/svg?seed=${trimmedUsername}`,
        '',
        'Intermediate',
        'Flexible',
        '',
        '',
        '',
        '',
        nowIso,
        nowIso
      ]
    );

    saveDatabase();

    // Send verification email only if required
    if (verificationRequired) {
      await sendVerificationEmail(trimmedEmail, fullName.trim(), rawVerificationToken);
    }

    const token = generateToken(userId, trimmedEmail);

    const user = {
      id: userId,
      email: trimmedEmail,
      fullName: fullName.trim(),
      username: trimmedUsername,
      isAdmin: isAdmin === 1,
      emailVerified: emailVerifiedVal === 1,
      phoneNumber: trimmedPhone || undefined,
      phoneVerified: false,
      createdAt: nowIso,
      updatedAt: nowIso
    };

    const profile = {
      userId,
      avatarUrl: `https://api.dicebear.com/7.x/identicon/svg?seed=${trimmedUsername}`,
      bio: '',
      experienceLevel: 'Intermediate',
      availability: 'Flexible',
      location: '',
      timezone: '',
      portfolioUrl: '',
      githubUrl: '',
      createdAt: nowIso,
      updatedAt: nowIso
    };

    res.status(201).json({
      token,
      user,
      profile,
      requiresVerification: verificationRequired,
      message: verificationRequired
        ? 'Account created! Please check your email to verify your account.'
        : 'Account created successfully! Welcome to Veyra.'
    });
  } catch (err: any) {
    console.error('Signup error:', err);
    res.status(500).json({ error: 'Server error during account creation' });
  }
});

// GET & POST /api/auth/verify-email
router.all('/verify-email', async (req: any, res: Response) => {
  try {
    const rawToken = (req.query.token || req.body.token || '').trim();

    if (!rawToken) {
      res.status(400).json({ error: 'Verification token is required' });
      return;
    }

    const hashedToken = hashToken(rawToken);
    const db = await getDatabase();
    const nowIso = new Date().toISOString();

    const result = await db.exec(
      `SELECT id, email, full_name, verification_token_expires_at FROM users WHERE verification_token_hash = ?`,
      [hashedToken]
    );

    if (result.length === 0 || result[0].values.length === 0) {
      if (req.method === 'GET' && req.headers.accept?.includes('text/html')) {
        res.status(400).send(`
          <!DOCTYPE html>
          <html><head><title>Veyra — Verification Error</title>
          <style>body{font-family:sans-serif;background:#000;color:#fff;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;}
          .card{background:#09090b;border:1px solid #27272a;padding:32px;border-radius:16px;text-align:center;max-width:400px;}
          a{display:inline-block;margin-top:16px;padding:10px 20px;background:#fff;color:#000;text-decoration:none;border-radius:8px;font-weight:600;}</style></head>
          <body><div class="card"><h2>Invalid or Expired Link</h2><p>This email verification link is invalid or has already been used.</p><a href="/">Return to Veyra</a></div></body></html>
        `);
        return;
      }
      res.status(400).json({ error: 'Invalid or expired email verification token' });
      return;
    }

    const row = result[0].values[0];
    const userId = row[0] as string;
    const expiresAt = row[3] as string;

    if (expiresAt && expiresAt < nowIso) {
      res.status(400).json({ error: 'Email verification token has expired. Please request a new one.' });
      return;
    }

    await db.run(
      `UPDATE users SET email_verified = 1, verification_token_hash = NULL, verification_token_expires_at = NULL, updated_at = ? WHERE id = ?`,
      [nowIso, userId]
    );

    saveDatabase();

    if (req.method === 'GET' && req.headers.accept?.includes('text/html')) {
      res.send(`
        <!DOCTYPE html>
        <html><head><title>Veyra — Email Verified</title>
        <style>body{font-family:sans-serif;background:#000;color:#fff;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;}
        .card{background:#09090b;border:1px solid #27272a;padding:32px;border-radius:16px;text-align:center;max-width:400px;}
        a{display:inline-block;margin-top:16px;padding:10px 20px;background:#fff;color:#000;text-decoration:none;border-radius:8px;font-weight:600;}</style></head>
        <body><div class="card"><h2>Email Verified!</h2><p>Your Veyra email address has been successfully verified.</p><a href="/">Continue to Veyra</a></div></body></html>
      `);
      return;
    }

    res.json({ message: 'Email address verified successfully' });
  } catch (err: any) {
    console.error('Verify email error:', err);
    res.status(500).json({ error: 'Server error verifying email address' });
  }
});

// POST /api/auth/resend-verification
router.post('/resend-verification', resendVerificationLimiter, async (req: any, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) {
      res.status(400).json({ error: 'Email address is required' });
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();
    const db = await getDatabase();
    const result = await db.exec(`SELECT id, full_name, email_verified FROM users WHERE LOWER(email) = ?`, [trimmedEmail]);

    if (result.length > 0 && result[0].values.length > 0) {
      const row = result[0].values[0];
      const userId = row[0] as string;
      const fullName = row[1] as string;
      const isVerified = Number(row[2] || 0) === 1;

      if (!isVerified) {
        const rawToken = generateSecureToken(32);
        const tokenHash = hashToken(rawToken);
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

        await db.run(
          `UPDATE users SET verification_token_hash = ?, verification_token_expires_at = ?, updated_at = ? WHERE id = ?`,
          [tokenHash, expiresAt, new Date().toISOString(), userId]
        );
        saveDatabase();

        await sendVerificationEmail(trimmedEmail, fullName, rawToken);
      }
    }

    res.json({ message: 'If an account matching that email exists, a new verification link has been sent.' });
  } catch (err: any) {
    console.error('Resend verification error:', err);
    res.status(500).json({ error: 'Server error sending verification link' });
  }
});

// POST /api/auth/login
router.post('/login', loginLimiter, async (req: Response | any, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();
    const db = await getDatabase();

    const result = await db.exec(
      `SELECT id, email, password_hash, full_name, username, created_at, updated_at, is_admin, email_verified, phone_number, phone_verified FROM users WHERE LOWER(email) = ?`,
      [trimmedEmail]
    );

    if (result.length === 0 || result[0].values.length === 0) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const row = result[0].values[0];
    const userId = row[0] as string;
    const dbEmail = row[1] as string;
    const passwordHash = row[2] as string;
    const fullName = row[3] as string;
    const username = row[4] as string;
    const createdAt = row[5] as string;
    const updatedAt = row[6] as string;
    const isAdminVal = Number(row[7] || 0) === 1;
    const emailVerified = Number(row[8] || 0) === 1;
    const phoneNumber = row[9] as string || undefined;
    const phoneVerified = Number(row[10] || 0) === 1;

    const valid = await bcrypt.compare(password, passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    // Fetch profile
    const profileRes = await db.exec(
      `SELECT avatar_url, bio, experience_level, availability, location, timezone, portfolio_url, github_url, created_at, updated_at FROM profiles WHERE user_id = ?`,
      [userId]
    );

    let profile: any = null;
    if (profileRes.length > 0 && profileRes[0].values.length > 0) {
      const pRow = profileRes[0].values[0];
      profile = {
        userId,
        avatarUrl: pRow[0] || `https://api.dicebear.com/7.x/identicon/svg?seed=${username}`,
        bio: pRow[1] || '',
        experienceLevel: pRow[2] || 'Intermediate',
        availability: pRow[3] || 'Flexible',
        location: pRow[4] || '',
        timezone: pRow[5] || '',
        portfolioUrl: pRow[6] || '',
        githubUrl: pRow[7] || '',
        createdAt: pRow[8],
        updatedAt: pRow[9]
      };
    }

    const token = generateToken(userId, dbEmail);

    const user = {
      id: userId,
      email: dbEmail,
      fullName,
      username,
      isAdmin: isAdminVal,
      emailVerified,
      phoneNumber,
      phoneVerified,
      createdAt,
      updatedAt
    };

    const verificationRequired = isEmailVerificationRequired();
    const showVerificationRequired = verificationRequired && !emailVerified;

    res.json({
      token,
      user: {
        ...user,
        emailVerified: !verificationRequired ? true : emailVerified
      },
      profile,
      requiresVerification: showVerificationRequired,
      message: showVerificationRequired ? 'Email not verified. Please check your inbox or resend verification link.' : undefined
    });
  } catch (err: any) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', resetPasswordLimiter, async (req: Response | any, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) {
      res.status(400).json({ error: 'Email address is required' });
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();
    const db = await getDatabase();
    const result = await db.exec(`SELECT id, full_name FROM users WHERE LOWER(email) = ?`, [trimmedEmail]);

    if (result.length > 0 && result[0].values.length > 0) {
      const row = result[0].values[0];
      const userId = row[0] as string;
      const fullName = row[1] as string;

      const rawResetToken = generateSecureToken(32);
      const tokenHash = hashToken(rawResetToken);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1 hour

      await db.run(
        `UPDATE users SET password_reset_token_hash = ?, password_reset_expires_at = ?, updated_at = ? WHERE id = ?`,
        [tokenHash, expiresAt, new Date().toISOString(), userId]
      );
      saveDatabase();

      await sendPasswordResetEmail(trimmedEmail, fullName, rawResetToken);
    }

    res.json({ message: 'If an account exists with that email, password reset instructions have been sent.' });
  } catch (err: any) {
    console.error('Forgot password error:', err);
    res.status(500).json({ error: 'Server error processing password reset request' });
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', async (req: Response | any, res: Response) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword || newPassword.length < 6) {
      res.status(400).json({ error: 'Valid reset token and new password (min 6 chars) are required' });
      return;
    }

    const hashedToken = hashToken(token);
    const db = await getDatabase();
    const nowIso = new Date().toISOString();

    const result = await db.exec(
      `SELECT id, password_reset_expires_at FROM users WHERE password_reset_token_hash = ?`,
      [hashedToken]
    );

    if (result.length === 0 || result[0].values.length === 0) {
      res.status(400).json({ error: 'Invalid or expired password reset token' });
      return;
    }

    const row = result[0].values[0];
    const userId = row[0] as string;
    const expiresAt = row[1] as string;

    if (expiresAt && expiresAt < nowIso) {
      res.status(400).json({ error: 'Password reset token has expired. Please request a new one.' });
      return;
    }

    const newHash = await bcrypt.hash(newPassword, 10);

    await db.run(
      `UPDATE users SET password_hash = ?, password_reset_token_hash = NULL, password_reset_expires_at = NULL, updated_at = ? WHERE id = ?`,
      [newHash, nowIso, userId]
    );

    saveDatabase();

    res.json({ message: 'Password reset successfully. You can now log in with your new password.' });
  } catch (err: any) {
    console.error('Reset password error:', err);
    res.status(500).json({ error: 'Server error updating password' });
  }
});

// POST /api/auth/request-email-otp
router.post('/request-email-otp', otpLimiter, async (req: Response | any, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) {
      res.status(400).json({ error: 'Email address is required' });
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();
    const db = await getDatabase();
    const result = await db.exec(`SELECT id, full_name FROM users WHERE LOWER(email) = ?`, [trimmedEmail]);

    if (result.length > 0 && result[0].values.length > 0) {
      const row = result[0].values[0];
      const userId = row[0] as string;
      const fullName = row[1] as string;

      const otp = generateNumericOTP(6);
      const otpHash = hashToken(otp);
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 minutes

      await db.run(
        `UPDATE users SET email_otp_hash = ?, email_otp_expires_at = ?, email_otp_attempts = 0, last_otp_sent_at = ?, updated_at = ? WHERE id = ?`,
        [otpHash, expiresAt, new Date().toISOString(), new Date().toISOString(), userId]
      );
      saveDatabase();

      await sendEmailOTP(trimmedEmail, fullName, otp);
    }

    res.json({ message: 'Verification code sent to email.' });
  } catch (err: any) {
    console.error('Request email OTP error:', err);
    res.status(500).json({ error: 'Failed to send OTP' });
  }
});

// POST /api/auth/verify-email-otp
router.post('/verify-email-otp', async (req: Response | any, res: Response) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      res.status(400).json({ error: 'Email and verification code are required' });
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();
    const hashedOtp = hashToken(otp.trim());
    const db = await getDatabase();
    const nowIso = new Date().toISOString();

    const result = await db.exec(
      `SELECT id, email_otp_hash, email_otp_expires_at, email_otp_attempts, full_name, username, is_admin FROM users WHERE LOWER(email) = ?`,
      [trimmedEmail]
    );

    if (result.length === 0 || result[0].values.length === 0) {
      res.status(400).json({ error: 'Invalid verification code' });
      return;
    }

    const row = result[0].values[0];
    const userId = row[0] as string;
    const dbOtpHash = row[1] as string;
    const expiresAt = row[2] as string;
    const attempts = Number(row[3] || 0);

    if (attempts >= 5) {
      res.status(400).json({ error: 'Too many failed attempts. Please request a new verification code.' });
      return;
    }

    if (!dbOtpHash || dbOtpHash !== hashedOtp) {
      await db.run(`UPDATE users SET email_otp_attempts = email_otp_attempts + 1 WHERE id = ?`, [userId]);
      saveDatabase();
      res.status(400).json({ error: 'Invalid verification code' });
      return;
    }

    if (expiresAt && expiresAt < nowIso) {
      res.status(400).json({ error: 'Verification code has expired. Please request a new code.' });
      return;
    }

    await db.run(
      `UPDATE users SET email_verified = 1, email_otp_hash = NULL, email_otp_expires_at = NULL, email_otp_attempts = 0, updated_at = ? WHERE id = ?`,
      [nowIso, userId]
    );
    saveDatabase();

    const token = generateToken(userId, trimmedEmail);
    res.json({ message: 'Email verified successfully', token });
  } catch (err: any) {
    console.error('Verify email OTP error:', err);
    res.status(500).json({ error: 'Failed to verify OTP' });
  }
});

// GET /api/auth/me
router.get('/me', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const db = await getDatabase();
    const userRes = await db.exec(
      `SELECT id, email, full_name, username, created_at, updated_at, is_admin, email_verified, phone_number, phone_verified FROM users WHERE id = ?`,
      [req.userId]
    );

    if (userRes.length === 0 || userRes[0].values.length === 0) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const row = userRes[0].values[0];
    const userEmailVal = (row[1] as string || '').trim().toLowerCase();
    const adminEmail = process.env.ADMIN_EMAIL ? process.env.ADMIN_EMAIL.trim().toLowerCase() : null;
    let isAdminVal = Number(row[6] || 0);

    if (isAdminVal === 0 && adminEmail && userEmailVal === adminEmail) {
      await db.run(`UPDATE users SET is_admin = 1 WHERE id = ?`, [req.userId]);
      saveDatabase();
      isAdminVal = 1;
    }

    const user = {
      id: row[0] as string,
      email: row[1] as string,
      fullName: row[2] as string,
      username: row[3] as string,
      createdAt: row[4] as string,
      updatedAt: row[5] as string,
      isAdmin: isAdminVal === 1,
      emailVerified: Number(row[7] || 0) === 1,
      phoneNumber: (row[8] as string) || undefined,
      phoneVerified: Number(row[9] || 0) === 1
    };

    const profileRes = await db.exec(
      `SELECT avatar_url, bio, experience_level, availability, location, timezone, portfolio_url, github_url, created_at, updated_at FROM profiles WHERE user_id = ?`,
      [req.userId]
    );

    let profile: any = null;
    if (profileRes.length > 0 && profileRes[0].values.length > 0) {
      const pRow = profileRes[0].values[0];
      profile = {
        userId: req.userId,
        avatarUrl: pRow[0] || `https://api.dicebear.com/7.x/identicon/svg?seed=${user.username}`,
        bio: pRow[1] || '',
        experienceLevel: pRow[2] || 'Intermediate',
        availability: pRow[3] || 'Flexible',
        location: pRow[4] || '',
        timezone: pRow[5] || '',
        portfolioUrl: pRow[6] || '',
        githubUrl: pRow[7] || '',
        createdAt: pRow[8],
        updatedAt: pRow[9]
      };
    }

    // Skills
    const skillsRes = await db.exec(
      `SELECT us.id, us.user_id, us.skill_id, s.name, s.category, us.proficiency
       FROM user_skills us
       JOIN skills s ON us.skill_id = s.id
       WHERE us.user_id = ?`,
      [req.userId]
    );

    const skills = (skillsRes[0]?.values || []).map((s) => ({
      id: s[0],
      userId: s[1],
      skillId: s[2],
      skillName: s[3],
      category: s[4],
      proficiency: s[5]
    }));

    // Interests
    const interestsRes = await db.exec(
      `SELECT interest FROM user_interests WHERE user_id = ?`,
      [req.userId]
    );
    const interests = (interestsRes[0]?.values || []).map((i) => i[0] as string);

    res.json({ user, profile, skills, interests });
  } catch (err) {
    console.error('Fetch authenticated user error:', err);
    res.status(500).json({ error: 'Server error retrieving user details' });
  }
});

// POST /api/auth/change-password
router.post('/change-password', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword || newPassword.length < 6) {
      res.status(400).json({ error: 'Current password and new password (min 6 chars) are required' });
      return;
    }

    const db = await getDatabase();
    const result = await db.exec(`SELECT password_hash FROM users WHERE id = ?`, [req.userId]);

    if (result.length === 0 || result[0].values.length === 0) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const currentHash = result[0].values[0][0] as string;
    const valid = await bcrypt.compare(currentPassword, currentHash);

    if (!valid) {
      res.status(400).json({ error: 'Current password is incorrect' });
      return;
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    const now = new Date().toISOString();

    await db.run(`UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?`, [
      newHash,
      now,
      req.userId
    ]);

    saveDatabase();

    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({ error: 'Failed to update password' });
  }
});

// Helper: Generate a unique Veyra username from email/name
async function generateUniqueUsername(email: string, fullName: string, db: any): Promise<string> {
  let prefix = email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '').toLowerCase();
  if (!prefix || prefix.length < 3) {
    prefix = fullName.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase();
  }
  if (prefix.length < 3) {
    prefix = 'veyra_user';
  }
  if (prefix.length > 15) {
    prefix = prefix.substring(0, 15);
  }

  const result = await db.exec(`SELECT id FROM users WHERE LOWER(username) = ?`, [prefix]);
  if (result.length === 0 || result[0].values.length === 0) {
    return prefix;
  }

  for (let i = 1; i <= 99; i++) {
    const candidate = `${prefix}${i}`;
    const check = await db.exec(`SELECT id FROM users WHERE LOWER(username) = ?`, [candidate]);
    if (check.length === 0 || check[0].values.length === 0) {
      return candidate;
    }
  }

  return `${prefix}_${Math.floor(1000 + Math.random() * 9000)}`;
}

// POST /api/auth/google-sync
router.post('/google-sync', async (req: any, res: Response) => {
  try {
    const { email, fullName, googleUserId } = req.body;
    if (!email || !googleUserId) {
      res.status(400).json({ error: 'Email and Google user ID are required' });
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();
    const db = await getDatabase();
    const nowIso = new Date().toISOString();

    // 1. Check if identity already exists
    let identityCheck = await db.exec(
      `SELECT user_id FROM user_identities WHERE provider = 'google' AND provider_user_id = ?`,
      [googleUserId]
    );

    let targetUserId = '';

    if (identityCheck.length > 0 && identityCheck[0].values.length > 0) {
      targetUserId = identityCheck[0].values[0][0] as string;
    } else {
      // 2. Check if a Veyra account with the same email already exists
      const userCheck = await db.exec(
        `SELECT id FROM users WHERE LOWER(email) = ?`,
        [trimmedEmail]
      );

      if (userCheck.length > 0 && userCheck[0].values.length > 0) {
        targetUserId = userCheck[0].values[0][0] as string;

        // Establish federated identity link safely
        try {
          await db.run(
            `INSERT INTO user_identities (id, user_id, provider, provider_user_id, created_at, updated_at)
             VALUES (?, ?, 'google', ?, ?, ?)`,
            [generateUUID(), targetUserId, googleUserId, nowIso, nowIso]
          );
        } catch {
          // Ignore unique constraint violation if inserted concurrently
        }
      } else {
        // 3. Create new account & profile
        targetUserId = generateUUID();
        let uniqueUsername = '';
        const randomPassword = generateSecureToken(32);
        const passwordHash = await bcrypt.hash(randomPassword, 10);

        const adminEmail = process.env.ADMIN_EMAIL ? process.env.ADMIN_EMAIL.trim().toLowerCase() : null;
        const totalUsersRes = await db.exec(`SELECT COUNT(*) FROM users;`);
        const totalUsers = (totalUsersRes[0]?.values[0][0] as number) || 0;
        const isAdmin = (adminEmail && trimmedEmail === adminEmail) || totalUsers === 0 ? 1 : 0;

        let inserted = false;
        let attempts = 0;
        while (!inserted && attempts < 3) {
          attempts++;
          uniqueUsername = await generateUniqueUsername(trimmedEmail, fullName || 'Google User', db);
          try {
            await db.run(
              `INSERT INTO users (
                id, email, password_hash, full_name, username, is_admin,
                email_verified, phone_number, phone_verified, created_at, updated_at
              ) VALUES (?, ?, ?, ?, ?, ?, 1, NULL, 0, ?, ?)`,
              [targetUserId, trimmedEmail, passwordHash, fullName || 'Google User', uniqueUsername, isAdmin, nowIso, nowIso]
            );
            inserted = true;
          } catch (insertErr: any) {
            const isUniqueConstraint = insertErr.code === '23505' || insertErr.code === 'SQLITE_CONSTRAINT' || (insertErr.message && insertErr.message.toLowerCase().includes('unique'));
            if (isUniqueConstraint) {
              const retryUserCheck = await db.exec(`SELECT id FROM users WHERE LOWER(email) = ?`, [trimmedEmail]);
              if (retryUserCheck.length > 0 && retryUserCheck[0].values.length > 0) {
                targetUserId = retryUserCheck[0].values[0][0] as string;
                inserted = true;
                break; // Email already existed, skip profile creation since user exists?
                // Wait! If we break here, targetUserId is updated, but profile might or might not exist.
                // The code below handles checking if profile exists.
              }
              // If email didn't exist, it was a username conflict. The loop will retry and generate a new username.
            } else {
              throw insertErr;
            }
          }
        }
        
        if (!inserted) {
          throw new Error('Failed to create user account due to unique constraints after retries');
        }

        // Check if profile exists
        const profileCheck = await db.exec(`SELECT user_id FROM profiles WHERE user_id = ?`, [targetUserId]);
        if (profileCheck.length === 0 || profileCheck[0].values.length === 0) {
          await db.run(
            `INSERT INTO profiles (user_id, avatar_url, bio, experience_level, availability, location, timezone, portfolio_url, github_url, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              targetUserId,
              `https://api.dicebear.com/7.x/identicon/svg?seed=${uniqueUsername}`,
              '',
              'Intermediate',
              'Flexible',
              '', '', '', '',
              nowIso,
              nowIso
            ]
          );
        }

        try {
          await db.run(
            `INSERT INTO user_identities (id, user_id, provider, provider_user_id, created_at, updated_at)
             VALUES (?, ?, 'google', ?, ?, ?)`,
            [generateUUID(), targetUserId, googleUserId, nowIso, nowIso]
          );
        } catch {
          // Ignore identity unique constraint violation if inserted concurrently
        }
      }
    }

    saveDatabase();

    const userRes = await db.exec(
      `SELECT id, email, full_name, username, created_at, updated_at, is_admin, email_verified FROM users WHERE id = ?`,
      [targetUserId]
    );

    const row = userRes[0].values[0];
    const user = {
      id: row[0],
      email: row[1],
      fullName: row[2],
      username: row[3],
      createdAt: row[4],
      updatedAt: row[5],
      isAdmin: Number(row[6] || 0) === 1,
      emailVerified: true
    };

    const profileRes = await db.exec(
      `SELECT avatar_url, bio, experience_level, availability, location, timezone, portfolio_url, github_url, created_at, updated_at FROM profiles WHERE user_id = ?`,
      [targetUserId]
    );

    let profile: any = null;
    if (profileRes.length > 0 && profileRes[0].values.length > 0) {
      const pRow = profileRes[0].values[0];
      profile = {
        userId: targetUserId,
        avatarUrl: pRow[0] || `https://api.dicebear.com/7.x/identicon/svg?seed=${user.username}`,
        bio: pRow[1] || '',
        experienceLevel: pRow[2] || 'Intermediate',
        availability: pRow[3] || 'Flexible',
        location: pRow[4] || '',
        timezone: pRow[5] || '',
        portfolioUrl: pRow[6] || '',
        githubUrl: pRow[7] || '',
        createdAt: pRow[8],
        updatedAt: pRow[9]
      };
    }

    const token = generateToken(targetUserId, trimmedEmail);

    res.json({ token, user, profile });
  } catch (err: any) {
    console.error('Google sync error:', err);
    res.status(500).json({ error: 'Server error during Google authentication sync' });
  }
});

export default router;
