import sqlite3 from 'sqlite3';
const db = new sqlite3.Database('./data/veyra.db');
db.all('SELECT LOWER(email) as e, COUNT(*) as c FROM users GROUP BY LOWER(email) HAVING c > 1', (err, rows) => {
  console.log("Duplicate emails:", rows);
});
db.all('SELECT LOWER(username) as u, COUNT(*) as c FROM users GROUP BY LOWER(username) HAVING c > 1', (err, rows) => {
  console.log("Duplicate usernames:", rows);
});
