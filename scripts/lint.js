/* Zero-dependency syntax check: `node --check` parses each file without
   running it. Used by `npm run lint` and by CI. */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const files = [
  ...fs.readdirSync(path.join(root, 'js')).filter((file) => file.endsWith('.js')).sort().map((file) => path.join('js', file)),
  'sw.js',
  'playwright.config.js',
  ...fs.readdirSync(path.join(root, 'tests')).filter((file) => file.endsWith('.js')).sort().map((file) => path.join('tests', file))
];

files.forEach((file) => {
  execFileSync(process.execPath, ['--check', path.join(root, file)], { stdio: 'inherit' });
});

console.log('Syntax OK for ' + files.length + ' files.');
