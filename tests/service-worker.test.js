const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

test('activation removes only obsolete application caches', async () => {
  const handlers = {};
  const deleted = [];
  const context = {
    self: {
      addEventListener: (name, handler) => { handlers[name] = handler; },
      clients: { claim: async () => {} }
    },
    caches: {
      keys: async () => ['other-app', 'interview-scorecard-old', 'interview-scorecard-2026-12-08-11'],
      delete: async (key) => { deleted.push(key); }
    }
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8'), context);
  let activation;
  handlers.activate({ waitUntil: (promise) => { activation = promise; } });
  await activation;
  assert.deepEqual(deleted, ['interview-scorecard-old']);
});
