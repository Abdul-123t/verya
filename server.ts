import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import authRoutes from './src/server/routes/auth.js';
import profileRoutes from './src/server/routes/profile.js';
import skillsRoutes from './src/server/routes/skills.js';
import projectsRoutes from './src/server/routes/projects.js';
import notificationsRoutes from './src/server/routes/notifications.js';
import adminRoutes from './src/server/routes/admin.js';
import { getDatabase } from './src/server/db.js';

export const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Initialize Relational Database
getDatabase().then(() => {
  console.log('[Veyra Server] Relational database initialized.');
}).catch((err) => {
  console.error('[Veyra Server] Database init failed:', err);
});

// API Routes
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Veyra Platform Engine',
    version: '0.1.0-phase1',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/skills', skillsRoutes);
app.use('/api/projects', projectsRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/admin', adminRoutes);

async function startLocalServer() {
  // Vite Middleware in Development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Veyra] Server running on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startLocalServer();
}

export default app;
