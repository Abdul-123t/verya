import dotenv from 'dotenv';
dotenv.config({ override: true });

import { getDatabase, generateUUID, closePool } from './db.js';

async function testPersistence() {
  console.log('==================================================');
  console.log('     VEYRA POSTGRESQL PERSISTENCE TEST RUNNER     ');
  console.log('==================================================');

  // 1. Get the database wrapper instance
  const db = await getDatabase();
  console.log('Connected successfully. Database initialization verified.');

  const userId = 'user_test_persist_' + generateUUID().slice(0, 8);
  const projectId = 'proj_test_persist_' + generateUUID().slice(0, 8);
  const appId = 'app_test_persist_' + generateUUID().slice(0, 8);

  const testEmail = `persist_tester_${generateUUID().slice(0, 8)}@veyra.test`;
  const testUsername = `persist_user_${generateUUID().slice(0, 8)}`;
  const timestamp = new Date().toISOString();

  try {
    // 2. Insert test records
    console.log('\n👉 [1/4] Writing test records to PostgreSQL database...');
    
    // User
    await db.run(`
      INSERT INTO users (id, email, password_hash, full_name, username, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [userId, testEmail, 'mock_hash', 'Persistence Tester', testUsername, timestamp, timestamp]);
    console.log('   ✅ Test user inserted:', testUsername);

    // Project
    await db.run(`
      INSERT INTO projects (
        id, owner_id, title, description, category, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [projectId, userId, 'PostgreSQL Persistence Project', 'This project verifies true persistent database storage.', 'Tech', 'In Progress', timestamp, timestamp]);
    console.log('   ✅ Test project inserted:', projectId);

    // Application
    await db.run(`
      INSERT INTO project_applications (
        id, project_id, applicant_id, message, role_applied, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [appId, projectId, userId, 'Please accept my test application.', 'Database QA Engineer', 'Pending', timestamp, timestamp]);
    console.log('   ✅ Test application inserted:', appId);

    console.log('   🎉 WRITE STEP SUCCESSFUL.');

    // 3. Reset database connection pool to force a completely fresh pool
    console.log('\n👉 [2/4] Resetting and re-establishing connection pool...');
    
    await closePool();
    const freshDb = await getDatabase();
    console.log('   ✅ Fresh database connection pool successfully re-opened.');

    // 4. Verify record existence
    console.log('\n👉 [3/4] Fetching persisted data via fresh pool...');

    const userRows = await freshDb.exec('SELECT * FROM users WHERE id = ?', [userId]);
    const projectRows = await freshDb.exec('SELECT * FROM projects WHERE id = ?', [projectId]);
    const appRows = await freshDb.exec('SELECT * FROM project_applications WHERE id = ?', [appId]);

    if (!userRows || userRows.length === 0 || userRows[0].values.length === 0) {
      throw new Error('Test User record lost across restarts.');
    }
    if (!projectRows || projectRows.length === 0 || projectRows[0].values.length === 0) {
      throw new Error('Test Project record lost across restarts.');
    }
    if (!appRows || appRows.length === 0 || appRows[0].values.length === 0) {
      throw new Error('Test Application record lost across restarts.');
    }

    console.log('   ✅ User record retrieved perfectly! Username:', userRows[0].values[0][4]);
    console.log('   ✅ Project record retrieved perfectly! Title:', projectRows[0].values[0][2]);
    console.log('   ✅ Application record retrieved perfectly! Role:', appRows[0].values[0][4]);

    // 5. Test metrics querying (representing Founder Console logic)
    console.log('\n👉 [4/4] Verifying Founder Console dynamic aggregation...');
    const userCountRes = await freshDb.exec('SELECT COUNT(*) FROM users');
    const projectCountRes = await freshDb.exec('SELECT COUNT(*) FROM projects');
    const appCountRes = await freshDb.exec('SELECT COUNT(*) FROM project_applications');

    const totalUsers = userCountRes[0].values[0][0];
    const totalProjects = projectCountRes[0].values[0][0];
    const totalApplications = appCountRes[0].values[0][0];

    console.log(`   📈 Live Founder Dashboard Metrics: Users: ${totalUsers} | Projects: ${totalProjects} | Applications: ${totalApplications}`);

    // 6. Clean up test records
    console.log('\n👉 Cleaning up test verification records gracefully...');
    await freshDb.run('DELETE FROM project_applications WHERE id = ?', [appId]);
    await freshDb.run('DELETE FROM projects WHERE id = ?', [projectId]);
    await freshDb.run('DELETE FROM users WHERE id = ?', [userId]);
    console.log('   ✅ Test database state cleaned up successfully.');

    console.log('\n==================================================');
    console.log('     🎉 POSTGRESQL PERSISTENCE TEST PASSED!      ');
    console.log('==================================================\n');

    // Clean up connections to exit process
    await closePool();
    process.exit(0);

  } catch (err: any) {
    console.error('\n❌ PERSISTENCE TEST ERROR:', err.message || err);
    process.exit(1);
  }
}

testPersistence();
