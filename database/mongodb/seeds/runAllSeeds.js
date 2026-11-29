/**
 * Run all seed scripts in order.
 * Usage: node runAllSeeds.js
 *    OR: MONGO_URI=mongodb://... node runAllSeeds.js
 */
const { execFileSync } = require('child_process');
const path = require('path');

const scripts = [
  'mockPatients.js',
  'mockAccommodations.js',
  'mockItineraries.js',
];

const env = { ...process.env };

console.log('=== Agentic Healthcare — Database Seeder ===\n');
console.log(`MongoDB: ${env.MONGO_URI || 'mongodb://localhost:27017/healthcare'}\n`);

for (const script of scripts) {
  const filePath = path.join(__dirname, script);
  console.log(`▶ Running ${script}...`);
  try {
    execFileSync(process.execPath, [filePath], { env, stdio: 'inherit' });
    console.log();
  } catch (err) {
    console.error(`✗ Failed: ${script}`);
    process.exit(1);
  }
}

console.log('\n✅ All seeds completed successfully!');
console.log('\nDemo credentials:');
console.log('  Patient: demo@healthcare.in / Demo@1234');
console.log('  Doctor:  doctor@healthcare.in / Demo@1234');
