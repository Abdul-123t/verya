import express, { Response } from 'express';
import { getDatabase, saveDatabase } from '../db.js';
import { authenticateToken, AuthRequest } from '../auth.js';

const router = express.Router();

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

// GET /api/notifications - Get current user's notifications
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const db = await getDatabase();

    const result = await db.exec(
      `SELECT 
        n.id, n.user_id, n.type, n.title, n.message, n.project_id, n.related_user_id, n.read, n.created_at,
        p.title as project_title,
        ru.full_name as related_user_name, ru.username as related_user_username,
        pr.avatar_url as related_user_avatar
       FROM notifications n
       LEFT JOIN projects p ON n.project_id = p.id
       LEFT JOIN users ru ON n.related_user_id = ru.id
       LEFT JOIN profiles pr ON ru.id = pr.user_id
       WHERE n.user_id = ?
       ORDER BY n.created_at DESC
       LIMIT 50`,
      [req.userId]
    );

    const rows = mapRows(result);
    const notifications = rows.map((r) => ({
      id: r.id,
      type: r.type,
      title: r.title,
      message: r.message,
      projectId: r.project_id,
      projectTitle: r.project_title || null,
      relatedUserId: r.related_user_id,
      relatedUserName: r.related_user_name || null,
      relatedUserUsername: r.related_user_username || null,
      relatedUserAvatar: r.related_user_avatar || (r.related_user_username ? `https://api.dicebear.com/7.x/identicon/svg?seed=${r.related_user_username}` : null),
      read: Boolean(r.read),
      createdAt: r.created_at
    }));

    const unreadRes = await db.exec(
      `SELECT COUNT(*) as unread FROM notifications WHERE user_id = ? AND read = 0`,
      [req.userId]
    );
    const unreadCount = (unreadRes[0]?.values[0][0] as number) || 0;

    res.json({ notifications, unreadCount });
  } catch (err) {
    console.error('Fetch notifications error:', err);
    res.status(500).json({ error: 'Failed to retrieve notifications' });
  }
});

// POST /api/notifications/:id/read - Mark single notification as read
router.post('/:id/read', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const db = await getDatabase();

    await db.run(
      `UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?`,
      [id, req.userId]
    );

    saveDatabase();
    res.json({ success: true });
  } catch (err) {
    console.error('Mark notification read error:', err);
    res.status(500).json({ error: 'Failed to mark notification as read' });
  }
});

// POST /api/notifications/read-all - Mark all notifications as read
router.post('/read-all', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const db = await getDatabase();

    await db.run(
      `UPDATE notifications SET read = 1 WHERE user_id = ? AND read = 0`,
      [req.userId]
    );

    saveDatabase();
    res.json({ success: true });
  } catch (err) {
    console.error('Mark all read error:', err);
    res.status(500).json({ error: 'Failed to mark all notifications as read' });
  }
});

export default router;
