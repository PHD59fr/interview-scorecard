const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

test('activation removes only obsolete application caches', async () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
  const current = 'interview-scorecard-' + source.match(/CACHE_PREFIX \+ '([^']+)'/)[1];
  const handlers = {};
  const deleted = [];
  const context = {
    self: {
      addEventListener: (name, handler) => { handlers[name] = handler; },
      clients: { claim: async () => {} }
    },
    caches: {
      keys: async () => ['other-app', 'interview-scorecard-old', current],
      delete: async (key) => { deleted.push(key); }
    }
  };
  vm.runInNewContext(source, context);
  let activation;
  handlers.activate({ waitUntil: (promise) => { activation = promise; } });
  await activation;
  assert.deepEqual(deleted, ['interview-scorecard-old']);
});
