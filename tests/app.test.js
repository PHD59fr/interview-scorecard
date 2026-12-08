/* Pure logic tests. No DOM and no dependency: run with `npm test`.
   js/core.js exports its helpers only when loaded by Node, so the browser
   build is unchanged. */
process.env.TZ = 'America/Los_Angeles';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  DEFAULT_LEVELS,
  escapeHtml,
  toStringArray,
  clampMaxScore,
  localIsoDate,
  formatInterviewDate,
  parseInterviewDate,
  matchLevelIndex,
  getLevel,
  levelBand,
  defaultLabelFor,
  normalizeLabels,
  isGeneratedScoreLabel,
  labelsForScaleChange,
  normalizeLevels,
  sanitizeId,
  uniqueId,
  emptyState,
  normalizeQuestionnaire,
  emptyInterviewState,
  groupResponsesBySection,
  toCsvCell,
  toCsv,
  scoreBand,
  isWeakScore,
  statusClass,
  recapRow,
  gradeDistribution
} = require('../js/core.js');

test('clampMaxScore accepts 1-10 and falls back to the default', () => {
  assert.equal(clampMaxScore('4'), 4);
  assert.equal(clampMaxScore(4.4), 4);
  assert.equal(clampMaxScore(99), 10);
  assert.equal(clampMaxScore(0), 2);
  assert.equal(clampMaxScore(-3), 2);
  assert.equal(clampMaxScore('not a number'), 2);
});

test('localIsoDate uses local time, not UTC', () => {
  const lateEvening = new Date(2026, 0, 1, 23, 30);
  assert.equal(localIsoDate(lateEvening), '2026-01-01');
  /* Same instant is already January 2nd in UTC. */
  assert.equal(lateEvening.toISOString().slice(0, 10), '2026-01-02');
  assert.equal(localIsoDate(new Date('invalid')), '');
});

test('date formats preserve the calendar day and an empty value', () => {
  assert.equal(formatInterviewDate('2026-03-08', 'DD-MM-YYYY'), '08-03-2026');
  assert.equal(formatInterviewDate('2026-03-08', 'YYYY-MM-DD'), '2026-03-08');
  assert.equal(formatInterviewDate('', 'DD-MM-YYYY'), '');
});

test('typed interview dates round-trip and reject impossible calendar days', () => {
  assert.equal(parseInterviewDate('29-02-2028', 'DD-MM-YYYY'), '2028-02-29');
  assert.equal(parseInterviewDate('2028-02-29', 'YYYY-MM-DD'), '2028-02-29');
  assert.equal(parseInterviewDate('2028-02-29', 'DD-MM-YYYY'), '2028-02-29');
  assert.equal(parseInterviewDate('29-02-2026', 'DD-MM-YYYY'), null);
  assert.equal(parseInterviewDate('2026-04-31', 'YYYY-MM-DD'), null);
  assert.equal(parseInterviewDate('0000-01-01', 'YYYY-MM-DD'), null);
  assert.equal(parseInterviewDate('', 'YYYY-MM-DD'), '');
});

test('level matching uses thresholds, not file order', () => {
  const levels = [
    { min: 0, label: 'Bad' },
    { min: 70, label: 'Good' },
    { min: 50, label: 'Mid' }
  ];

  assert.equal(matchLevelIndex(levels, 69), 2);
  assert.equal(matchLevelIndex(levels, 70), 1);
  assert.equal(matchLevelIndex(levels, 10), 0);
  assert.equal(getLevel(levels, 71), 'Good');
  assert.equal(levelBand(levels, 90), 'good');
  assert.equal(levelBand(levels, 60), 'mid');
  assert.equal(levelBand(levels, 20), 'bad');
  assert.equal(levelBand([], 60), 'mid');
  assert.equal(getLevel([], 60), 'Unknown');
});

test('normalizeLevels clamps, deduplicates and guarantees a 0% level', () => {
  assert.deepEqual(
    normalizeLevels([
      { min: 120, label: 'Top' },
      { min: -5, label: 'Low' },
      { min: 50, label: 'Mid' },
      { min: 50, label: 'Duplicate' }
    ]),
    [
      { min: 100, label: 'Top' },
      { min: 50, label: 'Mid' },
      { min: 0, label: 'Low' }
    ]
  );

  assert.deepEqual(
    normalizeLevels([{ min: 50, label: 'Pass' }]),
    [{ min: 50, label: 'Pass' }, { min: 0, label: 'Insufficient' }]
  );

  assert.deepEqual(normalizeLevels([]), DEFAULT_LEVELS);
});

test('labels keep custom text and refresh generated score suffixes', () => {
  const labels = normalizeLabels({ 0: 'Zero', 1: '', 2: 'Two' }, 2);
  assert.equal(labels['0'], 'Zero');
  assert.equal(labels['1'], 'Partial (1/2)');
  assert.equal(labels['2'], 'Two');

  assert.equal(defaultLabelFor(2, 2), 'Correct (2/2)');
  assert.equal(defaultLabelFor(0, 2), 'Incorrect (0/2)');
  assert.equal(defaultLabelFor(1, 2), 'Partial (1/2)');

  assert.equal(isGeneratedScoreLabel('Correct (2/2)', 2), true);
  assert.equal(isGeneratedScoreLabel('Correct', 2), false);

  assert.deepEqual(
    labelsForScaleChange({ 0: 'Incorrect (0/2)', 1: 'Custom', 2: 'Correct (2/2)' }, 4),
    {
      0: 'Incorrect (0/4)',
      1: 'Custom',
      2: 'Partial (2/4)',
      3: 'Good (3/4)',
      4: 'Correct (4/4)'
    }
  );
});

test('normalizeQuestionnaire repairs a malformed questionnaire', () => {
  const normalized = normalizeQuestionnaire({
    meta: { title: '  Test  ', maxScorePerQuestion: 99 },
    grading: {
      labels: { 0: '', 1: 'One' },
      globalLevels: [
        { min: 50, label: 'Pass' },
        { min: 50, label: 'Duplicate' },
        { min: 0, label: 'Fail' }
      ]
    },
    sections: [
      {
        id: 's',
        title: '',
        questions: [
          { id: 'q', label: 'Q', expectedAnswer: ['a', null, 2] },
          { id: 'q', text: 'duplicate id' },
          null
        ]
      },
      null
    ]
  });

  assert.equal(normalized.meta.title, 'Test');
  assert.equal(normalized.meta.maxScorePerQuestion, 10);
  assert.equal(Object.keys(normalized.grading.labels).length, 11);
  assert.equal(normalized.grading.labels['0'], 'Incorrect (0/10)');
  assert.equal(normalized.grading.labels['1'], 'One');
  assert.deepEqual(normalized.grading.globalLevels, [
    { min: 50, label: 'Pass' },
    { min: 0, label: 'Fail' }
  ]);
  assert.equal(normalized.sections.length, 1);
  assert.equal(normalized.sections[0].title, 'Section 1');
  assert.notEqual(normalized.sections[0].questions[0].id, normalized.sections[0].questions[1].id);
  assert.deepEqual(normalized.sections[0].questions[0].expectedAnswer, ['a', '2']);
});

test('normalizeQuestionnaire falls back to a usable empty questionnaire', () => {
  const normalized = normalizeQuestionnaire(null);

  assert.equal(normalized.meta.title, 'Untitled questionnaire');
  assert.equal(normalized.meta.maxScorePerQuestion, 2);
  assert.deepEqual(normalized.sections, []);
  assert.equal(normalized.grading.labels['0'], 'Incorrect (0/2)');
  assert.equal(normalized.grading.labels['2'], 'Correct (2/2)');
  assert.deepEqual(normalized.grading.globalLevels, DEFAULT_LEVELS);
});

test('emptyState is a valid empty questionnaire', () => {
  const state = emptyState();
  assert.equal(state.meta.title, 'New questionnaire');
  assert.equal(state.meta.maxScorePerQuestion, 2);
  assert.deepEqual(state.sections, []);
  assert.equal(Object.keys(state.grading.labels).length, 3);
});

test('toStringArray drops nullish values and stringifies the rest', () => {
  assert.deepEqual(toStringArray(['a', null, undefined, 2, false]), ['a', '2', 'false']);
  assert.deepEqual(toStringArray('not an array'), []);
});

test('escapeHtml neutralises markup in every field', () => {
  assert.equal(escapeHtml('<a href="x">&\'</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
  assert.equal(escapeHtml(null), '');
});

test('sanitizeId removes unsafe characters and uniqueId suffixes collisions', () => {
  assert.equal(sanitizeId('  bad id with spaces  '), 'bad-id-with-spaces');
  assert.equal(sanitizeId('a/b:c?'), 'a-b-c');
  assert.equal(sanitizeId('---'), '');
  assert.equal(sanitizeId(null), '');

  const used = new Set();
  const first = uniqueId(used, 'q 1', 'q');
  assert.equal(first, 'q-1');
  assert.ok(used.has(first));

  const second = uniqueId(used, 'q-1', 'q');
  assert.match(second, /^q-\d+$/);
  assert.notEqual(second, first);
  assert.ok(used.has(second));

  const fallbackSet = new Set();
  assert.equal(uniqueId(fallbackSet, '', 'fallback'), 'fallback');
  assert.match(uniqueId(fallbackSet, '', 'fallback'), /^fallback-\d+$/);
});

test('score bands follow thirds of the scale', () => {
  assert.equal(scoreBand(0, 2), 'bad');
  assert.equal(scoreBand(1, 2), 'mid');
  assert.equal(scoreBand(2, 2), 'good');

  assert.equal(scoreBand(0, 5), 'bad');
  assert.equal(scoreBand(1, 5), 'bad');
  assert.equal(scoreBand(2, 5), 'mid');
  assert.equal(scoreBand(3, 5), 'mid');
  assert.equal(scoreBand(4, 5), 'good');
  assert.equal(scoreBand(5, 5), 'good');

  assert.equal(scoreBand(1, 0), 'mid');
});

test('weak points use half the scale, not the colour band', () => {
  assert.equal(isWeakScore(0, 2), true);
  assert.equal(isWeakScore(1, 2), true);
  assert.equal(isWeakScore(2, 2), false);
  assert.equal(isWeakScore(2, 5), true);
  assert.equal(isWeakScore(3, 5), false);
});

test('recap status class is derived from the score', () => {
  assert.equal(statusClass(null, 2), 'status-none');
  assert.equal(statusClass(0, 2), 'status-bad');
  assert.equal(statusClass(1, 2), 'status-mid');
  assert.equal(statusClass(2, 2), 'status-good');
});

test('groupResponsesBySection groups by id, not by title', () => {
  const sections = [
    { id: 'a', title: 'Same title' },
    { id: 'b', title: 'Same title' }
  ];
  const responses = [
    { sectionId: 'a', points: 2 },
    { sectionId: 'b', points: 1 },
    { sectionId: 'a', points: 0 }
  ];
  const levels = [
    { min: 0, label: 'Bad' },
    { min: 50, label: 'Mid' },
    { min: 70, label: 'Good' }
  ];

  assert.deepEqual(groupResponsesBySection(sections, responses, 2, levels), [
    { domain: 'Same title', score: 2, max: 4, percent: 50, level: 'Mid' },
    { domain: 'Same title', score: 1, max: 2, percent: 50, level: 'Mid' }
  ]);
});

test('gradeDistribution keeps unrated questions as their own slice', () => {
  const responses = [{ points: 2 }, { points: 2 }, { points: 1 }, { points: null }];
  assert.deepEqual(gradeDistribution(responses, 2, { 0: 'Wrong', 1: 'Partial', 2: 'Correct' }), [
    { name: 'Correct', count: 2, band: 'good' },
    { name: 'Partial', count: 1, band: 'mid' },
    { name: 'Not rated', count: 1, band: 'none' }
  ]);
});

test('toCsvCell quotes cells and neutralises spreadsheet formulas', () => {
  assert.equal(toCsvCell(null), '""');
  assert.equal(toCsvCell(''), '""');
  assert.equal(toCsvCell('hello'), '"hello"');
  assert.equal(toCsvCell('a"b'), '"a""b"');
  assert.equal(toCsvCell('=1+1'), '"\'=1+1"');
  assert.equal(toCsvCell('@SUM(A1)'), '"\'@SUM(A1)"');
  assert.equal(toCsvCell('\tcmd'), `"'\tcmd"`);
  /* Actual numbers, including signed ones, must stay numeric cells. */
  assert.equal(toCsvCell('-1'), '"-1"');
  assert.equal(toCsvCell('+1'), '"+1"');
});

test('toCsv emits CRLF rows and the recap without a sep= line', () => {
  const result = {
    meta: {
      title: 'Title',
      subtitle: 'Subtitle',
      candidate: 'Candidate',
      interviewer: 'Interviewer',
      interviewDate: '2026-01-02',
      exportedAt: '2026-01-02T00:00:00.000Z',
      maxScorePerQuestion: 2
    },
    summary: { totalScore: 2, totalMax: 4, ratio: 50, level: 'Average' },
    byDomain: [{ domain: 'Domain', score: 2, max: 4, percent: 50, level: 'Average' }],
    responses: [{
      questionLabel: 'Question',
      questionText: 'Text',
      domain: 'Domain',
      status: 'Correct',
      points: 2,
      notes: '=1+1'
    }]
  };

  const csv = toCsv(result, ',');
  assert.ok(csv.startsWith('"Title","Title"\r\n'));
  assert.ok(csv.includes('"Title","Title"'));
  assert.ok(csv.includes('"Overall rate","50%"'));
  assert.ok(csv.includes('"Question","Text","Domain","Correct","2","\'=1+1"'));
  assert.ok(csv.includes('\r\n'));
  assert.ok(!csv.includes('\n\n'));

  assert.ok(toCsv(result, ';').startsWith('"Title";"Title"\r\n'));
  assert.ok(csv.includes('"Interview date","2026-01-02"'));
  const dayFirst = toCsv(result, ',', 'DD-MM-YYYY');
  assert.ok(dayFirst.includes('"Interview date","02-01-2026"'));
  assert.ok(dayFirst.includes('"Exported at","2026-01-02T00:00:00.000Z"'));
});

test('recapRow escapes questionnaire data and notes', () => {
  const row = recapRow({
    label: '<b>Question</b>',
    domain: 'D&D',
    status: 'Correct',
    statusClass: 'status-good',
    points: 2,
    notes: '<script>alert(1)</script>'
  });

  assert.ok(row.includes('&lt;b&gt;Question&lt;/b&gt;'));
  assert.ok(row.includes('D&amp;D'));
  assert.ok(row.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(row.includes('class="status status-good"'));
  assert.ok(!row.includes('<script>'));

  assert.ok(recapRow({
    label: 'Q',
    domain: 'D',
    status: 'Not rated',
    statusClass: 'status-none',
    points: '-',
    notes: ''
  }).includes('<span class="muted">No notes</span>'));
});

test('emptyInterviewState starts with a local date and stable defaults', () => {
  const state = emptyInterviewState();
  assert.deepEqual(Object.keys(state.answers), []);
  assert.equal(Object.getPrototypeOf(state.answers), null);
  assert.equal(state.candidate, '');
  assert.equal(state.interviewer, '');
  assert.equal(state.csvDelimiter, ';');
  assert.match(state.date, /^\d{4}-\d{2}-\d{2}$/);
});

test('N/A questions leave the domain denominator', () => {
  const sections = [{ id: 'a', title: 'Domain' }];
  const responses = [
    { sectionId: 'a', points: 2, na: false },
    { sectionId: 'a', points: null, na: true },
    { sectionId: 'a', points: null, na: false }
  ];
  const levels = [{ min: 0, label: 'Bad' }, { min: 50, label: 'Mid' }];

  assert.deepEqual(groupResponsesBySection(sections, responses, 2, levels), [
    { domain: 'Domain', score: 2, max: 4, percent: 50, level: 'Mid' }
  ]);
});

test('N/A answers get their own distribution slice and status class', () => {
  const responses = [{ points: 2 }, { points: null, na: true }, { points: null }];
  assert.deepEqual(gradeDistribution(responses, 2, { 0: 'Wrong', 1: 'Partial', 2: 'Correct' }), [
    { name: 'Correct', count: 1, band: 'good' },
    { name: 'Not rated', count: 1, band: 'none' },
    { name: 'N/A', count: 1, band: 'none' }
  ]);

  assert.deepEqual(
    gradeDistribution(responses, 2, { 2: 'Correct' }, { unratedLabel: 'Unrated', naLabel: 'Skipped' }).map((slice) => slice.name),
    ['Correct', 'Unrated', 'Skipped']
  );

  assert.equal(statusClass(null, 2, true), 'status-na');
  assert.equal(statusClass(null, 2), 'status-none');
});

test('recapRow accepts a translated empty-notes label', () => {
  const row = recapRow({
    label: 'Q',
    domain: 'D',
    status: 'N/A',
    statusClass: 'status-na',
    points: 'N/A',
    notes: '',
    emptyNotes: 'Aucune note'
  });
  assert.ok(row.includes('Aucune note'));
  assert.ok(row.includes('status-na'));
});
