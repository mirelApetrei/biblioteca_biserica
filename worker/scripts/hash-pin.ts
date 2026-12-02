// CLI: node scripts/hash-pin.ts "Name" 123456 [admin|staff]
// Prints one JSON entry for the STAFF secret. Needs Node 22.18+ (runs TypeScript directly).
import { hashPin, PBKDF2_ITERATIONS, randomSalt } from '../src/lib/pbkdf2.ts';

declare const process: { argv: string[]; exit(code: number): never };

const [name, pin, role = 'staff'] = process.argv.slice(2);
if (!name || !pin || !/^\d{6,12}$/.test(pin) || !['admin', 'staff'].includes(role)) {
  console.error('Usage: npm run hash-pin -w worker -- "Name" 123456 [admin|staff]');
  console.error('The PIN must be 6-12 digits.');
  process.exit(1);
}

const salt = randomSalt();
const pinHash = await hashPin(pin, salt);
console.log(JSON.stringify({ name, role, salt, pinHash, iterations: PBKDF2_ITERATIONS }));
