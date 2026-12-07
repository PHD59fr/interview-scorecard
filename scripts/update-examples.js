/* Refresh the bundled examples after changing an examples/*.json file. */
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const dir = path.join(root, 'examples');
const examples = Object.fromEntries(fs.readdirSync(dir).filter((name) => name.endsWith('.json')).sort()
  .map((name) => [name, JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'))]));
fs.writeFileSync(path.join(root, 'js', 'examples-data.js'),
  '/* Generated from examples/*.json; see scripts/update-examples.js. */\nconst EXAMPLE_QUESTIONNAIRES = ' + JSON.stringify(examples, null, 2) + ';\n');
