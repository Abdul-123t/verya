import { getDatabase } from './src/server/db.js';

async function main() {
  const db = await getDatabase();
  const emails = await db.exec('SELECT LOWER(email) as e, COUNT(*) as c FROM users GROUP BY LOWER(email) HAVING c > 1');
  const usernames = await db.exec('SELECT LOWER(username) as u, COUNT(*) as c FROM users GROUP BY LOWER(username) HAVING c > 1');
  console.log("Duplicate emails:", emails[0]?.values || []);
  console.log("Duplicate usernames:", usernames[0]?.values || []);
}
main();
