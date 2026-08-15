import express, { Response } from 'express';
import { getDatabase, saveDatabase, generateUUID } from '../db.js';
import { authenticateToken, AuthRequest } from '../auth.js';

const router = express.Router();

// GET /api/profile/:username or /api/profile/me
router.get('/:identifier', async (req, res: Response) => {
  try {
    const { identifier } = req.params;
    const db = await getDatabase();

    let userQuery = `SELECT id, full_name, username, created_at, updated_at FROM users WHERE LOWER(username) = ?`;
    let userRes = await db.exec(userQuery, [identifier.toLowerCase()]);

    if ((userRes.length === 0 || userRes[0].values.length === 0) && identifier !== 'me') {
      // Try ID match
      userRes = await db.exec(`SELECT id, full_name, username, created_at, updated_at FROM users WHERE id = ?`, [identifier]);
    }

    if (userRes.length === 0 || userRes[0].values.length === 0) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }

    const row = userRes[0].values[0];
    const user = {
      id: row[0] as string,
      fullName: row[1] as string,
      username: row[2] as string,
      createdAt: row[3] as string,
      updatedAt: row[4] as string
    };

    const profileRes = await db.exec(
      `SELECT avatar_url, bio, experience_level, availability, location, timezone, portfolio_url, github_url, created_at, updated_at FROM profiles WHERE user_id = ?`,
      [user.id]
    );

    let profile: any = null;
    if (profileRes.length > 0 && profileRes[0].values.length > 0) {
      const pRow = profileRes[0].values[0];
      profile = {
        userId: user.id,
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
    } else {
      profile = {
        userId: user.id,
        avatarUrl: `https://api.dicebear.com/7.x/identicon/svg?seed=${user.username}`,
        bio: '',
        experienceLevel: 'Intermediate',
        availability: 'Flexible',
        location: '',
        timezone: '',
        portfolioUrl: '',
        githubUrl: '',
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      };
    }

    // Skills
    const skillsRes = await db.exec(
      `SELECT us.id, us.user_id, us.skill_id, s.name, s.category, us.proficiency
       FROM user_skills us
       JOIN skills s ON us.skill_id = s.id
       WHERE us.user_id = ?`,
      [user.id]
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
    const interestsRes = await db.exec(`SELECT interest FROM user_interests WHERE user_id = ?`, [user.id]);
    const interests = (interestsRes[0]?.values || []).map((i) => i[0] as string);

    // Fetch Founded Projects
    const foundedRes = await db.exec(
      `SELECT id, title, description, category, status, team_size, commitment, created_at
       FROM projects
       WHERE owner_id = ?
       ORDER BY created_at DESC`,
      [user.id]
    );

    const foundedProjects = [];
    for (const p of (foundedRes[0]?.values || [])) {
      const pSkillsRes = await db.exec(`SELECT skill_name FROM project_skills WHERE project_id = ?`, [p[0]]);
      const requiredSkills = (pSkillsRes[0]?.values || []).map((sk) => sk[0] as string);
      foundedProjects.push({
        id: p[0] as string,
        title: p[1] as string,
        description: p[2] as string,
        category: p[3] as string,
        status: p[4] as string,
        teamSize: p[5] as number,
        commitment: p[6] as string,
        createdAt: p[7] as string,
        requiredSkills
      });
    }

    // Fetch Joined Collaborations
    const joinedRes = await db.exec(
      `SELECT p.id, p.title, p.description, p.category, p.status, pm.role, pm.joined_at, u.username as owner_username, u.full_name as owner_name
       FROM project_members pm
       JOIN projects p ON pm.project_id = p.id
       JOIN users u ON p.owner_id = u.id
       WHERE pm.user_id = ? AND p.owner_id != ?
       ORDER BY pm.joined_at DESC`,
      [user.id, user.id]
    );

    const collaborations = (joinedRes[0]?.values || []).map((c) => ({
      id: c[0] as string,
      title: c[1] as string,
      description: c[2] as string,
      category: c[3] as string,
      status: c[4] as string,
      role: c[5] as string,
      joinedAt: c[6] as string,
      ownerUsername: c[7] as string,
      ownerName: c[8] as string
    }));

    // Completed Projects / Proof of Work
    const completedRes = await db.exec(
      `SELECT DISTINCT p.id, p.title, p.description, p.category, p.status, p.github_url, p.demo_url, p.video_url, p.outcome_description, p.owner_id, p.updated_at
       FROM projects p
       LEFT JOIN project_members pm ON p.id = pm.project_id
       WHERE p.status = 'Completed' AND (p.owner_id = ? OR pm.user_id = ?)
       ORDER BY p.updated_at DESC`,
      [user.id, user.id]
    );

    const completedProjects = [];
    for (const cp of (completedRes[0]?.values || [])) {
      const isOwner = cp[9] === user.id;
      let role = isOwner ? 'Founder' : 'Collaborator';
      if (!isOwner) {
        const roleRes = await db.exec(`SELECT role FROM project_members WHERE project_id = ? AND user_id = ?`, [cp[0], user.id]);
        if (roleRes.length > 0 && roleRes[0].values.length > 0) {
          role = roleRes[0].values[0][0] as string;
        }
      }

      completedProjects.push({
        id: cp[0] as string,
        title: cp[1] as string,
        description: cp[2] as string,
        category: cp[3] as string,
        status: cp[4] as string,
        githubUrl: cp[5] as string || null,
        demoUrl: cp[6] as string || null,
        videoUrl: cp[7] as string || null,
        outcomeDescription: cp[8] as string || null,
        role,
        completedAt: cp[10] as string
      });
    }

    res.json({
      user,
      profile,
      skills,
      interests,
      foundedProjects,
      collaborations,
      completedProjects
    });
  } catch (err) {
    console.error('Fetch profile error:', err);
    res.status(500).json({ error: 'Failed to retrieve profile' });
  }
});

// PUT /api/profile/me
router.put('/me', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { fullName, avatarUrl, bio, experienceLevel, availability, location, timezone, portfolioUrl, githubUrl, interests } = req.body;

    const db = await getDatabase();
    const now = new Date().toISOString();

    if (fullName) {
      await db.run(`UPDATE users SET full_name = ?, updated_at = ? WHERE id = ?`, [fullName.trim(), now, req.userId]);
    }

    // Upsert profile
    const existing = await db.exec(`SELECT user_id FROM profiles WHERE user_id = ?`, [req.userId]);

    if (existing.length > 0 && existing[0].values.length > 0) {
      await db.run(
        `UPDATE profiles SET
          avatar_url = COALESCE(?, avatar_url),
          bio = COALESCE(?, bio),
          experience_level = COALESCE(?, experience_level),
          availability = COALESCE(?, availability),
          location = COALESCE(?, location),
          timezone = COALESCE(?, timezone),
          portfolio_url = COALESCE(?, portfolio_url),
          github_url = COALESCE(?, github_url),
          updated_at = ?
         WHERE user_id = ?`,
        [avatarUrl, bio, experienceLevel, availability, location, timezone, portfolioUrl, githubUrl, now, req.userId]
      );
    } else {
      await db.run(
        `INSERT INTO profiles (user_id, avatar_url, bio, experience_level, availability, location, timezone, portfolio_url, github_url, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [req.userId, avatarUrl || '', bio || '', experienceLevel || 'Intermediate', availability || 'Flexible', location || '', timezone || '', portfolioUrl || '', githubUrl || '', now, now]
      );
    }

    // Update Interests if provided
    if (Array.isArray(interests)) {
      await db.run(`DELETE FROM user_interests WHERE user_id = ?`, [req.userId]);
      for (const item of interests) {
        if (typeof item === 'string' && item.trim()) {
          await db.run(`INSERT INTO user_interests (id, user_id, interest, created_at) VALUES (?, ?, ?, ?)`, [
            generateUUID(),
            req.userId,
            item.trim(),
            now
          ]);
        }
      }
    }

    saveDatabase();

    res.json({ message: 'Profile updated successfully' });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// POST /api/profile/skills - Add skill to user
router.post('/skills', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { skillId, proficiency } = req.body;

    if (!skillId) {
      res.status(400).json({ error: 'Skill ID is required' });
      return;
    }

    const db = await getDatabase();
    const now = new Date().toISOString();

    // Verify skill exists
    const skillCheck = await db.exec(`SELECT id FROM skills WHERE id = ?`, [skillId]);
    if (skillCheck.length === 0 || skillCheck[0].values.length === 0) {
      res.status(404).json({ error: 'Skill not found in system' });
      return;
    }

    // Delete existing if any, then insert
    await db.run(`DELETE FROM user_skills WHERE user_id = ? AND skill_id = ?`, [req.userId, skillId]);

    const userSkillId = generateUUID();
    await db.run(
      `INSERT INTO user_skills (id, user_id, skill_id, proficiency, created_at) VALUES (?, ?, ?, ?, ?)`,
      [userSkillId, req.userId, skillId, proficiency || 'Intermediate', now]
    );

    saveDatabase();

    res.json({ message: 'Skill added to profile' });
  } catch (err) {
    console.error('Add skill error:', err);
    res.status(500).json({ error: 'Failed to add skill' });
  }
});

// DELETE /api/profile/skills/:skillId
router.delete('/skills/:skillId', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { skillId } = req.params;
    const db = await getDatabase();

    await db.run(`DELETE FROM user_skills WHERE user_id = ? AND skill_id = ?`, [req.userId, skillId]);
    saveDatabase();

    res.json({ message: 'Skill removed from profile' });
  } catch (err) {
    console.error('Remove skill error:', err);
    res.status(500).json({ error: 'Failed to remove skill' });
  }
});

export default router;
