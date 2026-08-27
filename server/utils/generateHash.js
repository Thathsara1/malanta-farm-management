/**
 * Utility script to generate a bcrypt password hash.
 * Usage:  node server/utils/generateHash.js YourPassword123
 * Copy the printed hash into the `password` column for a user in MySQL,
 * or use the /api/auth/register endpoint instead (recommended).
 */
const bcrypt = require('bcryptjs');

const password = process.argv[2];

if (!password) {
  console.log('Usage: node generateHash.js <password>');
  process.exit(1);
}

bcrypt.hash(password, 10).then((hash) => {
  console.log('\nBcrypt hash for password "' + password + '":\n');
  console.log(hash);
  console.log('\nUse this in an UPDATE/INSERT statement for the users table.\n');
});
