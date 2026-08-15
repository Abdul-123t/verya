import express, { Response } from 'express';
import { getDatabase } from '../db.js';

const router = express.Router();

// GET /api/skills
router.get('/', async (req, res: Response) => {
  try {
    const db = await getDatabase();
    const result = await db.exec(`SELECT id, name, category FROM skills ORDER BY category ASC, name ASC`);

    if (result.length === 0) {
      res.json([]);
      return;
    }

    const skills = result[0].values.map((row) => ({
      id: row[0] as string,
      name: row[1] as string,
      category: row[2] as string
    }));

    res.json(skills);
  } catch (err) {
    console.error('Fetch skills error:', err);
    res.status(500).json({ error: 'Failed to fetch master skills' });
  }
});

export default router;
