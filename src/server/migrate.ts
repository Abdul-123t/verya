import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';
import pg from 'pg';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const dbDir = path.join(process.cwd(), 'data');
const dbPath = path.join(dbDir, 'veyra.db');

async function migrate() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error('❌ ERROR: DATABASE_URL is not set. Cannot run migration to PostgreSQL.');
    process.exit(1);
  }

  if (!fs.existsSync(dbPath)) {
    console.log('ℹ️ No SQLite database file found at "data/veyra.db". Nothing to migrate.');
    process.exit(0);
  }

  console.log('⚡ Starting Veyra SQLite to PostgreSQL Data Migration...');
  console.log(`📂 SQLite File Source: ${dbPath}`);
  console.log('🔑 PostgreSQL Target Pool Initialized...');

  // 1. Initialize SQLite Source
  const SQL = await initSqlJs();
  const fileBuffer = fs.readFileSync(dbPath);
  const sqliteDb = new SQL.Database(fileBuffer);

  // Helper to get SQLite rows
  function getSQLiteRows(table: string): any[] {
    try {
      const res = sqliteDb.exec(`SELECT * FROM ${table}`);
      if (!res || res.length === 0 || !res[0].values) return [];
      const columns = res[0].columns;
      return res[0].values.map((row: any[]) => {
        const obj: Record<string, any> = {};
        columns.forEach((col: string, idx: number) => {
          obj[col] = row[idx];
        });
        return obj;
      });
    } catch (err: any) {
      console.warn(`⚠️ Warning: Could not query table "${table}". It may not exist.`, err.message);
      return [];
    }
  }

  // 2. Initialize PostgreSQL Target Client
  const pgPool = new pg.Pool({ connectionString: dbUrl });
  const client = await pgPool.connect();

  try {
    // 3. Migrate each table in topological/foreign-key order
    console.log('\n--- 🚀 Migrating Skills Master List ---');
    const skills = getSQLiteRows('skills');
    console.log(`Found ${skills.length} skills in SQLite.`);
    for (const sk of skills) {
      await client.query(
        `INSERT INTO skills (id, name, category, created_at)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (id) DO NOTHING`,
        [sk.id, sk.name, sk.category, sk.created_at]
      );
    }
    console.log('✅ Skills migrated successfully.');

    console.log('\n--- 🚀 Migrating Users ---');
    const users = getSQLiteRows('users');
    console.log(`Found ${users.length} users in SQLite.`);
    for (const u of users) {
      await client.query(
        `INSERT INTO users (
          id, email, password_hash, full_name, username, is_admin, created_at, updated_at,
          email_verified, phone_number, phone_verified, verification_token_hash,
          verification_token_expires_at, password_reset_token_hash, password_reset_expires_at,
          email_otp_hash, email_otp_expires_at, email_otp_attempts, phone_otp_hash,
          phone_otp_expires_at, phone_otp_attempts, last_otp_sent_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8,
          $9, $10, $11, $12,
          $13, $14, $15,
          $16, $17, $18, $19,
          $20, $21, $22
        ) ON CONFLICT (id) DO NOTHING`,
        [
          u.id, u.email, u.password_hash, u.full_name, u.username, u.is_admin || 0, u.created_at, u.updated_at,
          u.email_verified || 0, u.phone_number || null, u.phone_verified || 0, u.verification_token_hash || null,
          u.verification_token_expires_at || null, u.password_reset_token_hash || null, u.password_reset_expires_at || null,
          u.email_otp_hash || null, u.email_otp_expires_at || null, u.email_otp_attempts || 0, u.phone_otp_hash || null,
          u.phone_otp_expires_at || null, u.phone_otp_attempts || 0, u.last_otp_sent_at || null
        ]
      );
    }
    console.log('✅ Users migrated successfully.');

    console.log('\n--- 🚀 Migrating Profiles ---');
    const profiles = getSQLiteRows('profiles');
    console.log(`Found ${profiles.length} profiles in SQLite.`);
    for (const p of profiles) {
      await client.query(
        `INSERT INTO profiles (
          user_id, avatar_url, bio, experience_level, availability, location, timezone, portfolio_url, github_url, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         ON CONFLICT (user_id) DO NOTHING`,
        [
          p.user_id, p.avatar_url, p.bio, p.experience_level, p.availability, p.location, p.timezone, p.portfolio_url, p.github_url, p.created_at, p.updated_at
        ]
      );
    }
    console.log('✅ Profiles migrated successfully.');

    console.log('\n--- 🚀 Migrating User Skills ---');
    const userSkills = getSQLiteRows('user_skills');
    console.log(`Found ${userSkills.length} user skills in SQLite.`);
    for (const us of userSkills) {
      await client.query(
        `INSERT INTO user_skills (id, user_id, skill_id, proficiency, created_at)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO NOTHING`,
        [us.id, us.user_id, us.skill_id, us.proficiency, us.created_at]
      );
    }
    console.log('✅ User Skills migrated successfully.');

    console.log('\n--- 🚀 Migrating User Interests ---');
    const userInterests = getSQLiteRows('user_interests');
    console.log(`Found ${userInterests.length} user interests in SQLite.`);
    for (const ui of userInterests) {
      await client.query(
        `INSERT INTO user_interests (id, user_id, interest, created_at)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (id) DO NOTHING`,
        [ui.id, ui.user_id, ui.interest, ui.created_at]
      );
    }
    console.log('✅ User Interests migrated successfully.');

    console.log('\n--- 🚀 Migrating Projects ---');
    const projects = getSQLiteRows('projects');
    console.log(`Found ${projects.length} projects in SQLite.`);
    for (const pr of projects) {
      await client.query(
        `INSERT INTO projects (
          id, owner_id, title, description, problem, aims, category, status, team_size, commitment, visibility, github_url, figma_url, demo_url, video_url, outcome_description, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
         ON CONFLICT (id) DO NOTHING`,
        [
          pr.id, pr.owner_id, pr.title, pr.description, pr.problem || '', pr.aims || '', pr.category, pr.status, pr.team_size || 3, pr.commitment || '', pr.visibility || 'Public',
          pr.github_url || '', pr.figma_url || '', pr.demo_url || '', pr.video_url || '', pr.outcome_description || '', pr.created_at, pr.updated_at
        ]
      );
    }
    console.log('✅ Projects migrated successfully.');

    console.log('\n--- 🚀 Migrating Project Skills ---');
    const projectSkills = getSQLiteRows('project_skills');
    console.log(`Found ${projectSkills.length} project skills in SQLite.`);
    for (const ps of projectSkills) {
      await client.query(
        `INSERT INTO project_skills (id, project_id, skill_name, created_at)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (id) DO NOTHING`,
        [ps.id, ps.project_id, ps.skill_name, ps.created_at]
      );
    }
    console.log('✅ Project Skills migrated successfully.');

    console.log('\n--- 🚀 Migrating Project Applications ---');
    const projectApplications = getSQLiteRows('project_applications');
    console.log(`Found ${projectApplications.length} applications in SQLite.`);
    for (const pa of projectApplications) {
      await client.query(
        `INSERT INTO project_applications (id, project_id, applicant_id, message, role_applied, contact_info, status, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (id) DO NOTHING`,
        [pa.id, pa.project_id, pa.applicant_id, pa.message, pa.role_applied || 'Collaborator', pa.contact_info || '', pa.status, pa.created_at, pa.updated_at]
      );
    }
    console.log('✅ Project Applications migrated successfully.');

    console.log('\n--- 🚀 Migrating Project Members ---');
    const projectMembers = getSQLiteRows('project_members');
    console.log(`Found ${projectMembers.length} project members in SQLite.`);
    for (const pm of projectMembers) {
      await client.query(
        `INSERT INTO project_members (id, project_id, user_id, role, joined_at)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO NOTHING`,
        [pm.id, pm.project_id, pm.user_id, pm.role, pm.joined_at]
      );
    }
    console.log('✅ Project Members migrated successfully.');

    console.log('\n--- 🚀 Migrating Project Tasks ---');
    const projectTasks = getSQLiteRows('project_tasks');
    console.log(`Found ${projectTasks.length} tasks in SQLite.`);
    for (const t of projectTasks) {
      await client.query(
        `INSERT INTO project_tasks (id, project_id, title, description, assignee_id, status, due_date, created_by, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (id) DO NOTHING`,
        [t.id, t.project_id, t.title, t.description || '', t.assignee_id || null, t.status, t.due_date || null, t.created_by, t.created_at, t.updated_at]
      );
    }
    console.log('✅ Project Tasks migrated successfully.');

    console.log('\n--- 🚀 Migrating Project Updates ---');
    const projectUpdates = getSQLiteRows('project_updates');
    console.log(`Found ${projectUpdates.length} progress updates in SQLite.`);
    for (const up of projectUpdates) {
      await client.query(
        `INSERT INTO project_updates (id, project_id, user_id, content, created_at)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO NOTHING`,
        [up.id, up.project_id, up.user_id, up.content, up.created_at]
      );
    }
    console.log('✅ Project Updates migrated successfully.');

    console.log('\n--- 🚀 Migrating Notifications ---');
    const notifications = getSQLiteRows('notifications');
    console.log(`Found ${notifications.length} notifications in SQLite.`);
    for (const n of notifications) {
      await client.query(
        `INSERT INTO notifications (id, user_id, type, title, message, project_id, related_user_id, read, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (id) DO NOTHING`,
        [n.id, n.user_id, n.type, n.title, n.message, n.project_id || null, n.related_user_id || null, n.read || 0, n.created_at]
      );
    }
    console.log('✅ Notifications migrated successfully.');

    console.log('\n🎉 ALL DATA MIGRATED SUCCESSFULLY FROM SQLITE TO POSTGRESQL! 🎉');

  } catch (err: any) {
    console.error('❌ Migration Error occurred:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pgPool.end();
  }
}

migrate();
