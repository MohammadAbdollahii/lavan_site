import { randomBytes, scryptSync } from 'node:crypto';
import readline from 'node:readline';
if (!process.stdin.isTTY || !process.stdout.isTTY) { console.error('Run this command interactively in a terminal.'); process.exit(1); }
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
rl.stdoutMuted = true;
rl._writeToOutput = function (value) { if (!this.stdoutMuted) this.output.write(value); };
process.stdout.write('Enter a new admin password (at least 16 characters; input hidden): ');
rl.question('', (password) => {
  rl.close(); process.stdout.write('\n');
  if (password.length < 16 || password.length > 1024) { console.error('Password must be 16–1024 characters.'); process.exitCode = 1; return; }
  const salt = randomBytes(16);
  console.log(`ADMIN_PASSWORD_HASH=scrypt:${salt.toString('hex')}:${scryptSync(password, salt, 64).toString('hex')}`);
  console.log('Copy the line into .env.local. Keep it secret; never commit or share it.');
});
