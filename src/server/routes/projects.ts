import express, { Response } from 'express';
import { getDatabase, saveDatabase, generateUUID } from '../db.js';
import { authenticateToken, verifyToken, AuthRequest, requireVerifiedEmail } from '../auth.js';

const router = express.Router();

// Helper to convert SQL result to object array
function mapRows(result: any[]) {
  if (!result || result.length === 0 || !result[0].values) return [];
  const columns = result[0].columns;
  return result[0].values.map((row: any[]) => {
    const obj: Record<string, any> = {};
    columns.forEach((col: string, idx: number) => {
      obj[col] = row[idx];
    });
    return obj;
  });
}

// GET /api/projects - List projects with search & category filtering
router.get('/', async (req, res: Response) => {
  try {
    const { search, category, status } = req.query;
    const db = await getDatabase();

    let query = `
      SELECT 
        p.id, p.owner_id, p.title, p.description, p.problem, p.aims, p.category, p.status, 
        p.team_size, p.commitment, p.visibility, p.created_at, p.updated_at,
        u.full_name as owner_name, u.username as owner_username,
        pr.avatar_url as owner_avatar
      FROM projects p
      JOIN users u ON p.owner_id = u.id
      LEFT JOIN profiles pr ON u.id = pr.user_id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (category && category !== 'All') {
      query += ` AND p.category = ?`;
      params.push(category);
    }

    if (status) {
      query += ` AND p.status = ?`;
      params.push(status);
    }

    query += ` ORDER BY p.created_at DESC`;

    const result = await db.exec(query, params);
    const rows = mapRows(result);

    // Fetch skills and team counts for each project
    const projects = [];
    for (const proj of rows) {
      // Skills
      const skillsRes = await db.exec(
        `SELECT skill_name FROM project_skills WHERE project_id = ?`,
        [proj.id]
      );
      const skills = mapRows(skillsRes).map((s) => s.skill_name);

      // Members count
      const membersRes = await db.exec(
        `SELECT COUNT(*) as count FROM project_members WHERE project_id = ?`,
        [proj.id]
      );
      const memberCount = (membersRes[0]?.values[0][0] as number) || 1;

      projects.push({
        id: proj.id,
        ownerId: proj.owner_id,
        ownerName: proj.owner_name,
        ownerUsername: proj.owner_username,
        ownerAvatar: proj.owner_avatar || `https://api.dicebear.com/7.x/identicon/svg?seed=${proj.owner_username}`,
        title: proj.title,
        description: proj.description,
        problem: proj.problem || '',
        aims: proj.aims || '',
        category: proj.category,
        status: proj.status,
        teamSize: proj.team_size,
        commitment: proj.commitment || 'Flexible',
        requiredSkills: skills,
        memberCount,
        createdAt: proj.created_at,
        updatedAt: proj.updated_at
      });
    }

    // Client-side search filtering if search term provided
    let filtered = projects;
    if (search && typeof search === 'string' && search.trim()) {
      const q = search.toLowerCase().trim();
      filtered = projects.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.problem.toLowerCase().includes(q) ||
          p.requiredSkills.some((s: string) => s.toLowerCase().includes(q))
      );
    }

    res.json(filtered);
  } catch (err) {
    console.error('Fetch projects error:', err);
    res.status(500).json({ error: 'Failed to fetch projects' });
  }
});

// GET /api/projects/my/applications - Get current user's applications
router.get('/my/applications', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const db = await getDatabase();
    const result = await db.exec(
      `SELECT 
        pa.id, pa.project_id, pa.message, pa.role_applied, pa.contact_info, pa.status, pa.created_at,
        p.title as project_title, p.category as project_category, p.status as project_status,
        u.full_name as owner_name, u.username as owner_username
       FROM project_applications pa
       JOIN projects p ON pa.project_id = p.id
       JOIN users u ON p.owner_id = u.id
       WHERE pa.applicant_id = ?
       ORDER BY pa.created_at DESC`,
      [req.userId]
    );

    const applications = mapRows(result).map((row) => ({
      id: row.id,
      projectId: row.project_id,
      projectTitle: row.project_title,
      projectCategory: row.project_category,
      projectStatus: row.project_status,
      ownerName: row.owner_name,
      ownerUsername: row.owner_username,
      message: row.message,
      roleApplied: row.role_applied || 'Collaborator',
      contactInfo: row.contact_info || '',
      status: row.status,
      createdAt: row.created_at
    }));

    res.json(applications);
  } catch (err) {
    console.error('Fetch my applications error:', err);
    res.status(500).json({ error: 'Failed to fetch applications' });
  }
});

// GET /api/projects/:id - Single project detail
router.get('/:id', async (req, res: Response) => {
  try {
    const { id } = req.params;
    const db = await getDatabase();

    const projRes = await db.exec(
      `SELECT 
        p.id, p.owner_id, p.title, p.description, p.problem, p.aims, p.category, p.status, 
        p.team_size, p.commitment, p.visibility, p.created_at, p.updated_at,
        u.full_name as owner_name, u.username as owner_username, u.email as owner_email,
        pr.avatar_url as owner_avatar, pr.bio as owner_bio
       FROM projects p
       JOIN users u ON p.owner_id = u.id
       LEFT JOIN profiles pr ON u.id = pr.user_id
       WHERE p.id = ?`,
      [id]
    );

    if (projRes.length === 0 || projRes[0].values.length === 0) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    const proj = mapRows(projRes)[0];

    // Skills
    const skillsRes = await db.exec(
      `SELECT skill_name FROM project_skills WHERE project_id = ?`,
      [id]
    );
    const skills = mapRows(skillsRes).map((s) => s.skill_name);

    // Team members
    const membersRes = await db.exec(
      `SELECT 
        pm.id, pm.user_id, pm.role, pm.joined_at,
        u.full_name, u.username,
        pr.avatar_url, pr.bio
       FROM project_members pm
       JOIN users u ON pm.user_id = u.id
       LEFT JOIN profiles pr ON u.id = pr.user_id
       WHERE pm.project_id = ?
       ORDER BY pm.joined_at ASC`,
      [id]
    );

    const members = mapRows(membersRes).map((m) => ({
      id: m.id,
      userId: m.user_id,
      fullName: m.full_name,
      username: m.username,
      avatarUrl: m.avatar_url || `https://api.dicebear.com/7.x/identicon/svg?seed=${m.username}`,
      bio: m.bio || '',
      role: m.role,
      joinedAt: m.joined_at
    }));

    // Optional user authentication context check
    let userApplicationStatus: string | null = null;
    let isOwner = false;

    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (token) {
      const payload = verifyToken(token);
      if (payload) {
        if (payload.userId === proj.owner_id) {
          isOwner = true;
        }

        const appRes = await db.exec(
          `SELECT status FROM project_applications WHERE project_id = ? AND applicant_id = ?`,
          [id, payload.userId]
        );
        if (appRes.length > 0 && appRes[0].values.length > 0) {
          userApplicationStatus = appRes[0].values[0][0] as string;
        }
      }
    }

    res.json({
      project: {
        id: proj.id,
        ownerId: proj.owner_id,
        ownerName: proj.owner_name,
        ownerUsername: proj.owner_username,
        ownerAvatar: proj.owner_avatar || `https://api.dicebear.com/7.x/identicon/svg?seed=${proj.owner_username}`,
        ownerBio: proj.owner_bio || '',
        title: proj.title,
        description: proj.description,
        problem: proj.problem || '',
        aims: proj.aims || '',
        category: proj.category,
        status: proj.status,
        teamSize: proj.team_size,
        commitment: proj.commitment || 'Flexible',
        requiredSkills: skills,
        createdAt: proj.created_at,
        updatedAt: proj.updated_at
      },
      members,
      isOwner,
      userApplicationStatus
    });
  } catch (err) {
    console.error('Fetch project detail error:', err);
    res.status(500).json({ error: 'Failed to retrieve project details' });
  }
});

// Helper to check safe URL protocol (only http:// and https://)
function isSafeUrl(urlStr: string | null | undefined): boolean {
  if (!urlStr || typeof urlStr !== 'string') return true;
  const trimmed = urlStr.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    const lower = trimmed.toLowerCase();
    return (lower.startsWith('http://') || lower.startsWith('https://')) && !lower.includes('javascript:');
  }
}

// POST /api/projects - Create new project
router.post('/', authenticateToken, requireVerifiedEmail, async (req: AuthRequest, res: Response) => {
  try {
    const { title, description, problem, aims, category, status, teamSize, commitment, requiredSkills } = req.body;

    const trimmedTitle = title ? String(title).trim() : '';
    const trimmedDesc = description ? String(description).trim() : '';
    const trimmedCat = category ? String(category).trim() : '';

    if (!trimmedTitle || !trimmedDesc || !trimmedCat) {
      res.status(400).json({ error: 'Title, description, and category are required' });
      return;
    }

    if (trimmedTitle.length > 100) {
      res.status(400).json({ error: 'Title cannot exceed 100 characters' });
      return;
    }

    if (trimmedDesc.length > 2000) {
      res.status(400).json({ error: 'Description cannot exceed 2000 characters' });
      return;
    }

    const trimmedProblem = problem ? String(problem).trim().slice(0, 2000) : '';
    const trimmedAims = aims ? String(aims).trim().slice(0, 2000) : '';
    const trimmedCommitment = commitment ? String(commitment).trim().slice(0, 50) : 'Flexible';

    const db = await getDatabase();
    const projectId = generateUUID();
    const now = new Date().toISOString();

    await db.run(
      `INSERT INTO projects (id, owner_id, title, description, problem, aims, category, status, team_size, commitment, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        projectId,
        req.userId,
        trimmedTitle,
        trimmedDesc,
        trimmedProblem,
        trimmedAims,
        trimmedCat.slice(0, 50),
        status || 'Idea',
        parseInt(teamSize, 10) || 3,
        trimmedCommitment,
        now,
        now
      ]
    );

    // Save required skills
    if (Array.isArray(requiredSkills)) {
      for (const skill of requiredSkills) {
        if (typeof skill === 'string' && skill.trim()) {
          await db.run(
            `INSERT INTO project_skills (id, project_id, skill_name, created_at) VALUES (?, ?, ?, ?)`,
            [generateUUID(), projectId, skill.trim(), now]
          );
        }
      }
    }

    // Add Founder as first team member
    await db.run(
      `INSERT INTO project_members (id, project_id, user_id, role, joined_at) VALUES (?, ?, ?, ?, ?)`,
      [generateUUID(), projectId, req.userId, 'Founder', now]
    );

    saveDatabase();

    res.status(201).json({ id: projectId, message: 'Project created successfully' });
  } catch (err) {
    console.error('Create project error:', err);
    res.status(500).json({ error: 'Failed to create project' });
  }
});

// POST /api/projects/:id/apply - Apply to collaborate
router.post('/:id/apply', authenticateToken, requireVerifiedEmail, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { message, roleApplied, contactInfo } = req.body;

    if (!message || !message.trim()) {
      res.status(400).json({ error: 'A short application message is required' });
      return;
    }

    const db = await getDatabase();

    // Check project existence and ownership
    const projRes = await db.exec(`SELECT owner_id, title FROM projects WHERE id = ?`, [id]);
    if (projRes.length === 0 || projRes[0].values.length === 0) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    const ownerId = projRes[0].values[0][0] as string;
    const projectTitle = projRes[0].values[0][1] as string;

    if (ownerId === req.userId) {
      res.status(400).json({ error: 'You cannot apply to your own project' });
      return;
    }

    // Check if already applied
    const existingApp = await db.exec(
      `SELECT id FROM project_applications WHERE project_id = ? AND applicant_id = ?`,
      [id, req.userId]
    );
    if (existingApp.length > 0 && existingApp[0].values.length > 0) {
      res.status(400).json({ error: 'You have already applied to this project' });
      return;
    }

    const now = new Date().toISOString();
    const appId = generateUUID();

    await db.run(
      `INSERT INTO project_applications (id, project_id, applicant_id, message, role_applied, contact_info, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
      [appId, id, req.userId, message.trim(), roleApplied ? roleApplied.trim() : 'Collaborator', contactInfo ? contactInfo.trim() : '', now, now]
    );

    // Fetch applicant name for notification
    const applicantRes = await db.exec(`SELECT full_name, username FROM users WHERE id = ?`, [req.userId]);
    let applicantName = 'A collaborator';
    if (applicantRes.length > 0 && applicantRes[0].values.length > 0) {
      applicantName = (applicantRes[0].values[0][0] as string) || `@${applicantRes[0].values[0][1]}`;
    }

    // Check duplicate notification
    const existingNotif = await db.exec(
      `SELECT id FROM notifications WHERE user_id = ? AND project_id = ? AND related_user_id = ? AND type = 'application_received'`,
      [ownerId, id, req.userId]
    );

    if (existingNotif.length === 0 || existingNotif[0].values.length === 0) {
      await db.run(
        `INSERT INTO notifications (id, user_id, type, title, message, project_id, related_user_id, read, created_at)
         VALUES (?, ?, 'application_received', 'New application', ?, ?, ?, 0, ?)`,
        [generateUUID(), ownerId, `${applicantName} applied to join ${projectTitle}.`, id, req.userId, now]
      );
    }

    saveDatabase();

    res.status(201).json({ id: appId, message: 'Application submitted successfully' });
  } catch (err) {
    console.error('Submit application error:', err);
    res.status(500).json({ error: 'Failed to submit application' });
  }
});

// GET /api/projects/:id/applications - Get applications for project (Project Owner only)
router.get('/:id/applications', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const db = await getDatabase();

    // Verify ownership
    const projRes = await db.exec(`SELECT owner_id FROM projects WHERE id = ?`, [id]);
    if (projRes.length === 0 || projRes[0].values.length === 0) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    const ownerId = projRes[0].values[0][0] as string;
    if (ownerId !== req.userId) {
      res.status(403).json({ error: 'Only the project owner can view applications' });
      return;
    }

    const result = await db.exec(
      `SELECT 
        pa.id, pa.applicant_id, pa.message, pa.role_applied, pa.contact_info, pa.status, pa.created_at,
        u.full_name, u.username, u.email,
        pr.avatar_url, pr.bio, pr.experience_level
       FROM project_applications pa
       JOIN users u ON pa.applicant_id = u.id
       LEFT JOIN profiles pr ON u.id = pr.user_id
       WHERE pa.project_id = ?
       ORDER BY pa.created_at DESC`,
      [id]
    );

    const applications = mapRows(result).map((app) => ({
      id: app.id,
      applicantId: app.applicant_id,
      fullName: app.full_name,
      username: app.username,
      email: app.email,
      avatarUrl: app.avatar_url || `https://api.dicebear.com/7.x/identicon/svg?seed=${app.username}`,
      bio: app.bio || '',
      experienceLevel: app.experience_level || 'Intermediate',
      message: app.message,
      roleApplied: app.role_applied || 'Collaborator',
      contactInfo: app.contact_info || '',
      status: app.status,
      createdAt: app.created_at
    }));

    res.json(applications);
  } catch (err) {
    console.error('Fetch project applications error:', err);
    res.status(500).json({ error: 'Failed to fetch applications' });
  }
});

// POST /api/applications/:id/status - Accept or reject application (Project Owner only)
router.post('/applications/:id/status', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // 'accepted' | 'rejected'

    if (!['accepted', 'rejected'].includes(status)) {
      res.status(400).json({ error: 'Status must be accepted or rejected' });
      return;
    }

    const db = await getDatabase();

    // Fetch application details
    const appRes = await db.exec(
      `SELECT pa.project_id, pa.applicant_id, pa.role_applied, p.owner_id, p.title as project_title
       FROM project_applications pa
       JOIN projects p ON pa.project_id = p.id
       WHERE pa.id = ?`,
      [id]
    );

    if (appRes.length === 0 || appRes[0].values.length === 0) {
      res.status(404).json({ error: 'Application not found' });
      return;
    }

    const [projectId, applicantId, roleApplied, ownerId, projectTitle] = appRes[0].values[0] as [string, string, string, string, string];

    if (ownerId !== req.userId) {
      res.status(403).json({ error: 'Only the project owner can review applications' });
      return;
    }

    const now = new Date().toISOString();

    // Update application status
    await db.run(
      `UPDATE project_applications SET status = ?, updated_at = ? WHERE id = ?`,
      [status, now, id]
    );

    // If accepted, add applicant to project_members and send notification
    if (status === 'accepted') {
      const existingMember = await db.exec(
        `SELECT id FROM project_members WHERE project_id = ? AND user_id = ?`,
        [projectId, applicantId]
      );

      if (existingMember.length === 0 || existingMember[0].values.length === 0) {
        await db.run(
          `INSERT INTO project_members (id, project_id, user_id, role, joined_at) VALUES (?, ?, ?, ?, ?)`,
          [generateUUID(), projectId, applicantId, roleApplied || 'Collaborator', now]
        );
      }

      // Check duplicate notification
      const existingNotif = await db.exec(
        `SELECT id FROM notifications WHERE user_id = ? AND project_id = ? AND type = 'application_accepted'`,
        [applicantId, projectId]
      );

      if (existingNotif.length === 0 || existingNotif[0].values.length === 0) {
        await db.run(
          `INSERT INTO notifications (id, user_id, type, title, message, project_id, related_user_id, read, created_at)
           VALUES (?, ?, 'application_accepted', 'Application accepted', ?, ?, ?, 0, ?)`,
          [generateUUID(), applicantId, `You've been accepted to join ${projectTitle}.`, projectId, req.userId, now]
        );
      }
    }

    saveDatabase();

    res.json({ message: `Application ${status}` });
  } catch (err) {
    console.error('Update application status error:', err);
    res.status(500).json({ error: 'Failed to update application status' });
  }
});

// DELETE /api/applications/:id - Withdraw application (Applicant only)
router.delete('/applications/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const db = await getDatabase();

    const appRes = await db.exec(
      `SELECT applicant_id FROM project_applications WHERE id = ?`,
      [id]
    );

    if (appRes.length === 0 || appRes[0].values.length === 0) {
      res.status(404).json({ error: 'Application not found' });
      return;
    }

    const applicantId = appRes[0].values[0][0] as string;
    if (applicantId !== req.userId) {
      res.status(403).json({ error: 'You can only withdraw your own applications' });
      return;
    }

    await db.run(`DELETE FROM project_applications WHERE id = ?`, [id]);
    saveDatabase();

    res.json({ message: 'Application withdrawn successfully' });
  } catch (err) {
    console.error('Withdraw application error:', err);
    res.status(500).json({ error: 'Failed to withdraw application' });
  }
});

// ==========================================
// WORKSPACE V1 ENDPOINTS
// ==========================================

async function checkWorkspaceAccess(db: any, projectId: string, userId: string) {
  const projRes = await db.exec(
    `SELECT id, owner_id, title, description, problem, aims, category, status, team_size, commitment, visibility, github_url, figma_url, demo_url, video_url, outcome_description, created_at
     FROM projects WHERE id = ?`,
    [projectId]
  );

  if (projRes.length === 0 || projRes[0].values.length === 0) {
    return { exists: false, isMember: false, isOwner: false, project: null };
  }

  const p = projRes[0].values[0];
  const ownerId = p[1] as string;
  const isOwner = ownerId === userId;

  let isMember = isOwner;
  if (!isOwner) {
    const memRes = await db.exec(
      `SELECT id FROM project_members WHERE project_id = ? AND user_id = ?`,
      [projectId, userId]
    );
    if (memRes.length > 0 && memRes[0].values.length > 0) {
      isMember = true;
    }
  }

  const project = {
    id: p[0] as string,
    ownerId: p[1] as string,
    title: p[2] as string,
    description: p[3] as string,
    problem: p[4] as string || '',
    aims: p[5] as string || '',
    category: p[6] as string,
    status: p[7] as string,
    teamSize: p[8] as number,
    commitment: p[9] as string || '',
    visibility: p[10] as string,
    githubUrl: p[11] as string || '',
    figmaUrl: p[12] as string || '',
    demoUrl: p[13] as string || '',
    videoUrl: p[14] as string || '',
    outcomeDescription: p[15] as string || '',
    createdAt: p[16] as string
  };

  return { exists: true, isMember, isOwner, project };
}

// GET /api/projects/:id/workspace - Private workspace data
router.get('/:id/workspace', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const db = await getDatabase();

    const access = await checkWorkspaceAccess(db, id, req.userId!);
    if (!access.exists) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    if (!access.isMember) {
      res.status(403).json({ error: 'Access denied: You are not an accepted member of this workspace' });
      return;
    }

    // Fetch Founder Info
    const founderRes = await db.exec(
      `SELECT u.id, u.full_name, u.username, pr.avatar_url
       FROM users u
       LEFT JOIN profiles pr ON u.id = pr.user_id
       WHERE u.id = ?`,
      [access.project.ownerId]
    );

    const founder = founderRes[0]?.values[0] ? {
      id: founderRes[0].values[0][0] as string,
      fullName: founderRes[0].values[0][1] as string,
      username: founderRes[0].values[0][2] as string,
      avatarUrl: founderRes[0].values[0][3] as string || null,
      role: 'Founder',
      isOwner: true
    } : null;

    // Fetch Accepted Members
    const membersRes = await db.exec(
      `SELECT pm.id, pm.user_id, pm.role, pm.joined_at, u.full_name, u.username, pr.avatar_url
       FROM project_members pm
       JOIN users u ON pm.user_id = u.id
       LEFT JOIN profiles pr ON u.id = pr.user_id
       WHERE pm.project_id = ?
       ORDER BY pm.joined_at ASC`,
      [id]
    );

    const members = (membersRes[0]?.values || []).map((m) => ({
      id: m[0] as string,
      userId: m[1] as string,
      role: m[2] as string,
      joinedAt: m[3] as string,
      fullName: m[4] as string,
      username: m[5] as string,
      avatarUrl: m[6] as string || null,
      isOwner: m[1] === access.project.ownerId
    }));

    // Combine roster ensuring founder is included
    const team = [];
    if (founder) team.push(founder);
    for (const m of members) {
      if (m.userId !== access.project.ownerId) {
        team.push(m);
      }
    }

    // Fetch Tasks
    const tasksRes = await db.exec(
      `SELECT t.id, t.title, t.description, t.assignee_id, t.status, t.due_date, t.created_by, t.created_at,
              u.full_name, u.username, pr.avatar_url
       FROM project_tasks t
       LEFT JOIN users u ON t.assignee_id = u.id
       LEFT JOIN profiles pr ON u.id = pr.user_id
       WHERE t.project_id = ?
       ORDER BY t.created_at DESC`,
      [id]
    );

    const tasks = (tasksRes[0]?.values || []).map((t) => ({
      id: t[0] as string,
      title: t[1] as string,
      description: t[2] as string || '',
      assigneeId: t[3] as string || null,
      status: t[4] as string,
      dueDate: t[5] as string || null,
      createdBy: t[6] as string,
      createdAt: t[7] as string,
      assigneeName: t[8] as string || null,
      assigneeUsername: t[9] as string || null,
      assigneeAvatar: t[10] as string || null
    }));

    // Fetch Updates
    const updatesRes = await db.exec(
      `SELECT up.id, up.user_id, up.content, up.created_at, u.full_name, u.username, pr.avatar_url
       FROM project_updates up
       JOIN users u ON up.user_id = u.id
       LEFT JOIN profiles pr ON u.id = pr.user_id
       WHERE up.project_id = ?
       ORDER BY up.created_at DESC`,
      [id]
    );

    const updates = (updatesRes[0]?.values || []).map((u) => ({
      id: u[0] as string,
      userId: u[1] as string,
      content: u[2] as string,
      createdAt: u[3] as string,
      fullName: u[4] as string,
      username: u[5] as string,
      avatarUrl: u[6] as string || null
    }));

    res.json({
      project: access.project,
      isOwner: access.isOwner,
      team,
      tasks,
      updates
    });
  } catch (err) {
    console.error('Fetch workspace error:', err);
    res.status(500).json({ error: 'Failed to load workspace data' });
  }
});

// PUT /api/projects/:id/resources - Update project resources
router.put('/:id/resources', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { githubUrl, figmaUrl, demoUrl, videoUrl } = req.body;

    if (!isSafeUrl(githubUrl) || !isSafeUrl(figmaUrl) || !isSafeUrl(demoUrl) || !isSafeUrl(videoUrl)) {
      res.status(400).json({ error: 'Unsafe or invalid URL protocol. Only http:// and https:// URLs are allowed.' });
      return;
    }

    const db = await getDatabase();

    const access = await checkWorkspaceAccess(db, id, req.userId!);
    if (!access.exists || !access.isMember) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    await db.run(
      `UPDATE projects SET github_url = ?, figma_url = ?, demo_url = ?, video_url = ?, updated_at = ? WHERE id = ?`,
      [githubUrl ? githubUrl.trim() : '', figmaUrl ? figmaUrl.trim() : '', demoUrl ? demoUrl.trim() : '', videoUrl ? videoUrl.trim() : '', new Date().toISOString(), id]
    );

    saveDatabase();
    res.json({ message: 'Project resources updated' });
  } catch (err) {
    console.error('Update resources error:', err);
    res.status(500).json({ error: 'Failed to update project resources' });
  }
});

// POST /api/projects/:id/tasks - Create task
router.post('/:id/tasks', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { title, description, assigneeId, status, dueDate } = req.body;

    const trimmedTitle = title ? String(title).trim() : '';
    const trimmedDesc = description ? String(description).trim() : '';

    if (!trimmedTitle) {
      res.status(400).json({ error: 'Task title is required' });
      return;
    }

    if (trimmedTitle.length > 150) {
      res.status(400).json({ error: 'Task title cannot exceed 150 characters' });
      return;
    }

    if (trimmedDesc.length > 2000) {
      res.status(400).json({ error: 'Task description cannot exceed 2000 characters' });
      return;
    }

    const db = await getDatabase();
    const access = await checkWorkspaceAccess(db, id, req.userId!);
    if (!access.exists || !access.isMember) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    // Verify task assignee is part of project team
    let validAssigneeId: string | null = null;
    if (assigneeId && typeof assigneeId === 'string' && assigneeId.trim()) {
      const targetUserId = assigneeId.trim();
      const isOwner = targetUserId === access.project.ownerId;
      let isMember = isOwner;

      if (!isOwner) {
        const memCheck = await db.exec(
          `SELECT id FROM project_members WHERE project_id = ? AND user_id = ?`,
          [id, targetUserId]
        );
        if (memCheck.length > 0 && memCheck[0].values.length > 0) {
          isMember = true;
        }
      }

      if (!isMember) {
        res.status(400).json({ error: 'Assigned user is not a member or founder of this project' });
        return;
      }
      validAssigneeId = targetUserId;
    }

    const taskId = generateUUID();
    const now = new Date().toISOString();

    await db.run(
      `INSERT INTO project_tasks (id, project_id, title, description, assignee_id, status, due_date, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [taskId, id, trimmedTitle, trimmedDesc, validAssigneeId, status || 'TODO', dueDate || null, req.userId, now, now]
    );

    saveDatabase();
    res.json({ message: 'Task created', taskId });
  } catch (err) {
    console.error('Create task error:', err);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

// PUT /api/projects/:id/tasks/:taskId - Update task
router.put('/:id/tasks/:taskId', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id, taskId } = req.params;
    const { title, description, assigneeId, status, dueDate } = req.body;

    const db = await getDatabase();
    const access = await checkWorkspaceAccess(db, id, req.userId!);
    if (!access.exists || !access.isMember) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    // Check if task exists in this project first
    const taskExistRes = await db.exec(
      `SELECT id FROM project_tasks WHERE id = ? AND project_id = ?`,
      [taskId, id]
    );
    if (taskExistRes.length === 0 || taskExistRes[0].values.length === 0) {
      res.status(404).json({ error: 'Task not found in this project' });
      return;
    }

    const trimmedTitle = title !== undefined ? String(title).trim() : undefined;
    const trimmedDesc = description !== undefined ? String(description).trim() : undefined;

    if (trimmedTitle !== undefined && trimmedTitle.length > 150) {
      res.status(400).json({ error: 'Task title cannot exceed 150 characters' });
      return;
    }

    if (trimmedDesc !== undefined && trimmedDesc.length > 2000) {
      res.status(400).json({ error: 'Task description cannot exceed 2000 characters' });
      return;
    }

    // Verify task assignee is part of project team
    let validAssigneeId: string | null = null;
    if (assigneeId && typeof assigneeId === 'string' && assigneeId.trim()) {
      const targetUserId = assigneeId.trim();
      const isOwner = targetUserId === access.project.ownerId;
      let isMember = isOwner;

      if (!isOwner) {
        const memCheck = await db.exec(
          `SELECT id FROM project_members WHERE project_id = ? AND user_id = ?`,
          [id, targetUserId]
        );
        if (memCheck.length > 0 && memCheck[0].values.length > 0) {
          isMember = true;
        }
      }

      if (!isMember) {
        res.status(400).json({ error: 'Assigned user is not a member or founder of this project' });
        return;
      }
      validAssigneeId = targetUserId;
    }

    const now = new Date().toISOString();
    await db.run(
      `UPDATE project_tasks
       SET title = COALESCE(?, title),
           description = COALESCE(?, description),
           assignee_id = ?,
           status = COALESCE(?, status),
           due_date = ?,
           updated_at = ?
       WHERE id = ? AND project_id = ?`,
      [trimmedTitle || null, trimmedDesc !== undefined ? trimmedDesc : null, validAssigneeId, status || null, dueDate || null, now, taskId, id]
    );

    saveDatabase();
    res.json({ message: 'Task updated' });
  } catch (err) {
    console.error('Update task error:', err);
    res.status(500).json({ error: 'Failed to update task' });
  }
});

// DELETE /api/projects/:id/tasks/:taskId - Delete task (Founder only)
router.delete('/:id/tasks/:taskId', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id, taskId } = req.params;
    const db = await getDatabase();

    const access = await checkWorkspaceAccess(db, id, req.userId!);
    if (!access.exists || !access.isOwner) {
      res.status(403).json({ error: 'Only the project founder can delete tasks' });
      return;
    }

    const taskExistRes = await db.exec(
      `SELECT id FROM project_tasks WHERE id = ? AND project_id = ?`,
      [taskId, id]
    );
    if (taskExistRes.length === 0 || taskExistRes[0].values.length === 0) {
      res.status(404).json({ error: 'Task not found in this project' });
      return;
    }

    await db.run(`DELETE FROM project_tasks WHERE id = ? AND project_id = ?`, [taskId, id]);
    saveDatabase();

    res.json({ message: 'Task deleted' });
  } catch (err) {
    console.error('Delete task error:', err);
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

// POST /api/projects/:id/updates - Post progress update
router.post('/:id/updates', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { content } = req.body;

    const trimmedContent = content ? String(content).trim() : '';

    if (!trimmedContent) {
      res.status(400).json({ error: 'Update content is required' });
      return;
    }

    if (trimmedContent.length > 2000) {
      res.status(400).json({ error: 'Update content cannot exceed 2000 characters' });
      return;
    }

    const db = await getDatabase();
    const access = await checkWorkspaceAccess(db, id, req.userId!);
    if (!access.exists || !access.isMember) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    const updateId = generateUUID();
    const now = new Date().toISOString();

    await db.run(
      `INSERT INTO project_updates (id, project_id, user_id, content, created_at) VALUES (?, ?, ?, ?, ?)`,
      [updateId, id, req.userId, trimmedContent, now]
    );

    saveDatabase();
    res.json({ message: 'Progress update posted', updateId });
  } catch (err) {
    console.error('Post update error:', err);
    res.status(500).json({ error: 'Failed to post update' });
  }
});

// POST /api/projects/:id/complete - Complete project (Founder only)
router.post('/:id/complete', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { outcomeDescription, githubUrl, demoUrl, videoUrl } = req.body;

    if (!isSafeUrl(githubUrl) || !isSafeUrl(demoUrl) || !isSafeUrl(videoUrl)) {
      res.status(400).json({ error: 'Unsafe or invalid URL protocol. Only http:// and https:// URLs are allowed.' });
      return;
    }

    const trimmedOutcome = outcomeDescription ? String(outcomeDescription).trim().slice(0, 3000) : '';

    const db = await getDatabase();
    const access = await checkWorkspaceAccess(db, id, req.userId!);
    if (!access.exists || !access.isOwner) {
      res.status(403).json({ error: 'Only the project founder can mark a project as completed' });
      return;
    }

    const now = new Date().toISOString();
    await db.run(
      `UPDATE projects
       SET status = 'Completed',
           outcome_description = ?,
           github_url = COALESCE(?, github_url),
           demo_url = COALESCE(?, demo_url),
           video_url = COALESCE(?, video_url),
           updated_at = ?
       WHERE id = ?`,
      [trimmedOutcome, githubUrl ? githubUrl.trim() : null, demoUrl ? demoUrl.trim() : null, videoUrl ? videoUrl.trim() : null, now, id]
    );

    saveDatabase();
    res.json({ message: 'Project marked as Completed' });
  } catch (err) {
    console.error('Complete project error:', err);
    res.status(500).json({ error: 'Failed to complete project' });
  }
});

export default router;
