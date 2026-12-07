/* Every shipped example must survive normalizeQuestionnaire without losing
   sections or questions. This catches malformed JSON, duplicate ids and
   out-of-range scores before a user opens the file in the app. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const { normalizeQuestionnaire, MAX_SCORE_LIMIT } = require('../js/core.js');

const examplesDir = path.join(__dirname, '..', 'examples');
const files = fs.readdirSync(examplesDir).filter((file) => file.endsWith('.json')).sort();

test('every example questionnaire normalizes without losing content', () => {
  assert.ok(files.length >= 12, 'expected the FR/EN example set');

  for (const file of files) {
    const raw = JSON.parse(fs.readFileSync(path.join(examplesDir, file), 'utf8'));
    const normalized = normalizeQuestionnaire(raw);

    const rawSections = Array.isArray(raw.sections) ? raw.sections : [];
    const rawQuestions = rawSections.reduce((sum, section) =>
      sum + (Array.isArray(section.questions) ? section.questions.length : 0), 0);
    const questions = normalized.sections.reduce((sum, section) => sum + section.questions.length, 0);

    assert.equal(normalized.sections.length, rawSections.length, file + ': sections');
    assert.equal(questions, rawQuestions, file + ': questions');
    assert.ok(normalized.meta.title.trim(), file + ': title');
    assert.ok(normalized.meta.maxScorePerQuestion >= 1
      && normalized.meta.maxScorePerQuestion <= MAX_SCORE_LIMIT, file + ': max score');

    const ids = new Set();
    normalized.sections.forEach((section) => {
      assert.ok(!ids.has(section.id), file + ': duplicate section id ' + section.id);
      ids.add(section.id);
      section.questions.forEach((question) => {
        assert.ok(!ids.has(question.id), file + ': duplicate question id ' + question.id);
        ids.add(question.id);
      });
    });

    assert.equal(Object.keys(normalized.grading.labels).length,
      normalized.meta.maxScorePerQuestion + 1, file + ': labels');
    assert.ok(normalized.grading.globalLevels.some((level) => level.min === 0), file + ': 0% level');
  }
});

test('examples are available in English and French', () => {
  const bases = new Set(files.map((file) => file.replace(/\.(en|fr)\.json$/, '')));
  for (const base of bases) {
    assert.ok(files.includes(base + '.en.json'), base + ' is missing its English version');
    assert.ok(files.includes(base + '.fr.json'), base + ' is missing its French version');
  }
});

test('bundled quick-load examples match the JSON files', () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'examples-data.js'), 'utf8');
  const bundled = vm.runInNewContext(source + '\nJSON.stringify(EXAMPLE_QUESTIONNAIRES)');
  const expected = Object.fromEntries(files.map((file) => [file, JSON.parse(fs.readFileSync(path.join(examplesDir, file), 'utf8'))]));
  assert.deepEqual(JSON.parse(bundled), expected);
});
