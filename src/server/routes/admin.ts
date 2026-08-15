import express, { Response } from 'express';
import { getDatabase } from '../db.js';
import { authenticateToken, requireAdmin, AuthRequest } from '../auth.js';

const router = express.Router();

// Apply auth + admin middleware to all routes in this file
router.use(authenticateToken);
router.use(requireAdmin);

// GET /api/admin/overview
router.get('/overview', async (req: AuthRequest, res: Response) => {
  try {
    const db = await getDatabase();

    // 1. Core Metrics
    const totalUsersRes = await db.exec(`SELECT COUNT(*) FROM users`);
    const totalUsers = (totalUsersRes[0]?.values[0][0] as number) || 0;

    const totalProjectsRes = await db.exec(`SELECT COUNT(*) FROM projects`);
    const totalProjects = (totalProjectsRes[0]?.values[0][0] as number) || 0;

    const activeProjectsRes = await db.exec(`SELECT COUNT(*) FROM projects WHERE status != 'Completed'`);
    const activeProjects = (activeProjectsRes[0]?.values[0][0] as number) || 0;

    const completedProjectsRes = await db.exec(`SELECT COUNT(*) FROM projects WHERE status = 'Completed'`);
    const completedProjects = (completedProjectsRes[0]?.values[0][0] as number) || 0;

    const totalApplicationsRes = await db.exec(`SELECT COUNT(*) FROM project_applications`);
    const totalApplications = (totalApplicationsRes[0]?.values[0][0] as number) || 0;

    const totalCollaboratorsRes = await db.exec(`SELECT COUNT(DISTINCT user_id) FROM project_members`);
    const totalCollaborators = (totalCollaboratorsRes[0]?.values[0][0] as number) || 0;

    const acceptedAppsRes = await db.exec(`SELECT COUNT(*) FROM project_applications WHERE status = 'accepted'`);
    const acceptedApplications = (acceptedAppsRes[0]?.values[0][0] as number) || 0;

    const foundersCountRes = await db.exec(`SELECT COUNT(DISTINCT owner_id) FROM projects`);
    const foundersCount = (foundersCountRes[0]?.values[0][0] as number) || 0;

    // 2. Conversion Metrics
    const userToFounderRatio = totalUsers > 0 ? Number((foundersCount / totalUsers).toFixed(2)) : null;
    const projectToApplicationRatio = totalProjects > 0 ? Number((totalApplications / totalProjects).toFixed(2)) : null;
    const applicationAcceptanceRate = totalApplications > 0 ? Number((acceptedApplications / totalApplications).toFixed(2)) : null;
    const projectCompletionRate = totalProjects > 0 ? Number((completedProjects / totalProjects).toFixed(2)) : null;

    // 3. Activation Funnel Pipeline
    const applicantsCountRes = await db.exec(`SELECT COUNT(DISTINCT applicant_id) FROM project_applications`);
    const applicantsCount = (applicantsCountRes[0]?.values[0][0] as number) || 0;

    const workspaceParticipantsRes = await db.exec(`
      SELECT COUNT(DISTINCT user_id) FROM (
        SELECT created_by AS user_id FROM project_tasks
        UNION
        SELECT user_id FROM project_updates
      )
    `);
    const workspaceParticipantsCount = (workspaceParticipantsRes[0]?.values[0][0] as number) || 0;

    const completedFoundersRes = await db.exec(`SELECT COUNT(DISTINCT owner_id) FROM projects WHERE status = 'Completed'`);
    const completedFoundersCount = (completedFoundersRes[0]?.values[0][0] as number) || 0;

    const activationPipeline = {
      registered: totalUsers,
      createdProject: foundersCount,
      submittedApplication: applicantsCount,
      acceptedCollaboration: totalCollaborators,
      workspaceParticipation: workspaceParticipantsCount,
      completedProject: completedFoundersCount
    };

    // 4. Chronological Recent Activity Feed (real DB records)
    const recentActivities: Array<{
      id: string;
      type: 'user_registered' | 'project_created' | 'application_submitted' | 'application_accepted' | 'project_completed';
      actor: string;
      action: string;
      target: string;
      timestamp: string;
    }> = [];

    // Registered users
    const usersFeed = await db.exec(`SELECT id, full_name, username, created_at FROM users ORDER BY created_at DESC LIMIT 10`);
    if (usersFeed.length > 0) {
      for (const row of usersFeed[0].values) {
        recentActivities.push({
          id: `usr_${row[0]}`,
          type: 'user_registered',
          actor: (row[1] as string) || (row[2] as string) || 'New User',
          action: 'joined Veyra',
          target: 'Platform',
          timestamp: row[3] as string
        });
      }
    }

    // Projects created
    const projectsFeed = await db.exec(`
      SELECT p.id, p.title, u.full_name, p.created_at
      FROM projects p
      JOIN users u ON p.owner_id = u.id
      ORDER BY p.created_at DESC LIMIT 10
    `);
    if (projectsFeed.length > 0) {
      for (const row of projectsFeed[0].values) {
        recentActivities.push({
          id: `prj_${row[0]}`,
          type: 'project_created',
          actor: (row[2] as string) || 'Founder',
          action: 'created project',
          target: row[1] as string,
          timestamp: row[3] as string
        });
      }
    }

    // Applications submitted
    const appsFeed = await db.exec(`
      SELECT pa.id, u.full_name, p.title, pa.role_applied, pa.created_at
      FROM project_applications pa
      JOIN users u ON pa.applicant_id = u.id
      JOIN projects p ON pa.project_id = p.id
      ORDER BY pa.created_at DESC LIMIT 10
    `);
    if (appsFeed.length > 0) {
      for (const row of appsFeed[0].values) {
        recentActivities.push({
          id: `app_${row[0]}`,
          type: 'application_submitted',
          actor: (row[1] as string) || 'Applicant',
          action: `applied as ${row[3] || 'Collaborator'} to`,
          target: row[2] as string,
          timestamp: row[4] as string
        });
      }
    }

    // Applications accepted / Collaborators joined
    const membersFeed = await db.exec(`
      SELECT pm.id, u.full_name, p.title, pm.joined_at
      FROM project_members pm
      JOIN users u ON pm.user_id = u.id
      JOIN projects p ON pm.project_id = p.id
      ORDER BY pm.joined_at DESC LIMIT 10
    `);
    if (membersFeed.length > 0) {
      for (const row of membersFeed[0].values) {
        recentActivities.push({
          id: `mem_${row[0]}`,
          type: 'application_accepted',
          actor: (row[1] as string) || 'Collaborator',
          action: 'joined team for',
          target: row[2] as string,
          timestamp: row[3] as string
        });
      }
    }

    // Projects completed
    const completedFeed = await db.exec(`
      SELECT p.id, p.title, u.full_name, p.updated_at
      FROM projects p
      JOIN users u ON p.owner_id = u.id
      WHERE p.status = 'Completed'
      ORDER BY p.updated_at DESC LIMIT 10
    `);
    if (completedFeed.length > 0) {
      for (const row of completedFeed[0].values) {
        recentActivities.push({
          id: `cmp_${row[0]}`,
          type: 'project_completed',
          actor: (row[2] as string) || 'Founder',
          action: 'completed project',
          target: row[1] as string,
          timestamp: row[3] as string
        });
      }
    }

    // Sort all activities by timestamp descending
    recentActivities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    res.json({
      metrics: {
        totalUsers,
        totalProjects,
        totalApplications,
        activeProjects,
        completedProjects,
        totalCollaborators
      },
      conversion: {
        userToFounderRatio,
        projectToApplicationRatio,
        applicationAcceptanceRate,
        projectCompletionRate
      },
      activationPipeline,
      recentActivity: recentActivities.slice(0, 20)
    });
  } catch (err: any) {
    console.error('Admin overview error:', err);
    res.status(500).json({ error: 'Failed to generate admin overview' });
  }
});

// GET /api/admin/users?search=
router.get('/users', async (req: AuthRequest, res: Response) => {
  try {
    const search = (req.query.search as string || '').trim().toLowerCase();
    const db = await getDatabase();

    let query = `
      SELECT id, email, full_name, username, created_at, is_admin
      FROM users
    `;
    const params: any[] = [];

    if (search) {
      query += ` WHERE LOWER(full_name) LIKE ? OR LOWER(username) LIKE ? OR LOWER(email) LIKE ?`;
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    query += ` ORDER BY created_at DESC LIMIT 100`;

    const result = await db.exec(query, params);
    const users: any[] = [];

    if (result.length > 0) {
      for (const row of result[0].values) {
        const uId = row[0] as string;

        const projectsCreatedRes = await db.exec(`SELECT COUNT(*) FROM projects WHERE owner_id = ?`, [uId]);
        const projectsCreatedCount = (projectsCreatedRes[0]?.values[0][0] as number) || 0;

        const appsRes = await db.exec(`SELECT COUNT(*) FROM project_applications WHERE applicant_id = ?`, [uId]);
        const appsCount = (appsRes[0]?.values[0][0] as number) || 0;

        const collabRes = await db.exec(`SELECT COUNT(*) FROM project_members WHERE user_id = ?`, [uId]);
        const collabCount = (collabRes[0]?.values[0][0] as number) || 0;

        users.push({
          id: uId,
          email: row[1],
          fullName: row[2],
          username: row[3],
          createdAt: row[4],
          isAdmin: Number(row[5] || 0) === 1,
          projectsCreatedCount,
          applicationsSubmittedCount: appsCount,
          collaborationsCount: collabCount
        });
      }
    }

    res.json({ users });
  } catch (err: any) {
    console.error('Admin users error:', err);
    res.status(500).json({ error: 'Failed to fetch users list' });
  }
});

// GET /api/admin/users/:id
router.get('/users/:id', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.params.id;
    const db = await getDatabase();

    const userRes = await db.exec(
      `SELECT id, email, full_name, username, created_at, is_admin FROM users WHERE id = ?`,
      [userId]
    );

    if (userRes.length === 0 || userRes[0].values.length === 0) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const row = userRes[0].values[0];
    const user = {
      id: row[0] as string,
      email: row[1] as string,
      fullName: row[2] as string,
      username: row[3] as string,
      createdAt: row[4] as string,
      isAdmin: Number(row[5] || 0) === 1
    };

    const profileRes = await db.exec(
      `SELECT avatar_url, bio, experience_level, availability, location, portfolio_url, github_url FROM profiles WHERE user_id = ?`,
      [userId]
    );

    let profile: any = null;
    if (profileRes.length > 0 && profileRes[0].values.length > 0) {
      const p = profileRes[0].values[0];
      profile = {
        avatarUrl: p[0],
        bio: p[1],
        experienceLevel: p[2],
        availability: p[3],
        location: p[4],
        portfolioUrl: p[5],
        githubUrl: p[6]
      };
    }

    // Projects created
    const createdProjectsRes = await db.exec(
      `SELECT id, title, category, status, created_at FROM projects WHERE owner_id = ? ORDER BY created_at DESC`,
      [userId]
    );
    const projectsCreated = (createdProjectsRes[0]?.values || []).map((p) => ({
      id: p[0],
      title: p[1],
      category: p[2],
      status: p[3],
      createdAt: p[4]
    }));

    // Applications submitted
    const appsRes = await db.exec(
      `SELECT pa.id, pa.project_id, p.title, pa.role_applied, pa.status, pa.created_at
       FROM project_applications pa
       JOIN projects p ON pa.project_id = p.id
       WHERE pa.applicant_id = ? ORDER BY pa.created_at DESC`,
      [userId]
    );
    const applicationsSubmitted = (appsRes[0]?.values || []).map((a) => ({
      id: a[0],
      projectId: a[1],
      projectTitle: a[2],
      roleApplied: a[3],
      status: a[4],
      createdAt: a[5]
    }));

    // Joined projects
    const joinedRes = await db.exec(
      `SELECT pm.id, pm.project_id, p.title, pm.role, pm.joined_at
       FROM project_members pm
       JOIN projects p ON pm.project_id = p.id
       WHERE pm.user_id = ? ORDER BY pm.joined_at DESC`,
      [userId]
    );
    const projectsJoined = (joinedRes[0]?.values || []).map((j) => ({
      id: j[0],
      projectId: j[1],
      projectTitle: j[2],
      role: j[3],
      joinedAt: j[4]
    }));

    res.json({
      user,
      profile,
      projectsCreated,
      applicationsSubmitted,
      projectsJoined
    });
  } catch (err: any) {
    console.error('Admin user detail error:', err);
    res.status(500).json({ error: 'Failed to fetch user detail' });
  }
});

// GET /api/admin/projects?status=
router.get('/projects', async (req: AuthRequest, res: Response) => {
  try {
    const statusFilter = (req.query.status as string || 'All').trim();
    const db = await getDatabase();

    let query = `
      SELECT p.id, p.title, p.description, p.category, p.status, p.team_size, p.created_at, p.updated_at,
             p.owner_id, u.full_name, u.email
      FROM projects p
      JOIN users u ON p.owner_id = u.id
    `;
    const params: any[] = [];

    if (statusFilter !== 'All') {
      query += ` WHERE p.status = ?`;
      params.push(statusFilter);
    }

    query += ` ORDER BY p.created_at DESC LIMIT 100`;

    const result = await db.exec(query, params);
    const projects: any[] = [];

    if (result.length > 0) {
      for (const row of result[0].values) {
        const pId = row[0] as string;

        const appsRes = await db.exec(`SELECT COUNT(*) FROM project_applications WHERE project_id = ?`, [pId]);
        const appsCount = (appsRes[0]?.values[0][0] as number) || 0;

        const membersRes = await db.exec(`SELECT COUNT(*) FROM project_members WHERE project_id = ?`, [pId]);
        const membersCount = (membersRes[0]?.values[0][0] as number) || 0;

        const tasksRes = await db.exec(`SELECT COUNT(*) FROM project_tasks WHERE project_id = ?`, [pId]);
        const tasksCount = (tasksRes[0]?.values[0][0] as number) || 0;

        const updatesRes = await db.exec(`SELECT COUNT(*) FROM project_updates WHERE project_id = ?`, [pId]);
        const updatesCount = (updatesRes[0]?.values[0][0] as number) || 0;

        projects.push({
          id: pId,
          title: row[1],
          description: row[2],
          category: row[3],
          status: row[4],
          teamSize: row[5],
          createdAt: row[6],
          updatedAt: row[7],
          ownerId: row[8],
          founderName: row[9],
          founderEmail: row[10],
          applicationsCount: appsCount,
          membersCount: membersCount,
          tasksCount,
          updatesCount
        });
      }
    }

    res.json({ projects });
  } catch (err: any) {
    console.error('Admin projects error:', err);
    res.status(500).json({ error: 'Failed to fetch projects' });
  }
});

// GET /api/admin/applications?status=
router.get('/applications', async (req: AuthRequest, res: Response) => {
  try {
    const statusFilter = (req.query.status as string || 'All').trim().toLowerCase();
    const db = await getDatabase();

    let query = `
      SELECT pa.id, pa.project_id, p.title as project_title, pa.applicant_id,
             u.full_name as applicant_name, u.email as applicant_email,
             pa.role_applied, pa.message, pa.contact_info, pa.status, pa.created_at,
             owner.full_name as founder_name
      FROM project_applications pa
      JOIN projects p ON pa.project_id = p.id
      JOIN users u ON pa.applicant_id = u.id
      JOIN users owner ON p.owner_id = owner.id
    `;
    const params: any[] = [];

    if (statusFilter !== 'all') {
      query += ` WHERE LOWER(pa.status) = ?`;
      params.push(statusFilter);
    }

    query += ` ORDER BY pa.created_at DESC LIMIT 100`;

    const result = await db.exec(query, params);
    const applications: any[] = [];

    if (result.length > 0) {
      for (const row of result[0].values) {
        applications.push({
          id: row[0],
          projectId: row[1],
          projectTitle: row[2],
          applicantId: row[3],
          applicantName: row[4],
          applicantEmail: row[5],
          roleApplied: row[6],
          message: row[7],
          contactInfo: row[8],
          status: row[9],
          createdAt: row[10],
          founderName: row[11]
        });
      }
    }

    res.json({ applications });
  } catch (err: any) {
    console.error('Admin applications error:', err);
    res.status(500).json({ error: 'Failed to fetch applications' });
  }
});

export default router;
