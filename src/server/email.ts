import crypto from 'crypto';

interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export function generateSecureToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

export function generateNumericOTP(length = 6): string {
  const digits = '0123456789';
  let otp = '';
  const randomBytes = crypto.randomBytes(length);
  for (let i = 0; i < length; i++) {
    otp += digits[randomBytes[i] % 10];
  }
  return otp;
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function sendEmail({ to, subject, html, text }: EmailPayload): Promise<{ success: boolean; simulated?: boolean; error?: string }> {
  const apiKey = process.env.EMAIL_PROVIDER_API_KEY;
  const fromEmail = process.env.EMAIL_FROM || 'noreply@veyra.hq';
  const fromName = process.env.EMAIL_FROM_NAME || 'Veyra';

  if (!apiKey) {
    if (process.env.NODE_ENV === 'production') {
      console.error('[EMAIL SERVICE ERROR] EMAIL_PROVIDER_API_KEY is not configured in production.');
      return { success: false, error: 'EMAIL_PROVIDER_API_KEY environment variable is required in production.' };
    }
    console.log('\n==================================================');
    console.log(`[VEYRA TRANSACTIONAL EMAIL SERVICE - SIMULATED MODE]`);
    console.log(`To: ${to}`);
    console.log(`From: ${fromName} <${fromEmail}>`);
    console.log(`Subject: ${subject}`);
    console.log(`--- TEXT CONTENT ---`);
    console.log(text);
    console.log('==================================================\n');
    return { success: true, simulated: true };
  }

  try {
    // Standard Resend / Generic JSON API delivery
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        from: `${fromName} <${fromEmail}>`,
        to: [to],
        subject,
        html,
        text
      })
    });

    if (!response.ok) {
      const errBody = await response.text();
      console.error('[EMAIL SERVICE ERROR]', response.status, errBody);

      // If it's a Resend sandbox restriction (validation_error 403)
      if (response.status === 403 || errBody.includes('validation_error') || errBody.includes('testing emails')) {
        console.log('\n======================================================================');
        console.log(`[VEYRA TRANSACTIONAL EMAIL SERVICE - RESEND SANDBOX FALLBACK]`);
        console.log(`Detected Resend Sandbox restriction! We have printed the email content here so you can retrieve your code/link:`);
        console.log(`To: ${to}`);
        console.log(`Subject: ${subject}`);
        console.log(`--- TEXT CONTENT ---`);
        console.log(text);
        console.log('======================================================================\n');
        return { success: true, simulated: true };
      }

      return { success: false, error: `Email provider returned status ${response.status}` };
    }

    return { success: true };
  } catch (err: any) {
    console.error('[EMAIL SERVICE EXCEPTION]', err);
    return { success: false, error: err.message || 'Failed to send transactional email' };
  }
}

export async function sendVerificationEmail(toEmail: string, fullName: string, token: string): Promise<boolean> {
  const appUrl = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
  const verifyLink = `${appUrl}/verify-email?token=${encodeURIComponent(token)}`;

  const subject = 'Verify your Veyra account email';
  
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background-color: #000000; color: #ffffff; margin: 0; padding: 40px 20px; }
          .container { max-width: 520px; margin: 0 auto; background-color: #09090b; border: 1px solid #27272a; border-radius: 16px; padding: 32px; }
          .logo { font-size: 20px; font-weight: 800; tracking: -0.05em; color: #ffffff; margin-bottom: 24px; display: inline-block; }
          h1 { font-size: 20px; font-weight: 700; margin-top: 0; color: #ffffff; }
          p { font-size: 14px; line-height: 1.6; color: #a1a1aa; margin-bottom: 24px; }
          .btn { display: inline-block; background-color: #ffffff; color: #000000; font-weight: 600; font-size: 14px; text-decoration: none; padding: 12px 24px; border-radius: 10px; margin: 8px 0 24px 0; }
          .footer { margin-top: 32px; pt: 16px; border-top: 1px solid #18181b; font-size: 12px; color: #71717a; }
          .link-text { font-size: 12px; color: #52525b; word-break: break-all; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="logo">VEYRA</div>
          <h1>Verify your email address</h1>
          <p>Hi ${fullName || 'there'},</p>
          <p>Welcome to Veyra. Please confirm your email address to unlock full access to project workspaces, application submissions, and builder profiles.</p>
          <a href="${verifyLink}" class="btn">Verify Email Address</a>
          <p>This verification link will expire in 24 hours.</p>
          <p class="link-text">Or copy and paste this URL into your browser:<br>${verifyLink}</p>
          <div class="footer">
            <p>If you did not create a Veyra account, you can safely ignore this email.</p>
          </div>
        </div>
      </body>
    </html>
  `;

  const text = `Hi ${fullName || 'there'},\n\nPlease verify your Veyra account email address by clicking the following link:\n${verifyLink}\n\nThis link will expire in 24 hours.\n\n— The Veyra Team`;

  const result = await sendEmail({ to: toEmail, subject, html, text });
  return result.success;
}

export async function sendPasswordResetEmail(toEmail: string, fullName: string, token: string): Promise<boolean> {
  const appUrl = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
  const resetLink = `${appUrl}/reset-password?token=${encodeURIComponent(token)}`;

  const subject = 'Reset your Veyra password';

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background-color: #000000; color: #ffffff; margin: 0; padding: 40px 20px; }
          .container { max-width: 520px; margin: 0 auto; background-color: #09090b; border: 1px solid #27272a; border-radius: 16px; padding: 32px; }
          .logo { font-size: 20px; font-weight: 800; color: #ffffff; margin-bottom: 24px; }
          h1 { font-size: 20px; font-weight: 700; margin-top: 0; color: #ffffff; }
          p { font-size: 14px; line-height: 1.6; color: #a1a1aa; margin-bottom: 24px; }
          .btn { display: inline-block; background-color: #ffffff; color: #000000; font-weight: 600; font-size: 14px; text-decoration: none; padding: 12px 24px; border-radius: 10px; margin: 8px 0 24px 0; }
          .footer { margin-top: 32px; pt: 16px; border-top: 1px solid #18181b; font-size: 12px; color: #71717a; }
          .link-text { font-size: 12px; color: #52525b; word-break: break-all; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="logo">VEYRA</div>
          <h1>Password Reset Request</h1>
          <p>Hi ${fullName || 'there'},</p>
          <p>We received a request to reset the password for your Veyra account. Click the button below to choose a new password.</p>
          <a href="${resetLink}" class="btn">Reset Password</a>
          <p>This password reset link will expire in 1 hour.</p>
          <p class="link-text">Or copy and paste this URL into your browser:<br>${resetLink}</p>
          <div class="footer">
            <p>If you did not request a password reset, no action is required. Your password remains unchanged.</p>
          </div>
        </div>
      </body>
    </html>
  `;

  const text = `Hi ${fullName || 'there'},\n\nReset your Veyra account password by visiting the following link:\n${resetLink}\n\nThis link expires in 1 hour.\n\nIf you did not request this, you can safely ignore this message.`;

  const result = await sendEmail({ to: toEmail, subject, html, text });
  return result.success;
}

export async function sendEmailOTP(toEmail: string, fullName: string, otpCode: string): Promise<boolean> {
  const subject = `${otpCode} is your Veyra verification code`;

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background-color: #000000; color: #ffffff; margin: 0; padding: 40px 20px; }
          .container { max-width: 520px; margin: 0 auto; background-color: #09090b; border: 1px solid #27272a; border-radius: 16px; padding: 32px; }
          .logo { font-size: 20px; font-weight: 800; color: #ffffff; margin-bottom: 24px; }
          h1 { font-size: 20px; font-weight: 700; margin-top: 0; color: #ffffff; }
          p { font-size: 14px; line-height: 1.6; color: #a1a1aa; margin-bottom: 24px; }
          .otp-box { font-family: monospace; font-size: 32px; letter-spacing: 8px; font-weight: 700; background-color: #18181b; border: 1px solid #3f3f46; color: #ffffff; text-align: center; padding: 16px; border-radius: 12px; margin: 20px 0; }
          .footer { margin-top: 32px; pt: 16px; border-top: 1px solid #18181b; font-size: 12px; color: #71717a; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="logo">VEYRA</div>
          <h1>Your Security Verification Code</h1>
          <p>Hi ${fullName || 'there'},</p>
          <p>Use the 6-digit code below to complete your authentication request:</p>
          <div class="otp-box">${otpCode}</div>
          <p>This code will expire in 10 minutes. Do not share this code with anyone.</p>
          <div class="footer">
            <p>If you did not request this verification code, please ignore this email.</p>
          </div>
        </div>
      </body>
    </html>
  `;

  const text = `Hi ${fullName || 'there'},\n\nYour Veyra verification code is: ${otpCode}\n\nThis code will expire in 10 minutes. Do not share it with anyone.`;

  const result = await sendEmail({ to: toEmail, subject, html, text });
  return result.success;
}
