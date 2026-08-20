import dotenv from 'dotenv';
dotenv.config({ override: true });

import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import pg from 'pg';

let sqliteDbInstance: any = null;
let pgPoolInstance: pg.Pool | null = null;

const dbDir = path.join(process.cwd(), 'data');
const dbPath = path.join(dbDir, 'veyra.db');

export function generateUUID(): string {
  return crypto.randomUUID();
}

export function saveDatabase() {
  if (pgPoolInstance) {
    // No-op for PostgreSQL
    return;
  }
  if (!sqliteDbInstance) return;
  try {
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }
    const data = sqliteDbInstance.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(dbPath, buffer);
  } catch (err) {
    console.error('Failed to save database to disk:', err);
  }
}

export interface VeyraDatabase {
  run(query: string, params?: any[]): Promise<void>;
  exec(query: string, params?: any[]): Promise<any[]>;
}

class SQLiteDatabaseWrapper implements VeyraDatabase {
  isPostgres = false;
  private db: any;
  constructor(db: any) {
    this.db = db;
  }
  async run(query: string, params: any[] = []): Promise<void> {
    this.db.run(query, params);
  }
  async exec(query: string, params: any[] = []): Promise<any[]> {
    return this.db.exec(query, params);
  }
}

class PostgresDatabaseWrapper implements VeyraDatabase {
  isPostgres = true;
  private pool: pg.Pool;
  constructor(pool: pg.Pool) {
    this.pool = pool;
  }
  async run(query: string, params: any[] = []): Promise<void> {
    const pgQuery = this.convertPlaceholders(query);
    await this.pool.query(pgQuery, params);
  }
  async exec(query: string, params: any[] = []): Promise<any[]> {
    const pgQuery = this.convertPlaceholders(query);
    const res = await this.pool.query(pgQuery, params);
    
    // Map pg fields/rows to sql.js format
    const columns = res.fields.map(f => f.name);
    const values = res.rows.map(row => columns.map(col => row[col]));
    
    return [{ columns, values }];
  }

  private convertPlaceholders(query: string): string {
    let index = 1;
    return query.replace(/\?/g, () => `$${index++}`);
  }
}

let unifiedDbInstance: VeyraDatabase | null = null;

export async function getDatabase(): Promise<VeyraDatabase> {
  if (unifiedDbInstance) return unifiedDbInstance;

  let dbUrl = process.env.DATABASE_URL;

  if (dbUrl) {
    try {
      console.log('Database URL configured. Initializing PostgreSQL...');
      
      let useSsl: any = { rejectUnauthorized: false };
      try {
        const u = new URL(dbUrl);
        if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') {
          useSsl = false;
        } else if (u.searchParams.get('sslmode') === 'disable') {
          useSsl = false;
        }
      } catch (e) {
        // Ignore parsing errors, default to using SSL
      }

      const poolConfig: pg.PoolConfig = {
        connectionString: dbUrl,
        connectionTimeoutMillis: 10000,
      };
      
      if (useSsl !== false) {
        poolConfig.ssl = useSsl;
      }

      pgPoolInstance = new pg.Pool(poolConfig);
      const wrapper = new PostgresDatabaseWrapper(pgPoolInstance);
      
      // Initialize Schema on PostgreSQL
      await initSchema(wrapper);
      unifiedDbInstance = wrapper;
      console.log('✅ PostgreSQL successfully initialized and schema applied.');
    } catch (pgError: any) {
      console.warn('⚠️ PostgreSQL connection failed (' + (pgError.message || pgError) + '). Falling back to local SQLite database for development.');
      pgPoolInstance = null;
      unifiedDbInstance = null;
      delete process.env.DATABASE_URL;
      if (process.env.NODE_ENV === 'production') {
        throw new Error(`[FATAL] Failed to connect to configured PostgreSQL database. Production safety prohibits silent SQLite fallback. Error: ${pgError.message}`);
      }
    }
  }

  if (!unifiedDbInstance) {
    if (process.env.NODE_ENV === 'production' && !dbUrl) {
      throw new Error('[FATAL CONFIGURATION ERROR] DATABASE_URL is required in production. Production safety prohibits silent SQLite fallback.');
    }
    
    console.log('Initializing local SQLite database...');
    const SQL = await initSqlJs();
    if (fs.existsSync(dbPath)) {
      try {
        const fileBuffer = fs.readFileSync(dbPath);
        sqliteDbInstance = new SQL.Database(fileBuffer);
      } catch (e) {
        console.warn('Could not read existing DB file, creating new database.', e);
        sqliteDbInstance = new SQL.Database();
      }
    } else {
      sqliteDbInstance = new SQL.Database();
    }
    
    const wrapper = new SQLiteDatabaseWrapper(sqliteDbInstance);
    await initSchema(wrapper);
    saveDatabase();
    unifiedDbInstance = wrapper;
  }

  return unifiedDbInstance;
}

export async function closePool(): Promise<void> {
  if (pgPoolInstance) {
    await pgPoolInstance.end();
    pgPoolInstance = null;
  }
  unifiedDbInstance = null;
}

async function initSchema(db: VeyraDatabase) {
  // Users table
  await db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      username TEXT UNIQUE NOT NULL,
      is_admin INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  // Create lowercase unique indexes for case-insensitive uniqueness
  await db.run(`CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON users(LOWER(email));`);
  await db.run(`CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_lower ON users(LOWER(username));`);

  // Migration for users table
  const userColumnsToMigrate = [
    { name: 'is_admin', type: 'INTEGER DEFAULT 0' },
    { name: 'email_verified', type: 'INTEGER DEFAULT 0' },
    { name: 'phone_number', type: 'TEXT' },
    { name: 'phone_verified', type: 'INTEGER DEFAULT 0' },
    { name: 'verification_token_hash', type: 'TEXT' },
    { name: 'verification_token_expires_at', type: 'TEXT' },
    { name: 'password_reset_token_hash', type: 'TEXT' },
    { name: 'password_reset_expires_at', type: 'TEXT' },
    { name: 'email_otp_hash', type: 'TEXT' },
    { name: 'email_otp_expires_at', type: 'TEXT' },
    { name: 'email_otp_attempts', type: 'INTEGER DEFAULT 0' },
    { name: 'phone_otp_hash', type: 'TEXT' },
    { name: 'phone_otp_expires_at', type: 'TEXT' },
    { name: 'phone_otp_attempts', type: 'INTEGER DEFAULT 0' },
    { name: 'last_otp_sent_at', type: 'TEXT' }
  ];

  for (const col of userColumnsToMigrate) {
    try {
      await db.run(`ALTER TABLE users ADD COLUMN ${col.name} ${col.type};`);
    } catch {
      // Column already exists
    }
  }

  // Backward compatibility: Mark pre-existing legacy accounts as email_verified = 1
  try {
    await db.run(`UPDATE users SET email_verified = 1 WHERE email_verified IS NULL OR (verification_token_hash IS NULL AND created_at < '2026-08-13T05:00:00.000Z');`);
  } catch {
    // Ignore migration error
  }

  // Grant admin privilege if ADMIN_EMAIL is set
  if (process.env.ADMIN_EMAIL) {
    const adminEmail = process.env.ADMIN_EMAIL.trim().toLowerCase();
    await db.run(`UPDATE users SET is_admin = 1 WHERE LOWER(email) = ?;`, [adminEmail]);
  }

  // Profiles table
  await db.run(`
    CREATE TABLE IF NOT EXISTS profiles (
      user_id TEXT PRIMARY KEY,
      avatar_url TEXT,
      bio TEXT,
      experience_level TEXT,
      availability TEXT,
      location TEXT,
      timezone TEXT,
      portfolio_url TEXT,
      github_url TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Federated/Social login user identities table
  await db.run(`
    CREATE TABLE IF NOT EXISTS user_identities (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      provider TEXT NOT NULL,
      provider_user_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(provider, provider_user_id)
    );
  `);

  // Skills master list
  await db.run(`
    CREATE TABLE IF NOT EXISTS skills (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      category TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  // User Skills junction table
  await db.run(`
    CREATE TABLE IF NOT EXISTS user_skills (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      skill_id TEXT NOT NULL,
      proficiency TEXT NOT NULL DEFAULT 'Intermediate',
      created_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(skill_id) REFERENCES skills(id) ON DELETE CASCADE,
      UNIQUE(user_id, skill_id)
    );
  `);

  // User Interests table
  await db.run(`
    CREATE TABLE IF NOT EXISTS user_interests (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      interest TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Projects table foundation
  await db.run(`
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      problem TEXT,
      aims TEXT,
      category TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Idea',
      team_size INTEGER DEFAULT 3,
      commitment TEXT,
      visibility TEXT DEFAULT 'Public',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(owner_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Project Skills required junction table
  await db.run(`
    CREATE TABLE IF NOT EXISTS project_skills (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      skill_name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
    );
  `);

  // Project Applications table
  await db.run(`
    CREATE TABLE IF NOT EXISTS project_applications (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      applicant_id TEXT NOT NULL,
      message TEXT NOT NULL,
      role_applied TEXT,
      contact_info TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY(applicant_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(project_id, applicant_id)
    );
  `);

  // Project Members / Team table
  await db.run(`
    CREATE TABLE IF NOT EXISTS project_members (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'Collaborator',
      joined_at TEXT NOT NULL,
      FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(project_id, user_id)
    );
  `);

  // Notifications table
  await db.run(`
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      project_id TEXT,
      related_user_id TEXT,
      read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY(related_user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Project Tasks table for Workspace V1
  await db.run(`
    CREATE TABLE IF NOT EXISTS project_tasks (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      assignee_id TEXT,
      status TEXT NOT NULL DEFAULT 'TODO',
      due_date TEXT,
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY(assignee_id) REFERENCES users(id) ON DELETE SET NULL,
      FOREIGN KEY(created_by) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Project Updates table for Workspace V1
  await db.run(`
    CREATE TABLE IF NOT EXISTS project_updates (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Migration for projects table fields
  const projectFields = ['github_url', 'figma_url', 'demo_url', 'video_url', 'outcome_description'];
  for (const field of projectFields) {
    try {
      await db.run(`ALTER TABLE projects ADD COLUMN ${field} TEXT;`);
    } catch {
      // Column already exists
    }
  }

  // Seed default skills if empty
  const skillCountResult = await db.exec(`SELECT COUNT(*) as count FROM skills;`);
  const count = skillCountResult[0]?.values[0][0] as number || 0;

  if (count === 0) {
    const defaultSkills = [
      { name: 'Frontend', category: 'Engineering' },
      { name: 'Backend', category: 'Engineering' },
      { name: 'Full Stack', category: 'Engineering' },
      { name: 'Mobile', category: 'Engineering' },
      { name: 'AI/ML', category: 'Engineering' },
      { name: 'DevOps', category: 'Engineering' },
      { name: 'UI Design', category: 'Design' },
      { name: 'UX Design', category: 'Design' },
      { name: 'Graphic Design', category: 'Design' },
      { name: 'Product Design', category: 'Design' },
      { name: 'Motion Design', category: 'Design' },
      { name: 'Marketing', category: 'Business' },
      { name: 'Sales', category: 'Business' },
      { name: 'Business Development', category: 'Business' },
      { name: 'Product Management', category: 'Business' },
      { name: 'Video', category: 'Creative' },
      { name: 'Photography', category: 'Creative' },
      { name: 'Writing', category: 'Creative' },
      { name: 'Music', category: 'Creative' },
      { name: 'Animation', category: 'Creative' },
      { name: 'Data Analysis', category: 'Research' },
      { name: 'Research', category: 'Research' },
      { name: 'Academic Writing', category: 'Research' }
    ];

    const now = new Date().toISOString();
    for (const sk of defaultSkills) {
      await db.run(
        `INSERT INTO skills (id, name, category, created_at) VALUES (?, ?, ?, ?);`,
        [generateUUID(), sk.name, sk.category, now]
      );
    }
  }

  // Ensure Row Level Security (RLS) is enabled for all tables in PostgreSQL
  // This explicitly blocks the Supabase PostgREST Data API (anon/authenticated roles)
  // from accessing the tables directly from the frontend, ensuring all access 
  // must go through the Veyra Express backend API.
  if ((db as any).isPostgres) {
    const tables = [
      'users', 'profiles', 'user_identities', 'skills', 'user_skills', 'user_interests', 
      'projects', 'project_skills', 'project_applications', 'project_members', 
      'notifications', 'project_tasks', 'project_updates'
    ];
    for (const table of tables) {
      await db.run(`ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY;`);
    }
    console.log('[Veyra Security] Enabled Row Level Security on all public tables to prevent unauthorized Supabase Data API access.');
  }
}
