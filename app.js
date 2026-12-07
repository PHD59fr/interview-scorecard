const STORAGE_KEYS = {
  config: 'app.interview.config',
  filename: 'app.interview.filename',
  answers: 'app.interview.answers',
  preferences: 'app.interview.preferences'
};

const MAX_SCORE_LIMIT = 10;
const DEFAULT_MAX_SCORE = 2;
const DEFAULT_PREFERENCES = { theme: 'dark', dateFormat: 'DD-MM-YYYY' };
let preferences = DEFAULT_PREFERENCES;

/* Pinned version, loaded on demand from jsDelivr. The scorecard works
   identically without it: if the CDN is unreachable the chart card simply
   never appears. Chart.js is MIT licensed (https://www.chartjs.org). */
const CHART_CDN_URL = 'https://cdn.jsdelivr.net/npm/chart.js@4.5.1/dist/chart.umd.min.js';
let chartLibraryPromise = null;
let domainChartInstance = null;
let ringChartInstance = null;

const DEFAULT_LEVELS = [
  { min: 70, label: 'Good' },
  { min: 50, label: 'Average / needs improvement' },
  { min: 0, label: 'Insufficient' }
];

let editorState = null;
let currentQuestionnaireFileName = '';
let interviewState = null;
/* Starts clean: on a first visit we keep the "Waiting" card instead of
   replacing it with an empty scorecard. Loading or editing sets it to true. */
let interviewDirty = false;
let saveTimer = null;
let idCounter = 0;

/* ------------------------------------------------------------------ */
/* Chart library (optional, lazy loaded)                               */
/* ------------------------------------------------------------------ */

/* Resolves with the library, or with null when it cannot be fetched: an
   offline interview must not break the scorecard. A failed attempt is
   forgotten so a later render can try again. */
function ensureChartLibrary() {
  if (typeof window.Chart === 'function') return Promise.resolve(window.Chart);
  if (chartLibraryPromise) return chartLibraryPromise;

  chartLibraryPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = CHART_CDN_URL;
    script.async = true;
    script.onload = () => resolve(window.Chart);
    script.onerror = () => reject(new Error('Chart library could not be loaded'));
    document.head.appendChild(script);
  }).catch((error) => {
    console.warn(error.message + ' - the score overview chart is disabled.');
    /* Reset deferred to a microtask on purpose: when the failure is synchronous
       (blocked by a CSP, missing <head>) this handler runs before the promise
       above is assigned, so resetting inline would be clobbered and the chart
       could never be retried. */
    Promise.resolve().then(() => {
      if (typeof window.Chart !== 'function') chartLibraryPromise = null;
    });
    return null;
  });

  return chartLibraryPromise;
}

/* hex -> rgba(), so fills stay derived from the theme colours. */
function withAlpha(color, alpha) {
  const match = /^#([0-9a-f]{6})$/i.exec(toText(color).trim());
  if (!match) return color;

  const value = parseInt(match[1], 16);
  return 'rgba(' + ((value >> 16) & 255) + ', ' + ((value >> 8) & 255) + ', ' + (value & 255) + ', ' + alpha + ')';
}

function wrapRadarLabel(value, limit) {
  const text = toText(value).trim();
  if (text.length <= limit) return text;

  const lastSpace = text.lastIndexOf(' ', limit);
  const split = lastSpace > 0 ? lastSpace : limit;
  const secondLine = text.slice(split).trimStart();
  return [
    text.slice(0, split),
    secondLine.length <= limit ? secondLine : secondLine.slice(0, limit - 1).trimEnd() + '…'
  ];
}

/* Single source of truth for colours: read them back from the CSS variables
   so the charts cannot drift away from the theme. */
function themeColors() {
  const styles = window.getComputedStyle(document.documentElement);
  const read = (name, fallback) => (styles.getPropertyValue(name) || '').trim() || fallback;

  return {
    ok: read('--ok', '#22c55e'),
    warn: read('--warn', '#eab308'),
    bad: read('--bad', '#ef4444'),
    accent: read('--accent', '#38bdf8'),
    muted: read('--muted', '#94a3b8'),
    text: read('--text', '#e5e7eb'),
    panel: read('--panel', '#141e2d'),
    grid: read('--chart-grid', 'rgba(148, 163, 184, 0.18)'),
    neutral: read('--chart-neutral', '#64748b')
  };
}

function bandColors(colors) {
  return { good: colors.ok, mid: colors.warn, bad: colors.bad };
}

function destroyCharts() {
  if (domainChartInstance) {
    domainChartInstance.destroy();
    domainChartInstance = null;
  }
  if (ringChartInstance) {
    ringChartInstance.destroy();
    ringChartInstance = null;
  }
}

/* ------------------------------------------------------------------ */
/* Generic helpers                                                     */
/* ------------------------------------------------------------------ */

function escapeHtml(value = '') {
  return toText(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function toText(value) {
  if (typeof value === 'string') return value;
  if (value === null || value === undefined) return '';
  return String(value);
}

function toStringArray(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((item) => item !== null && item !== undefined).map((item) => toText(item));
}

function clampMaxScore(value) {
  const parsed = Math.round(Number(value));
  if (!Number.isFinite(parsed) || parsed < 1) return DEFAULT_MAX_SCORE;
  return Math.min(parsed, MAX_SCORE_LIMIT);
}

/* Default date in the interviewer's local timezone. toISOString() would return
   the UTC date, which is yesterday or tomorrow around midnight in many zones. */
function localIsoDate(date = new Date()) {
  const value = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(value.getTime())) return '';
  const pad = (number) => String(number).padStart(2, '0');
  return value.getFullYear() + '-' + pad(value.getMonth() + 1) + '-' + pad(value.getDate());
}

function formatInterviewDate(iso, format) {
  const date = toText(iso);
  return format === 'DD-MM-YYYY' ? date.replace(/^(\d{4,})-(\d{2})-(\d{2})$/, '$3-$2-$1') : date;
}

function parseInterviewDate(value, format) {
  const text = value.trim();
  if (!text) return '';

  const iso = format === 'DD-MM-YYYY' ? text.replace(/^(\d{2})-(\d{2})-(\d{4,})$/, '$3-$2-$1') : text;
  if (!/^\d{4,}-\d{2}-\d{2}$/.test(iso)) return null;

  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return year > 0 && date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
    ? iso
    : null;
}

/* Levels are matched by threshold, not by position, so a questionnaire that
   lists them in the wrong order still grades correctly. */
function matchLevelIndex(levels, percent) {
  if (!Array.isArray(levels) || !levels.length) return -1;

  let bestIndex = -1;
  let bestMin = -Infinity;

  levels.forEach((level, index) => {
    const min = Number(level.min);
    if (!Number.isFinite(min) || percent < min) return;
    if (min > bestMin) {
      bestMin = min;
      bestIndex = index;
    }
  });

  return bestIndex;
}

function getLevel(levels, percent) {
  const index = matchLevelIndex(levels, percent);
  return index === -1 ? 'Unknown' : levels[index].label;
}

/* Band follows the questionnaire's own thresholds rather than hardcoded ones:
   best level = good, lowest level = bad, anything between = mid. */
function levelBand(levels, percent) {
  if (!Array.isArray(levels) || !levels.length) return 'mid';

  const ordered = levels.slice().sort((a, b) => Number(b.min) - Number(a.min));
  const index = matchLevelIndex(ordered, percent);

  if (index === -1) return 'bad';
  if (index === 0) return 'good';
  if (index === ordered.length - 1) return 'bad';
  return 'mid';
}

/* ------------------------------------------------------------------ */
/* Questionnaire normalization                                         */
/* ------------------------------------------------------------------ */

function defaultLabelFor(score, maxScore) {
  let label;
  if (score >= maxScore) label = 'Correct';
  else if (score <= 0) label = 'Incorrect';
  else {
    const ratio = score / maxScore;
    if (ratio >= 0.9) label = 'Excellent';
    else if (ratio >= 0.8) label = 'Very good';
    else if (ratio >= 0.7) label = 'Good';
    else if (ratio >= 0.6) label = 'Satisfactory';
    else if (ratio >= 0.5) label = 'Partial';
    else if (ratio >= 0.4) label = 'Needs improvement';
    else if (ratio >= 0.3) label = 'Limited';
    else if (ratio >= 0.2) label = 'Very limited';
    else label = 'Minimal';
  }

  return label + ' (' + score + '/' + maxScore + ')';
}

function normalizeLabels(input, maxScore) {
  const source = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const labels = {};

  for (let score = 0; score <= maxScore; score += 1) {
    const key = String(score);
    const label = source[key];
    labels[key] = typeof label === 'string' && label.trim() ? label.trim() : defaultLabelFor(score, maxScore);
  }

  return labels;
}

/* Labels created by the editor always end with their exact score. Recognising
   that form lets a scale change refresh only generated labels, while labels
   deliberately written in the JSON remain the source of truth. */
function isGeneratedScoreLabel(label, score) {
  const names = 'Correct|Incorrect|Excellent|Very good|Good|Satisfactory|Partial|Needs improvement|Limited|Very limited|Minimal';
  return new RegExp('^(?:' + names + ') \\(' + score + '/\\d+\\)$').test(toText(label).trim());
}

function labelsForScaleChange(labels, nextMaxScore) {
  const source = labels && typeof labels === 'object' && !Array.isArray(labels) ? labels : {};
  const next = {};

  for (let score = 0; score <= nextMaxScore; score += 1) {
    const key = String(score);
    const label = source[key];
    next[key] = typeof label === 'string' && label.trim() && !isGeneratedScoreLabel(label, score)
      ? label.trim()
      : defaultLabelFor(score, nextMaxScore);
  }

  return next;
}

function normalizeLevels(input) {
  const source = Array.isArray(input) ? input : [];
  const seenMins = new Set();
  const levels = [];

  source.forEach((level) => {
    if (!level || typeof level !== 'object') return;
    const min = Math.round(Number(level.min));
    if (!Number.isFinite(min)) return;
    const clamped = Math.min(100, Math.max(0, min));
    if (seenMins.has(clamped)) return;
    seenMins.add(clamped);
    levels.push({ min: clamped, label: toText(level.label).trim() || 'Unlabelled' });
  });

  levels.sort((a, b) => b.min - a.min);

  if (!levels.length) {
    return DEFAULT_LEVELS.map((level) => ({ min: level.min, label: level.label }));
  }
  /* Guarantee full coverage so a below-all-thresholds score never reads "Unknown". */
  if (!levels.some((level) => level.min <= 0)) {
    levels.push({ min: 0, label: 'Insufficient' });
  }

  return levels;
}

function sanitizeId(value) {
  return toText(value).trim().replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
}

function uniqueId(used, rawValue, fallback) {
  let candidate = sanitizeId(rawValue) || fallback;
  while (used.has(candidate)) {
    idCounter += 1;
    candidate = fallback + '-' + idCounter;
  }
  used.add(candidate);
  return candidate;
}

function emptyState() {
  return {
    meta: {
      title: 'New questionnaire',
      subtitle: 'Describe the context of the test here',
      maxScorePerQuestion: DEFAULT_MAX_SCORE
    },
    grading: {
      labels: normalizeLabels({}, DEFAULT_MAX_SCORE),
      globalLevels: DEFAULT_LEVELS.map((level) => ({ min: level.min, label: level.label }))
    },
    sections: []
  };
}

/* Every questionnaire passes through here before it reaches the UI: it repairs
   missing / malformed grading data and guarantees globally unique ids, so
   nothing downstream has to guess. */
function normalizeQuestionnaire(input) {
  const data = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const rawMeta = data.meta && typeof data.meta === 'object' ? data.meta : {};
  const rawGrading = data.grading && typeof data.grading === 'object' ? data.grading : {};

  const maxScore = clampMaxScore(rawMeta.maxScorePerQuestion);

  const usedIds = new Set();
  const sections = (Array.isArray(data.sections) ? data.sections : [])
    .filter((section) => section && typeof section === 'object')
    .map((section, sIndex) => {
      const sectionId = uniqueId(usedIds, section.id, 'section-' + (sIndex + 1));
      const questions = (Array.isArray(section.questions) ? section.questions : [])
        .filter((question) => question && typeof question === 'object')
        .map((question, qIndex) => ({
          id: uniqueId(usedIds, question.id, 'q-' + sectionId + '-' + (qIndex + 1)),
          label: toText(question.label),
          text: toText(question.text),
          expectedAnswer: toStringArray(question.expectedAnswer)
        }));

      return {
        id: sectionId,
        title: toText(section.title).trim() || 'Section ' + (sIndex + 1),
        description: toText(section.description),
        questions
      };
    });

  return {
    meta: {
      title: toText(rawMeta.title).trim() || 'Untitled questionnaire',
      subtitle: toText(rawMeta.subtitle),
      maxScorePerQuestion: maxScore
    },
    grading: {
      labels: normalizeLabels(rawGrading.labels, maxScore),
      globalLevels: normalizeLevels(rawGrading.globalLevels)
    },
    sections
  };
}

/* ------------------------------------------------------------------ */
/* Storage                                                             */
/* ------------------------------------------------------------------ */

function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch (e) {
    console.warn('localStorage read failed for ' + key, e);
    return null;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (e) {
    console.warn('localStorage write failed for ' + key, e);
    return false;
  }
}

function setupPreferences() {
  const button = document.getElementById('openPreferencesBtn');
  const dialog = document.getElementById('preferencesDialog');
  const themeInput = document.getElementById('themePreference');
  const dateInput = document.getElementById('dateFormatPreference');
  const status = document.getElementById('preferencesStatus');

  try {
    const saved = JSON.parse(readStorage(STORAGE_KEYS.preferences));
    preferences = {
      theme: saved?.theme === 'light' ? 'light' : DEFAULT_PREFERENCES.theme,
      dateFormat: saved?.dateFormat === 'YYYY-MM-DD' ? 'YYYY-MM-DD' : DEFAULT_PREFERENCES.dateFormat
    };
  } catch {
    preferences = DEFAULT_PREFERENCES;
  }

  themeInput.value = preferences.theme;
  dateInput.value = preferences.dateFormat;
  applyPreferences();
  button.addEventListener('click', () => dialog.showModal());
  dialog.addEventListener('change', () => {
    const { theme: previousTheme, dateFormat: previousFormat } = preferences;
    preferences = { theme: themeInput.value, dateFormat: dateInput.value };
    applyPreferences();
    if (preferences.dateFormat !== previousFormat) refreshInterviewDateField();
    if (preferences.theme !== previousTheme) {
      document.getElementById('questionnaire')?.dispatchEvent(new Event('themechange'));
    }
    const saved = writeStorage(STORAGE_KEYS.preferences, JSON.stringify(preferences));
    status.textContent = saved ? '' : 'Browser storage is unavailable. These settings apply until you leave the page.';
  });
}

function applyPreferences() {
  document.documentElement.dataset.theme = preferences.theme;
  document.documentElement.dataset.dateFormat = preferences.dateFormat;
}

function refreshInterviewDateField() {
  const input = document.getElementById('interviewDateInput');
  if (!input) return;
  input.value = formatInterviewDate(interviewState.date, preferences.dateFormat);
  input.placeholder = preferences.dateFormat;
  setInterviewDateError(input, false);
}

function setInterviewDateError(input, invalid) {
  if (invalid) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
  document.getElementById('interviewDateError').textContent = invalid
    ? 'Enter a valid date in ' + preferences.dateFormat + ' format.'
    : '';
}

function persistState() {
  if (!editorState) return;
  writeStorage(STORAGE_KEYS.config, JSON.stringify(editorState));
  writeStorage(STORAGE_KEYS.filename, currentQuestionnaireFileName || '');
  /* The questionnaire changed, so the rendered scorecard is stale. */
  interviewDirty = true;
}

function loadPersistedState() {
  const stored = readStorage(STORAGE_KEYS.config);
  if (!stored) return null;

  try {
    const parsed = JSON.parse(stored);
    currentQuestionnaireFileName = readStorage(STORAGE_KEYS.filename) || '';
    return normalizeQuestionnaire(parsed);
  } catch (e) {
    console.warn('Could not restore questionnaire from localStorage', e);
    return null;
  }
}

function emptyInterviewState() {
  return {
    answers: {},
    candidate: '',
    interviewer: '',
    date: localIsoDate(),
    csvDelimiter: ';'
  };
}

function loadInterviewState() {
  const base = emptyInterviewState();
  const stored = readStorage(STORAGE_KEYS.answers);
  if (!stored) return base;

  try {
    const parsed = JSON.parse(stored);
    if (!parsed || typeof parsed !== 'object') return base;
    return {
      answers: parsed.answers && typeof parsed.answers === 'object' && !Array.isArray(parsed.answers)
        ? parsed.answers
        : {},
      candidate: toText(parsed.candidate),
      interviewer: toText(parsed.interviewer),
      /* A date explicitly cleared by the interviewer stays cleared. */
      date: typeof parsed.date === 'string' ? parsed.date : base.date,
      csvDelimiter: parsed.csvDelimiter === ',' ? ',' : ';'
    };
  } catch (e) {
    console.warn('Could not restore interview answers from localStorage', e);
    return base;
  }
}

function saveInterviewState() {
  if (!interviewState) return;
  writeStorage(STORAGE_KEYS.answers, JSON.stringify(interviewState));
}

function scheduleSaveInterviewState() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    saveInterviewState();
  }, 250);
}

/* Called before any rebuild so a pending debounce can't lose the last keystrokes. */
function flushInterviewState() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  saveInterviewState();
}

/* Rebuilding the scorecard clears recorded answers but must not wipe the
   candidate / interviewer / date fields the recruiter just typed. Loading a
   different questionnaire does start a fresh interview and clears them. */
function discardAnswers(options = {}) {
  const keepMeta = Boolean(options && options.keepMeta);
  const previous = interviewState || emptyInterviewState();
  const next = emptyInterviewState();

  if (keepMeta) {
    next.candidate = previous.candidate;
    next.interviewer = previous.interviewer;
    next.date = typeof previous.date === 'string' ? previous.date : next.date;
    next.csvDelimiter = previous.csvDelimiter === ',' ? ',' : ';';
  }

  interviewState = next;
  saveInterviewState();
}

function countAnswers() {
  if (!interviewState || !interviewState.answers) return 0;

  return Object.keys(interviewState.answers).filter((key) => {
    const entry = interviewState.answers[key];
    if (!entry || typeof entry !== 'object') return false;
    const scored = entry.score !== null && entry.score !== undefined;
    return scored || toText(entry.notes).trim() !== '';
  }).length;
}

function canReplaceAnswers(reason) {
  const answered = countAnswers();
  if (answered === 0) return true;

  return window.confirm(
    answered + ' answered question(s) are recorded.\n\n' +
    reason + '\n\nRecorded answers will be cleared. Continue?'
  );
}

/* Drops answers for questions that no longer exist, so a stale localStorage
   entry can never leak into a CSV export. */
function pruneAnswers(questionnaire) {
  const valid = new Set();
  questionnaire.sections.forEach((section) => {
    section.questions.forEach((question) => valid.add(question.id));
  });

  let removed = 0;
  Object.keys(interviewState.answers).forEach((key) => {
    if (!valid.has(key)) {
      delete interviewState.answers[key];
      removed += 1;
    }
  });

  if (removed) scheduleSaveInterviewState();
}

/* ------------------------------------------------------------------ */
/* Status helpers                                                      */
/* ------------------------------------------------------------------ */

function setLoadStatus(message, isError = false) {
  const el = document.getElementById('loadStatus');
  if (!el) return;
  el.textContent = message || '';
  el.style.color = isError ? 'var(--bad)' : '';
}

function setEditorStatus(message, isError = false) {
  const statusBox = document.getElementById('editorStatus');
  if (!statusBox) return;
  const nextMessage = message || '';
  /* The editor saves on every keystroke. Rewriting the same announcement
     would make an aria-live status region noisy for screen-reader users. */
  if (statusBox.textContent !== nextMessage) statusBox.textContent = nextMessage;
  statusBox.style.borderColor = isError ? 'var(--bad)' : 'var(--border)';
}

function makeUniqueId(prefix) {
  const used = new Set();
  if (editorState && Array.isArray(editorState.sections)) {
    editorState.sections.forEach((section) => {
      used.add(section.id);
      (section.questions || []).forEach((question) => used.add(question.id));
    });
  }

  let candidate;
  do {
    idCounter += 1;
    candidate = prefix + '-' + idCounter;
  } while (used.has(candidate));

  return candidate;
}

function uniqueEditorId(used, rawValue, fallback) {
  const base = sanitizeId(rawValue) || fallback;
  let candidate = base;
  let suffix = 2;

  while (used.has(candidate)) {
    candidate = base + '-' + suffix;
    suffix += 1;
  }

  used.add(candidate);
  return candidate;
}

/* The editor can receive ids typed by hand. They must follow the same rules as
   ids coming from a file: no whitespace, no duplicates, and a stable key for
   recorded answers. Called on blur and before exporting, never on each
   keystroke (which would fight the user while they type). */
function normalizeEditorIds() {
  if (!editorState || !Array.isArray(editorState.sections)) return false;

  const used = new Set();
  let changed = false;

  editorState.sections.forEach((section, sIndex) => {
    const nextSectionId = uniqueEditorId(used, section.id, 'section-' + (sIndex + 1));
    if (nextSectionId !== section.id) {
      section.id = nextSectionId;
      changed = true;
    }

    if (!Array.isArray(section.questions)) {
      section.questions = [];
      changed = true;
    }

    section.questions.forEach((question, qIndex) => {
      const nextId = uniqueEditorId(used, question.id, 'q-' + section.id + '-' + (qIndex + 1));
      if (nextId !== question.id) {
        question.id = nextId;
        changed = true;
      }
    });
  });

  return changed;
}

/* ------------------------------------------------------------------ */
/* View switching                                                      */
/* ------------------------------------------------------------------ */

function showView(view) {
  const interviewView = document.getElementById('interviewView');
  const editorView = document.getElementById('editorView');
  const openEditorBtn = document.getElementById('openEditorBtn');
  const backToInterviewBtn = document.getElementById('backToInterviewBtn');

  if (!interviewView || !editorView) return;

  if (view === 'editor') {
    interviewView.style.display = 'none';
    editorView.style.display = 'block';
    if (openEditorBtn) openEditorBtn.style.display = 'none';
    if (backToInterviewBtn) backToInterviewBtn.style.display = 'inline-flex';
    renderEditor();
    return;
  }

  interviewView.style.display = 'block';
  editorView.style.display = 'none';
  if (openEditorBtn) openEditorBtn.style.display = 'inline-flex';
  if (backToInterviewBtn) backToInterviewBtn.style.display = 'none';

  /* Rebuild only when the questionnaire actually changed: the DOM (and the
     unsaved notes still inside it) survives a simple view switch. */
  if (editorState && interviewDirty) {
    buildInterviewUI(editorState);
    interviewDirty = false;
  }
}

/* ------------------------------------------------------------------ */
/* Interview scorecard                                                 */
/* ------------------------------------------------------------------ */

function renderRatingInputs(maxScore, labels, groupName) {
  let html = '';
  for (let score = maxScore; score >= 0; score -= 1) {
    html += '<label><input type="radio" name="' + escapeHtml(groupName) + '" value="' + score + '"> '
      + escapeHtml(labels[String(score)]) + '</label>';
  }
  return html;
}

function applySavedAnswer(questionEl, maxScore) {
  const saved = interviewState.answers[questionEl.dataset.questionId];
  if (!saved || typeof saved !== 'object') return;

  const score = Number(saved.score);
  if (Number.isInteger(score) && score >= 0 && score <= maxScore) {
    const input = questionEl.querySelector('input[type="radio"][value="' + score + '"]');
    if (input) input.checked = true;
  }

  const notes = toText(saved.notes);
  if (notes) {
    const textarea = questionEl.querySelector('textarea');
    if (textarea) textarea.value = notes;
  }
}

function collectAnswers() {
  const answers = {};
  const questions = [...document.querySelectorAll('#app .question')];

  questions.forEach((questionEl) => {
    const checked = questionEl.querySelector('input[type="radio"]:checked');
    const score = checked ? Number(checked.value) : null;
    const notes = toText(questionEl.querySelector('textarea').value);
    if (score === null && !notes.trim()) return;
    answers[questionEl.dataset.questionId] = { score, notes };
  });

  interviewState.answers = answers;
  scheduleSaveInterviewState();
}

function syncInterviewMetaFromForm() {
  const candidateInput = document.getElementById('candidateInput');
  const interviewerInput = document.getElementById('interviewerInput');
  const dateInput = document.getElementById('interviewDateInput');

  if (candidateInput) interviewState.candidate = candidateInput.value.trim();
  if (interviewerInput) interviewState.interviewer = interviewerInput.value.trim();
  const date = dateInput ? parseInterviewDate(dateInput.value, preferences.dateFormat) : interviewState.date;
  if (date !== null) {
    interviewState.date = date;
    if (dateInput) {
      const picker = document.getElementById('interviewDatePicker');
      if (picker.value !== date) picker.value = date;
      setInterviewDateError(dateInput, false);
    }
  }

  scheduleSaveInterviewState();
  return date !== null;
}

/* ------------------------------------------------------------------ */
/* CSV export                                                          */
/* ------------------------------------------------------------------ */

/* Neutralises spreadsheet formula injection: a note such as "=1+1" or
   "@SUM(A1)" must stay text when HR opens the file. */
function toCsvCell(cell) {
  let value = cell === null || cell === undefined ? '' : String(cell);
  const isNumber = value !== '' && !Number.isNaN(Number(value));
  if (value !== '' && !isNumber && /^[=+\-@\t\r]/.test(value)) {
    value = "'" + value;
  }
  return '"' + value.replaceAll('"', '""') + '"';
}

/* Grouped by section id, never by title: two sections sharing a title would
   otherwise both claim the same answers. */
function groupResponsesBySection(sections, responses, maxScore, levels) {
  return sections.map((section) => {
    const items = responses.filter((response) => response.sectionId === section.id);
    const max = items.length * maxScore;
    const score = items.reduce((sum, item) => sum + (item.points ?? 0), 0);
    const percent = max ? Math.round((score / max) * 100) : 0;
    return {
      domain: section.title,
      score,
      max,
      percent,
      level: getLevel(levels, percent)
    };
  });
}

function toCsv(result, requestedDelimiter, dateFormat = 'YYYY-MM-DD') {
  const delimiter = requestedDelimiter === ',' ? ',' : ';';
  const rows = [];

  rows.push(['Title', result.meta.title]);
  rows.push(['Subtitle', result.meta.subtitle]);
  rows.push(['Candidate', result.meta.candidate]);
  rows.push(['Interviewer', result.meta.interviewer]);
  rows.push(['Interview date', formatInterviewDate(result.meta.interviewDate, dateFormat)]);
  rows.push(['Max score per question', result.meta.maxScorePerQuestion]);
  rows.push(['Exported at', result.meta.exportedAt]);
  rows.push([]);
  rows.push(['Total score', result.summary.totalScore, '/', result.summary.totalMax]);
  rows.push(['Overall rate', result.summary.ratio + '%']);
  rows.push(['Overall level', result.summary.level]);
  rows.push([]);
  rows.push(['Domain', 'Score', 'Max', 'Percentage', 'Level']);
  result.byDomain.forEach((domain) => {
    rows.push([domain.domain, domain.score, domain.max, domain.percent + '%', domain.level]);
  });
  rows.push([]);
  rows.push(['Question', 'Question text', 'Domain', 'Status', 'Points', 'Notes']);
  result.responses.forEach((response) => {
    rows.push([
      response.questionLabel,
      response.questionText,
      response.domain,
      response.status,
      response.points ?? '',
      response.notes
    ]);
  });

  const body = rows.map((row) => row.map(toCsvCell).join(delimiter)).join('\r\n');
  /* Excel honours this hint and stops guessing the separator. */
  return 'sep=' + delimiter + '\r\n' + body;
}

/* Colour band for the question card, on thirds of the scale so it stays
   meaningful for any maxScorePerQuestion:

     0          -> bad  (red)
     <= 1/3     -> bad
     >= 2/3     -> good (green)
     otherwise  -> mid  (yellow)

   Integer arithmetic, so no scale can hit a float comparison surprise. On the
   default 0-2 scale that reads 0 = red, 1 = yellow, 2 = green. */
function scoreBand(score, maxScore) {
  const max = Number(maxScore);
  if (!Number.isFinite(max) || max <= 0) return 'mid';
  if (score <= 0) return 'bad';
  if (score * 3 >= max * 2) return 'good';
  if (score * 3 <= max) return 'bad';
  return 'mid';
}

/* A different question from the colour band: this one is "worth raising in the
   debrief". Half marks stays a weak point even though it is only yellow, so
   the two rules are deliberately not the same threshold. */
function isWeakScore(score, maxScore) {
  return score <= maxScore / 2;
}

/* Class for the recap table's Status cell. The colour is derived from the score
   and never from the label text: grading.labels is questionnaire data, so it
   can be renamed or translated without the colours drifting. */
function statusClass(score, maxScore) {
  return score === null ? 'status-none' : 'status-' + scoreBand(score, maxScore);
}

/* One recap row, kept pure so both the escaping and the status colour are
   covered by the tests. Every field is escaped: all of them can come from a
   questionnaire file or from recruiter notes. */
function recapRow(row) {
  return `<tr>
        <td>${escapeHtml(row.label)}</td>
        <td>${escapeHtml(row.domain)}</td>
        <td class="status ${escapeHtml(row.statusClass)}">${escapeHtml(row.status)}</td>
        <td>${escapeHtml(row.points)}</td>
        <td>${row.notes ? escapeHtml(row.notes) : '<span class="muted">No notes</span>'}</td>
      </tr>`;
}

/* Composition of the recorded answers for the doughnut, best grade first.
   Unrated questions are kept as their own slice on purpose: a ring that
   silently dropped them would look complete when the interview is not. */
function gradeDistribution(responses, maxScore, labels) {
  const counts = new Map();
  let unrated = 0;

  responses.forEach((response) => {
    if (response.points === null) {
      unrated += 1;
      return;
    }
    counts.set(response.points, (counts.get(response.points) || 0) + 1);
  });

  const slices = [];
  for (let score = maxScore; score >= 0; score -= 1) {
    const count = counts.get(score) || 0;
    if (!count) continue;
    slices.push({
      name: labels[String(score)] || String(score),
      count: count,
      band: scoreBand(score, maxScore)
    });
  }

  if (unrated) slices.push({ name: 'Not rated', count: unrated, band: 'none' });
  return slices;
}

function buildInterviewUI(config) {
  const app = document.getElementById('app');
  if (!app || !interviewState) return;

  flushInterviewState();
  destroyCharts();

  const questionnaire = normalizeQuestionnaire(config);
  const maxScore = questionnaire.meta.maxScorePerQuestion;
  const labels = questionnaire.grading.labels;
  const totalQuestions = questionnaire.sections.reduce((sum, section) => sum + section.questions.length, 0);
  const totalMax = totalQuestions * maxScore;

  pruneAnswers(questionnaire);

  app.innerHTML = `
    <header class="questionnaire-heading">
      <h2 class="questionnaire-title">${escapeHtml(questionnaire.meta.title)}</h2>
      ${questionnaire.meta.subtitle ? `<p>${escapeHtml(questionnaire.meta.subtitle)}</p>` : ''}
      <div class="recap-meta">
        <div class="form-row">
          <label for="candidateInput">Candidate</label>
          <input type="text" id="candidateInput" value="${escapeHtml(interviewState.candidate)}" placeholder="Candidate name" />
        </div>
        <div class="form-row">
          <label for="interviewerInput">Interviewer</label>
          <input type="text" id="interviewerInput" value="${escapeHtml(interviewState.interviewer)}" placeholder="Interviewer name" />
        </div>
        <div class="form-row">
          <label for="interviewDateInput">Interview date</label>
          <div class="interview-date-control">
            <input type="text" id="interviewDateInput" autocomplete="off" spellcheck="false" aria-describedby="interviewDateError" />
            <label class="interview-date-calendar">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
                <rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 4v4m8-4v4M4 11h16"/>
              </svg>
              <input type="date" id="interviewDatePicker" aria-label="Choose interview date from calendar" value="${escapeHtml(interviewState.date)}" />
            </label>
          </div>
          <small class="interview-date-error" id="interviewDateError" role="status"></small>
        </div>
      </div>
    </header>
    <div class="layout">
      <aside class="summary">
        <div class="card">
          <h2>Interview progress</h2>
          <div class="kpis">
            <div class="kpi"><span>Score</span><strong id="totalScore" aria-live="polite">0 / ${totalMax}</strong></div>
            <div class="kpi"><span>Completed</span><strong id="answeredCount" aria-live="polite">0 / ${totalQuestions}</strong></div>
          </div>
          <progress id="interviewProgress" max="${totalQuestions || 1}" value="0" aria-label="Questions rated"></progress>
        </div>
        <div class="card">
          <h2>Levels by domain</h2>
          <ul id="domainLevels" class="domain-links">
            ${questionnaire.sections.map((section, index) => `<li><a href="#interview-section-${index}"><strong>${escapeHtml(section.title)}</strong><small></small></a></li>`).join('')}
          </ul>
        </div>
        <div class="card">
          <h2>Weak points</h2>
          <ul id="weaknesses" class="compact-list">
            <li>No weak points identified.</li>
          </ul>
        </div>
      </aside>
      <main class="main" id="questionnaire"></main>
    </div>
    <section class="card chart-card" id="chartCard">
      <h2>Score overview</h2>
      <div class="chart-grid chart-grid-no-radar" id="chartGrid">
        <div class="chart-verdict">
          <span class="chart-verdict-caption">Overall level</span>
          <strong class="chart-verdict-rate" id="ratio" aria-live="polite">0%</strong>
          <span class="chart-verdict-level" id="globalLevel" aria-live="polite">Pending</span>
        </div>
        <div class="chart-radar" hidden>
          <div class="chart-box">
            <canvas id="domainChart" role="img" aria-label="Score percentage by domain"></canvas>
          </div>
          <ol class="chart-domain-key" aria-label="Radar axis labels"></ol>
        </div>
        <div class="chart-box chart-box-ring" hidden>
          <canvas id="distributionChart" role="img" aria-label="Answer breakdown by grade"></canvas>
        </div>
      </div>
    </section>
    <section class="card recap-card">
      <div class="recap-heading">
        <h2 id="recapTitle">HR summary</h2>
        <div class="toolbar">
          <button id="exportPdfBtn" type="button">Print / PDF</button>
          <button id="exportResultBtn" type="button">Export CSV summary</button>
        </div>
      </div>
      <dialog id="csvSeparatorDialog" class="csv-separator-dialog" aria-labelledby="csvSeparatorTitle">
        <form method="dialog">
          <h3 id="csvSeparatorTitle">Choose CSV separator</h3>
          <p>Which separator should this export use?</p>
          <div class="csv-separator-actions">
            <button type="button" data-csv-delimiter=";">Semicolon (;)</button>
            <button type="button" data-csv-delimiter=",">Comma (,)</button>
          </div>
          <button class="dialog-cancel" value="cancel">Cancel</button>
        </form>
      </dialog>
      <div class="table-wrap" role="region" aria-labelledby="recapTitle" tabindex="0">
        <table class="recap-table">
          <thead>
            <tr>
              <th>Question</th>
              <th>Domain</th>
              <th>Status</th>
              <th>Points</th>
              <th>Answer / notes</th>
            </tr>
          </thead>
          <tbody id="recapTableBody"></tbody>
        </table>
      </div>
    </section>
  `;

  const questionnaireEl = document.getElementById('questionnaire');

  questionnaire.sections.forEach((section, sIndex) => {
    const sectionEl = document.createElement('section');
    sectionEl.className = 'card section-card';
    sectionEl.dataset.sectionId = section.id;
    sectionEl.id = 'interview-section-' + sIndex;
    sectionEl.tabIndex = -1;
    sectionEl.innerHTML = `
      <header class="section-header">
        <div>
          <h2>${escapeHtml(section.title)}</h2>
          ${section.description ? `<p class="muted">${escapeHtml(section.description)}</p>` : ''}
        </div>
        <div class="section-score" data-section-score>0 / ${section.questions.length * maxScore} (0%)</div>
      </header>
    `;

    section.questions.forEach((question, qIndex) => {
      const questionEl = document.createElement('div');
      questionEl.className = 'question';
      questionEl.dataset.questionId = question.id;
      questionEl.dataset.sectionId = section.id;
      questionEl.dataset.label = question.label;
      questionEl.dataset.text = question.text;
      questionEl.dataset.domain = section.title;
      questionEl.innerHTML = `
        <header class="question-prompt">
          <h3>${escapeHtml(question.label)}</h3>
          <p>${escapeHtml(question.text)}</p>
        </header>
        ${question.expectedAnswer.length ? `<details>
          <summary>Expected answer</summary>
          <ul>${question.expectedAnswer.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>
        </details>` : ''}
        <div class="question-assessment">
          <span class="assessment-label">Rating</span>
        <div class="rating" role="radiogroup" aria-label="Score for ${escapeHtml(question.label || 'this question')}">${renderRatingInputs(maxScore, labels, 'q-' + sIndex + '-' + qIndex)}</div>
          <label class="note-field"><span class="assessment-label">Interview notes</span>
            <textarea aria-label="Observed answer / recruiter notes for ${escapeHtml(question.label || 'this question')}" placeholder="Record the candidate’s answer or your observations"></textarea>
          </label>
        </div>
      `;

      applySavedAnswer(questionEl, maxScore);
      sectionEl.appendChild(questionEl);
    });

    questionnaireEl.appendChild(sectionEl);
  });

  function getQuestionScore(questionEl) {
    const checked = questionEl.querySelector('input[type="radio"]:checked');
    return checked ? Number(checked.value) : null;
  }

  function collectResult() {
    const questions = [...document.querySelectorAll('#app .question')];
    const responses = questions.map((questionEl) => {
      const score = getQuestionScore(questionEl);
      const notes = toText(questionEl.querySelector('textarea').value).trim();
      return {
        questionId: questionEl.dataset.questionId,
        sectionId: questionEl.dataset.sectionId,
        questionLabel: questionEl.dataset.label,
        questionText: questionEl.dataset.text,
        domain: questionEl.dataset.domain,
        status: score === null ? 'Not rated' : labels[String(score)],
        points: score,
        notes
      };
    });

    const totalScore = responses.reduce((sum, item) => sum + (item.points ?? 0), 0);
    const ratio = totalMax ? Math.round((totalScore / totalMax) * 100) : 0;

    const byDomain = groupResponsesBySection(
      questionnaire.sections,
      responses,
      maxScore,
      questionnaire.grading.globalLevels
    );

    return {
      meta: {
        title: questionnaire.meta.title,
        subtitle: questionnaire.meta.subtitle,
        candidate: interviewState.candidate,
        interviewer: interviewState.interviewer,
        interviewDate: interviewState.date,
        exportedAt: new Date().toISOString(),
        maxScorePerQuestion: maxScore
      },
      summary: {
        totalQuestions,
        totalScore,
        totalMax,
        ratio,
        level: getLevel(questionnaire.grading.globalLevels, ratio)
      },
      byDomain,
      responses
    };
  }

  /* Reads the same collectResult() as the sidebar and the CSV, so the chart
     can never disagree with them. */
  function renderCharts() {
    const Chart = window.Chart;
    const grid = document.getElementById('chartGrid');
    const radarCanvas = document.getElementById('domainChart');
    const ringCanvas = document.getElementById('distributionChart');
    if (typeof Chart !== 'function' || !grid || !radarCanvas || !ringCanvas) return;

    const result = collectResult();
    const colors = themeColors();
    const bands = bandColors(colors);
    const levels = questionnaire.grading.globalLevels;

    /* Percentage per domain, one radar axis each. Below three axes a radar is
       degenerate, so it is dropped and the room goes to the ring. */
    const radarBox = document.querySelector('#chartCard .chart-radar');
    const ringBox = document.querySelector('#chartCard .chart-box-ring');
    const radarDomains = result.byDomain.filter((domain) => domain.max > 0);
    const showRadar = radarDomains.length >= 3;

    if (radarBox) {
      radarBox.hidden = !showRadar;
      radarBox.querySelector('.chart-domain-key').innerHTML = showRadar
        ? radarDomains.map((domain) => '<li>' + escapeHtml(domain.domain) + '</li>').join('')
        : '';
    }
    if (ringBox) ringBox.hidden = false;
    grid.className = 'chart-grid' + (showRadar ? ' chart-grid-full' : ' chart-grid-no-radar');

    if (!showRadar && domainChartInstance) {
      domainChartInstance.destroy();
      domainChartInstance = null;
    }

    const radarData = {
      labels: radarDomains.map((domain) => domain.domain),
      datasets: [{
        label: 'Score %',
        data: radarDomains.map((domain) => domain.percent),
        borderColor: colors.accent,
        backgroundColor: withAlpha(colors.accent, 0.18),
        borderWidth: 2,
        pointBackgroundColor: radarDomains.map((domain) => bands[levelBand(levels, domain.percent)]),
        pointBorderColor: colors.accent,
        pointRadius: 4,
        pointHoverRadius: 7
      }]
    };

    const compactRadar = window.matchMedia('(max-width: 539px)');
    const radarOptions = {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 220 },
      interaction: { intersect: false },
      layout: { padding: { top: 8, right: 24, bottom: 8, left: 24 } },
      scales: {
        r: {
          min: 0,
          max: 100,
          ticks: {
            stepSize: 25,
            color: colors.muted,
            backdropColor: colors.panel,
            font: { size: 11 },
            callback: (value) => value > 0 ? value + '%' : ''
          },
          angleLines: { color: colors.grid },
          grid: { color: colors.grid },
          pointLabels: {
            color: colors.text,
            font: ({ chart }) => ({ size: chart.width < 400 ? 12 : 13, weight: '600', lineHeight: 1.15 }),
            padding: 6,
            callback: (label, index) => compactRadar.matches
              ? String(index + 1)
              : wrapRadarLabel(label, radarCanvas.clientWidth < 400 ? 13 : 21)
          }
        }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (items) => {
              const domain = radarDomains[items[0]?.dataIndex];
              return domain ? domain.domain : '';
            },
            label: (context) => {
              const domain = radarDomains[context.dataIndex];
              return domain
                ? domain.score + ' / ' + domain.max + ' (' + domain.percent + '%) - ' + domain.level
                : '';
            }
          }
        }
      }
    };

    const distribution = gradeDistribution(result.responses, maxScore, labels);
    const ringData = {
      labels: distribution.map((slice) => slice.name),
      datasets: [{
        data: distribution.map((slice) => slice.count),
        backgroundColor: distribution.map((slice) => {
          if (slice.band === 'good') return colors.ok;
          if (slice.band === 'mid') return colors.warn;
          if (slice.band === 'bad') return colors.bad;
          return colors.neutral;
        }),
        borderWidth: 0
      }]
    };

    const ringOptions = {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      animation: { duration: 220 },
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: colors.text,
            usePointStyle: true,
            boxWidth: 9,
            padding: 10
          }
        },
        tooltip: {
          callbacks: {
            label: (context) => {
              /* Same rule as the radar tooltip: avoid the distribution from a
                 previous draw becoming visible while the ring itself is new. */
              const currentResult = collectResult();
              const slice = gradeDistribution(currentResult.responses, maxScore, labels)[context.dataIndex];
              const total = currentResult.summary.totalQuestions;
              if (!slice) return '';
              const pct = total ? Math.round((slice.count / total) * 100) : 0;
              return slice.name + ': ' + slice.count + ' (' + pct + '%)';
            }
          }
        }
      }
    };

    if (domainChartInstance) {
      domainChartInstance.data = radarData;
      domainChartInstance.options = radarOptions;
      domainChartInstance.update();
    } else if (showRadar) {
      domainChartInstance = new Chart(radarCanvas, { type: 'radar', data: radarData, options: radarOptions });
    }

    if (ringChartInstance) {
      ringChartInstance.data = ringData;
      /* Same principle for the answer-breakdown percentage in its tooltip. */
      ringChartInstance.options = ringOptions;
      ringChartInstance.update();
    } else {
      ringChartInstance = new Chart(ringCanvas, { type: 'doughnut', data: ringData, options: ringOptions });
    }
  }

  function exportResultCsv(delimiter) {
    if (!syncInterviewMetaFromForm()) return;
    interviewState.csvDelimiter = delimiter === ',' ? ',' : ';';

    const csv = toCsv(collectResult(), interviewState.csvDelimiter, preferences.dateFormat);
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    triggerDownload(blob, interviewExportBaseName() + '.csv');
  }

  function renderPdfRadar(domains, numbered) {
    if (domains.length < 3) return '';

    const centerX = 180;
    const centerY = 76;
    const radius = 44;
    const axes = domains.map((domain, index) => {
      const angle = 2 * Math.PI * index / domains.length;
      const dx = Math.sin(angle);
      const dy = -Math.cos(angle);
      const point = (distance) => [centerX + distance * dx, centerY + distance * dy];
      const [x, y] = point(radius + 10);
      const textAnchor = Math.abs(dx) < 0.15 ? 'middle' : dx > 0 ? 'start' : 'end';
      const label = numbered ? String(index + 1) : wrapRadarLabel(domain.domain, 17);
      const lines = Array.isArray(label) ? label : [label];
      const text = lines.map((line, lineIndex) =>
        `<tspan x="${x}" dy="${lineIndex ? 11 : 0}">${escapeHtml(line)}</tspan>`
      ).join('');
      return {
        point,
        score: point(radius * domain.percent / 100),
        band: levelBand(questionnaire.grading.globalLevels, domain.percent),
        description: escapeHtml(domain.domain + ': ' + domain.percent + '%'),
        label: `<text class="pdf-radar-label" x="${x}" y="${y + 3 - (lines.length - 1) * 5.5}" text-anchor="${textAnchor}">${text}</text>`
      };
    });

    return `<svg class="pdf-radar" viewBox="0 0 360 152" role="img" aria-label="Score percentage by domain">
      ${[25, 50, 75, 100].map((rate) => `<polygon class="pdf-radar-grid" points="${axes.map((axis) => axis.point(radius * rate / 100).join(',')).join(' ')}"/>`).join('')}
      ${axes.map((axis) => {
        const [x, y] = axis.point(radius);
        return `<line class="pdf-radar-grid" x1="${centerX}" y1="${centerY}" x2="${x}" y2="${y}"/>`;
      }).join('')}
      <polygon class="pdf-radar-score" points="${axes.map((axis) => axis.score.join(',')).join(' ')}"/>
      ${axes.map(({ score: [x, y], band, description, label }) =>
        `<circle class="pdf-radar-dot pdf-${band}" cx="${x}" cy="${y}" r="2.8"><title>${description}</title></circle>${label}`
      ).join('')}
    </svg>`;
  }

  function renderPdfDistribution(distribution, totalQuestions) {
    if (!distribution.length) return '';

    let offset = 0;
    const slices = distribution.map(({ band, count }) => {
      const dash = `<circle class="pdf-donut-slice pdf-${band}" cx="54" cy="54" r="44"
        pathLength="${totalQuestions}" stroke-dasharray="${count} ${totalQuestions - count}" stroke-dashoffset="${-offset}"/>`;
      offset += count;
      return dash;
    }).join('');
    const legend = distribution.map(({ band, name, count }) => `
      <li><span class="pdf-dot pdf-${band}" aria-hidden="true"></span><span>${escapeHtml(name)}</span>
        <span class="pdf-breakdown-value"><strong>${count}</strong> <small>(${Math.round(count / totalQuestions * 100)}%)</small></span></li>`
    ).join('');

    return `<div class="pdf-distribution">
      <svg class="pdf-donut" viewBox="0 0 108 108" aria-hidden="true">
        <g transform="rotate(-90 54 54)">${slices}</g>
        <text class="pdf-donut-count" x="54" y="52" text-anchor="middle">${totalQuestions}</text>
        <text class="pdf-donut-caption" x="54" y="68" text-anchor="middle">${totalQuestions === 1 ? 'Question' : 'Questions'}</text>
      </svg>
      <ul class="pdf-breakdown">${legend}</ul>
    </div>`;
  }

  function buildPdfReport(result) {
    const { meta, summary, responses, byDomain } = result;
    const rated = responses.filter((response) => response.points !== null);
    const verdictBand = rated.length ? levelBand(questionnaire.grading.globalLevels, summary.ratio) : 'none';
    const verdict = rated.length ? summary.level : 'Pending';
    const distribution = gradeDistribution(responses, maxScore, labels);
    const radarDomains = byDomain.filter((domain) => domain.max > 0);
    const numberedRadar = radarDomains.length > 8;
    const radar = renderPdfRadar(radarDomains, numberedRadar);
    const radarIndices = numberedRadar
      ? new Map(radarDomains.map((domain, index) => [domain, index + 1]))
      : new Map();
    const weakPoints = rated.filter((response) => isWeakScore(response.points, maxScore));

    const generatedAt = new Date(meta.exportedAt);
    const metaField = (label, value) =>
      `<div><dt>${label}</dt><dd>${escapeHtml(value || 'Not specified')}</dd></div>`;
    const status = (band, text) => `<span class="pdf-status pdf-${band}">${escapeHtml(text)}</span>`;
    const domainRows = byDomain.map((domain) => {
      const band = domain.max ? levelBand(questionnaire.grading.globalLevels, domain.percent) : 'none';
      const axis = radarIndices.get(domain);
      return `<tr>
        <th scope="row">${axis ? axis + '. ' : ''}${escapeHtml(domain.domain)}</th>
        <td class="pdf-number">${domain.score} / ${domain.max}</td>
        <td><div class="pdf-rate"><span class="pdf-bar" aria-hidden="true"><i class="pdf-${band}" style="width:${domain.percent}%"></i></span><strong>${domain.percent}%</strong></div></td>
        <td>${status(band, domain.level)}</td>
      </tr>`;
    }).join('');
    const breakdown = renderPdfDistribution(distribution, summary.totalQuestions);
    const weakRows = weakPoints.map((response) =>
      `<li><span>${escapeHtml(response.questionLabel || response.questionText)}<small>${escapeHtml(response.domain)}</small></span><strong class="pdf-${scoreBand(response.points, maxScore)}">${response.points} / ${maxScore}</strong></li>`
    ).join('');
    const recapRows = responses.map((response) => {
      const band = response.points === null ? 'none' : scoreBand(response.points, maxScore);
      return `<tr>
        <th scope="row">${escapeHtml(response.questionLabel || response.questionText)}</th>
        <td>${escapeHtml(response.domain)}</td>
        <td class="pdf-rating pdf-${band}">${escapeHtml(response.status)}</td>
        <td class="pdf-number">${response.points === null ? '<span aria-label="Not rated">-</span>' : response.points + ' / ' + maxScore}</td>
        <td class="pdf-notes">${response.notes ? escapeHtml(response.notes) : '<span class="pdf-muted">No notes</span>'}</td>
      </tr>`;
    }).join('');

    const report = document.createElement('article');
    report.className = 'pdf-document';
    report.innerHTML = `
      <header class="pdf-header">
        <div class="pdf-masthead">
          <p>Interview report</p>
          <h1>${escapeHtml(meta.title)}</h1>
          ${meta.subtitle ? `<p class="pdf-subtitle">${escapeHtml(meta.subtitle)}</p>` : ''}
        </div>
        <dl class="pdf-meta">
          ${metaField('Candidate', meta.candidate)}
          ${metaField('Interviewer', meta.interviewer)}
          ${metaField('Interview date', formatInterviewDate(meta.interviewDate, preferences.dateFormat))}
          ${metaField('Generated', formatInterviewDate(localIsoDate(generatedAt), preferences.dateFormat))}
        </dl>
      </header>
      <section class="pdf-section">
        <h2>Overall result</h2>
        <dl class="pdf-summary">
          <div class="pdf-verdict pdf-${verdictBand}"><dt>Level</dt><dd>${escapeHtml(verdict)}</dd></div>
          <div><dt>Score</dt><dd>${summary.totalScore} / ${summary.totalMax}</dd></div>
          <div><dt>Rate</dt><dd>${summary.ratio}%</dd></div>
          <div><dt>Rated</dt><dd>${rated.length} / ${summary.totalQuestions}</dd></div>
        </dl>
      </section>
      ${domainRows ? `<section class="pdf-section" data-print-items="tbody">
        <h2>Results by domain</h2>
        <table class="pdf-domain-table">
          <colgroup><col style="width:34%"><col style="width:14%"><col style="width:26%"><col style="width:26%"></colgroup>
          <thead><tr><th scope="col">Domain</th><th scope="col">Score</th><th scope="col">Rate</th><th scope="col">Level</th></tr></thead>
          <tbody>${domainRows}</tbody>
        </table>
      </section>` : ''}
      ${breakdown ? `<section class="pdf-section${radar ? ' pdf-charts' : ''}">
        ${radar ? `<div><h2>Domain radar</h2>${radar}</div>` : ''}
        <div>
          <h2>Ratings breakdown</h2>
          ${breakdown}
        </div>
      </section>` : ''}
      <section class="pdf-section" ${weakRows ? 'data-print-items="ul"' : ''}>
        <h2>Weak points</h2>
        ${weakRows ? `<ul class="pdf-weak-points">${weakRows}</ul>` : '<p class="pdf-muted">No weak points identified.</p>'}
      </section>
      <section class="pdf-section pdf-recap" ${recapRows ? 'data-print-items="tbody"' : ''}>
        <h2>Question-by-question recap</h2>
        ${recapRows ? `<table class="pdf-recap-table">
          <colgroup><col style="width:23%"><col style="width:16%"><col style="width:15%"><col style="width:8%"><col style="width:38%"></colgroup>
          <thead><tr><th scope="col">Question</th><th scope="col">Domain</th><th scope="col">Rating</th><th scope="col">Points</th><th scope="col">Recruiter notes</th></tr></thead>
          <tbody>${recapRows}</tbody>
        </table>` : '<p class="pdf-muted">No questions in this interview.</p>'}
      </section>`;
    return report;
  }

  function paginatePdfReport(report, preview) {
    const doc = preview.ownerDocument;
    const pages = [];
    const minimumSectionRows = 5;
    let content;
    const projectLink = '<a href="https://github.com/PHD59fr/interview-scorecard"><svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82A7.65 7.65 0 0 1 8 3.86c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg><span>PHD59fr/interview-scorecard</span></a>';
    let footer;

    const addPage = () => {
      const page = doc.createElement('section');
      page.className = 'print-page';
      content = doc.createElement('article');
      content.className = report.className;
      footer = doc.createElement('footer');
      footer.className = 'pdf-footer';
      footer.innerHTML = projectLink + '<span></span>';
      page.append(content, footer);
      preview.appendChild(page);
      pages.push(footer);
    };
    const fits = () => content.getBoundingClientRect().bottom + 8 <= footer.getBoundingClientRect().top + 0.5;
    const usePrintFlow = () => {
      const page = doc.createElement('section');
      page.className = 'print-page print-flow';
      report.querySelectorAll('[data-print-items]').forEach((section) => {
        const items = [...section.querySelector(section.dataset.printItems).children];
        const openingRows = Math.min(items.length, minimumSectionRows);
        items.slice(0, openingRows - 1).forEach((item) => item.classList.add('pdf-keep-with-next'));
      });
      const flowFooter = doc.createElement('footer');
      flowFooter.className = 'pdf-footer pdf-flow-footer';
      flowFooter.innerHTML = projectLink;
      page.append(report, flowFooter);
      preview.replaceChildren(page);
    };

    addPage();
    for (const section of [...report.cloneNode(true).children]) {
      const itemSelector = section.dataset.printItems;
      if (!itemSelector) {
        content.appendChild(section);
        if (!fits() && content.children.length > 1) {
          addPage();
          content.appendChild(section);
        }
        if (!fits()) return usePrintFlow();
        continue;
      }

      let block = section;
      let list = block.querySelector(itemSelector);
      const items = [...list.children];
      list.replaceChildren();
      const heading = block.querySelector('h2').textContent;
      const followsContent = content.childElementCount > 0;
      content.appendChild(block);

      if (followsContent) {
        list.append(...items.slice(0, minimumSectionRows));
        if (!fits()) {
          addPage();
          content.appendChild(block);
        }
        list.replaceChildren();
      }

      for (const item of items) {
        list.appendChild(item);
        if (fits()) continue;

        item.remove();
        const continued = list.children.length > 0;
        if (!continued) block.remove();
        if (!content.children.length) return usePrintFlow();

        addPage();
        block = block.cloneNode(true);
        list = block.querySelector(itemSelector);
        list.replaceChildren(item);
        if (continued) block.querySelector('h2').textContent = heading + ' (continued)';
        content.appendChild(block);
        if (!fits()) return usePrintFlow();
      }
    }

    pages.forEach((pageFooter, index) => {
      pageFooter.lastElementChild.textContent = (index + 1) + ' / ' + pages.length;
    });
  }

  function exportResultPdf() {
    if (!validateInterviewDate(true)) return;
    const printWindow = window.open('', 'scorecard-pdf');
    if (!printWindow) {
      window.alert('The print window was blocked. Allow pop-ups for this page and try again.');
      return;
    }

    const report = buildPdfReport(collectResult());
    const title = escapeHtml(interviewExportBaseName());
    const doc = printWindow.document;
    doc.open();
    doc.write(`<!doctype html>
      <html lang="en"><head><meta charset="utf-8"><title>${title}</title>
      <style>
        @page { size: A4 portrait; margin: 0; }
        @page scorecard-flow { size: A4 portrait; margin: 13mm; }
        html, body { margin: 0; }
        body { background: #e4e9f0; color: #172a3d; font: 10pt/1.35 Arial, sans-serif; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
        .print-toolbar { position: sticky; top: 0; z-index: 1; background: #142a40; color: #fff; }
        .print-toolbar-inner { display: flex; align-items: center; justify-content: space-between; gap: 16px; max-width: 210mm; margin: auto; padding: 10px 16px; }
        .print-toolbar strong { font: 600 14px system-ui, sans-serif; }
        .print-toolbar button { padding: 8px 13px; border: 0; border-radius: 7px; background: #ceeef2; color: #142a40; font: 700 14px system-ui, sans-serif; cursor: pointer; }
        .print-toolbar button:disabled { opacity: .65; cursor: wait; }
        .print-toolbar button:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
        #printPreview { overflow-x: auto; }
        .print-page { box-sizing: border-box; position: relative; width: 210mm; height: 297mm; margin: 8mm auto; padding: 13mm; background: #fff; box-shadow: 0 2mm 7mm #172a3d26; break-after: page; }
        .print-page:last-child { break-after: auto; }
        .print-flow { height: auto; }
        .print-flow .pdf-document tr { break-inside: auto; }
        .print-flow .pdf-keep-with-next { break-after: avoid; }
        .pdf-document { overflow-wrap: anywhere; }
        .pdf-document h1, .pdf-document h2, .pdf-document p, .pdf-document dl, .pdf-document dd { margin: 0; }
        .pdf-masthead { padding-bottom: 10px; border-bottom: 1px solid #d5dfe8; }
        .pdf-masthead > p:first-child { color: #53677a; font-size: 8pt; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
        .pdf-masthead h1 { margin-top: 4px; color: #142a40; font-size: 23pt; line-height: 1.08; letter-spacing: -.025em; }
        .pdf-masthead .pdf-subtitle { margin-top: 5px; color: #4b5e71; font-size: 9pt; }
        .pdf-document .pdf-meta { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); padding: 8px 0; border-bottom: 1px solid #d5dfe8; }
        .pdf-meta > div { min-width: 0; padding: 0 9px; }
        .pdf-meta > div:first-child { padding-left: 0; }
        .pdf-meta > div + div { border-inline-start: 1px solid #d5dfe8; }
        .pdf-document dt { margin-bottom: 3px; color: #4b5e71; font-size: 8pt; font-weight: 600; }
        .pdf-document dd { font-weight: 700; }
        .pdf-section { margin-top: 12px; }
        .pdf-section:first-child { margin-top: 0; }
        .pdf-section h2 { margin-bottom: 6px; padding-inline-start: 7px; border-inline-start: 3px solid #159297; color: #142a40; font-size: 11pt; line-height: 1.25; break-after: avoid; }
        .pdf-summary { display: grid; grid-template-columns: 2fr repeat(3, minmax(0, 1fr)); overflow: hidden; border: 1px solid #d9e6ed; border-radius: 7px; background: #f3f7fa; }
        .pdf-summary > div { min-width: 0; padding: 7px 10px; }
        .pdf-summary > div + div { border-inline-start: 1px solid #d9e6ed; }
        .pdf-summary dd { font-size: 14pt; font-variant-numeric: tabular-nums; line-height: 1.16; }
        .pdf-summary .pdf-verdict { background: #e8f3f4; }
        .pdf-good { color: #237051; }
        .pdf-mid { color: #845313; }
        .pdf-bad { color: #a22e3b; }
        .pdf-none, .pdf-muted { color: #53677a; }
        .pdf-status { display: inline-block; padding: 1px 5px; border-radius: 4px; background: color-mix(in srgb, currentColor 9%, #fff); font-weight: 600; }
        .pdf-document table { width: 100%; table-layout: fixed; border-collapse: collapse; font-size: 8.8pt; }
        .pdf-document thead { display: table-header-group; }
        .pdf-document tr { break-inside: avoid; }
        .pdf-document th, .pdf-document td { padding: 5px 7px; border-bottom: 1px solid #dce5eb; vertical-align: top; text-align: left; }
        .pdf-document thead th { background: #eaf1f6; color: #324d63; font-size: 8pt; font-weight: 700; }
        .pdf-document tbody th { color: #142a40; font-weight: 600; }
        .pdf-document tbody tr:nth-child(even) { background: #f7fafb; }
        .pdf-rating { font-weight: 600; }
        .pdf-rating.pdf-good { background: #d9f3e5; }
        .pdf-rating.pdf-mid { background: #fff0c8; }
        .pdf-rating.pdf-bad { background: #fbe0e2; }
        .pdf-rating.pdf-none { background: #e9edf2; }
        .pdf-number { font-variant-numeric: tabular-nums; white-space: nowrap; }
        .pdf-rate { display: grid; grid-template-columns: minmax(0, 1fr) 4ch; align-items: center; gap: 7px; }
        .pdf-rate strong { text-align: right; font-variant-numeric: tabular-nums; }
        .pdf-bar { display: flex; height: 6px; overflow: hidden; border-radius: 6px; background: #e5ecf1; }
        .pdf-bar i, .pdf-dot { background: currentColor; }
        .pdf-distribution { display: grid; grid-template-columns: 102px minmax(0, 1fr); align-items: center; gap: 10px; min-height: 108px; }
        .pdf-donut { display: block; width: 100%; }
        .pdf-donut-slice { fill: none; stroke: currentColor; stroke-width: 13; }
        .pdf-donut-count { fill: #142a40; font-size: 23px; font-weight: 700; }
        .pdf-donut-caption { fill: #53677a; font-size: 10px; }
        .pdf-breakdown, .pdf-weak-points { margin: 0; padding: 0; list-style: none; }
        .pdf-breakdown { display: grid; gap: 4px; font-size: 9pt; }
        .pdf-breakdown-value { font-variant-numeric: tabular-nums; white-space: nowrap; }
        .pdf-breakdown-value small { color: #53677a; font-size: 8pt; }
        .pdf-charts { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: 10px; break-inside: avoid; }
        .pdf-charts > div { min-width: 0; padding: 7px 9px; border: 1px solid #dce5eb; border-radius: 7px; background: #f9fbfc; }
        .pdf-charts h2 { padding: 0; border: 0; }
        .pdf-radar { display: block; width: 100%; height: 134px; }
        .pdf-radar-grid { fill: none; stroke: #b6c8d6; stroke-width: .8; }
        .pdf-radar-score { fill: #16949930; stroke: #08787e; stroke-width: 1.8; }
        .pdf-radar-dot { fill: currentColor; stroke: #fff; stroke-width: .9; }
        .pdf-radar-label { fill: #253e53; font-size: 10px; font-weight: 600; }
        .pdf-breakdown li { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: baseline; gap: 6px; }
        .pdf-dot { width: 7px; height: 7px; border-radius: 50%; }
        .pdf-weak-points li { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: baseline; gap: 12px; padding: 4px 0; border-bottom: 1px solid #e6edf2; break-inside: avoid; }
        .pdf-weak-points small { margin-left: 8px; color: #53677a; }
        .pdf-notes { white-space: pre-wrap; }
        .pdf-footer a { display: inline-flex; align-items: center; gap: 5px; color: inherit; text-underline-offset: 2px; }
        .print-flow .pdf-flow-footer { position: static; margin-top: 16px; break-inside: avoid; }
        .pdf-footer { position: absolute; bottom: 10mm; left: 13mm; right: 13mm; border-top: 1px solid #d5dfe8; padding-top: 6px; color: #53677a; font-size: 8pt; display: flex; justify-content: space-between; }
        @media print {
          body { background: #fff; }
          #printPreview { overflow: visible; }
          .print-toolbar { display: none; }
          .print-page { margin: 0; box-shadow: none; }
          .print-flow { page: scorecard-flow; width: auto; padding: 0; }
        }
      </style></head><body>
        <header class="print-toolbar"><div class="print-toolbar-inner">
          <strong>A4 print preview</strong>
          <button id="printNow" type="button" disabled>Print / Save as PDF</button>
        </div></header>
        <main id="printPreview"></main>
      </body></html>`);
    doc.close();

    const button = doc.getElementById('printNow');
    button.addEventListener('click', () => printWindow.print());
    printWindow.requestAnimationFrame(() => {
      if (printWindow.closed || printWindow.document.getElementById('printNow') !== button) return;
      paginatePdfReport(report, doc.getElementById('printPreview'));
      button.disabled = false;
    });
  }

  function update() {
    const questions = [...document.querySelectorAll('#app .question')];
    const result = collectResult();
    const answered = result.responses.filter((response) => response.points !== null).length;
    const totalScore = result.summary.totalScore;
    const weaknesses = [];

    questions.forEach((questionEl) => {
      const score = getQuestionScore(questionEl);

      /* Clears any previous score-* band whatever the scale is. */
      Array.from(questionEl.classList).forEach((className) => {
        if (className.startsWith('score-')) questionEl.classList.remove(className);
      });

      if (score !== null) {
        questionEl.classList.add('score-rated');
        questionEl.classList.add('score-' + scoreBand(score, maxScore));
        if (isWeakScore(score, maxScore)) {
          weaknesses.push(questionEl.dataset.label + ' (' + score + '/' + maxScore + ')');
        }
      } else {
        questionEl.classList.add('score-unrated');
      }
    });

    const ratio = result.summary.ratio;
    document.getElementById('totalScore').textContent = totalScore + ' / ' + totalMax;
    document.getElementById('interviewProgress').value = answered;
    document.getElementById('answeredCount').textContent = answered + ' / ' + totalQuestions;
    document.getElementById('ratio').textContent = ratio + '%';

    /* "Pending" means nothing has been rated yet, not "rated zero everywhere". */
    const levelEl = document.getElementById('globalLevel');
    const rated = answered > 0;
    levelEl.textContent = rated ? getLevel(questionnaire.grading.globalLevels, ratio) : 'Pending';
    /* Same colour rule as the radar points, so the verdict and the shape agree. */
    levelEl.className = 'chart-verdict-level' + (rated ? ' level-' + levelBand(questionnaire.grading.globalLevels, ratio) : '');

    /* Owned here, not in renderCharts: that one never runs without the CDN, and
       a card showing a lone 0% would be worse than no card at all. */
    document.getElementById('chartCard').style.display = totalQuestions ? '' : 'none';

    const weakUl = document.getElementById('weaknesses');
    weakUl.innerHTML = weaknesses.length
      ? weaknesses.map((item) => `<li>${escapeHtml(item)}</li>`).join('')
      : '<li>No weak points identified.</li>';

    const domainLevels = document.getElementById('domainLevels');

    document.querySelectorAll('#app .section-card').forEach((sectionEl, index) => {
      const sectionQuestions = [...sectionEl.querySelectorAll('.question')];
      const max = sectionQuestions.length * maxScore;
      const score = sectionQuestions.reduce((sum, questionEl) => sum + (getQuestionScore(questionEl) ?? 0), 0);
      const percent = max ? Math.round((score / max) * 100) : 0;
      sectionEl.querySelector('[data-section-score]').textContent = score + ' / ' + max + ' (' + percent + '%)';

      const hasRating = sectionEl.querySelector('input[type="radio"]:checked');
      domainLevels.children[index].querySelector('small').textContent = hasRating
        ? percent + '% · ' + getLevel(questionnaire.grading.globalLevels, percent)
        : 'Not rated';
    });

    const recapBody = document.getElementById('recapTableBody');
    recapBody.innerHTML = questions.map((questionEl) => {
      const score = getQuestionScore(questionEl);
      return recapRow({
        label: questionEl.dataset.label,
        domain: questionEl.dataset.domain,
        status: score === null ? 'Not rated' : labels[String(score)],
        statusClass: statusClass(score, maxScore),
        points: score === null ? '-' : String(score),
        notes: toText(questionEl.querySelector('textarea').value).trim()
      });
    }).join('');

    collectAnswers();
    renderCharts();
  }

  const scheduleUpdate = (function debouncedUpdate() {
    let timer = null;
    return () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        update();
      }, 200);
    };
  })();

  document.querySelectorAll('#app input[type="radio"]').forEach((input) => {
    input.addEventListener('change', update);
  });

  document.querySelectorAll('#app textarea').forEach((textarea) => {
    /* State is captured synchronously so leaving the tab can never lose the
       last keystrokes; only the heavy recap re-render is debounced. */
    textarea.addEventListener('input', () => {
      collectAnswers();
      scheduleUpdate();
    });
  });

  const dateInput = document.getElementById('interviewDateInput');
  const datePicker = document.getElementById('interviewDatePicker');
  function validateInterviewDate(focusOnError = false) {
    if (syncInterviewMetaFromForm()) return true;
    setInterviewDateError(dateInput, true);
    if (focusOnError) dateInput.focus();
    return false;
  }

  dateInput.addEventListener('blur', () => {
    if (validateInterviewDate()) refreshInterviewDateField();
  });
  datePicker.addEventListener('click', () => {
    if (typeof datePicker.showPicker !== 'function') return;
    try {
      datePicker.showPicker();
    } catch {
      // Let the browser handle its native click if it cannot open the picker here.
    }
  });
  const usePickedDate = () => {
    dateInput.value = formatInterviewDate(datePicker.value, preferences.dateFormat);
  };
  datePicker.addEventListener('input', usePickedDate);
  datePicker.addEventListener('change', usePickedDate);

  app.querySelector('.recap-meta').addEventListener('input', syncInterviewMetaFromForm);
  app.querySelector('.recap-meta').addEventListener('change', syncInterviewMetaFromForm);

  const exportBtn = document.getElementById('exportResultBtn');
  const csvSeparatorDialog = document.getElementById('csvSeparatorDialog');
  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      if (validateInterviewDate(true)) csvSeparatorDialog.showModal();
    });
  }

  if (csvSeparatorDialog) {
    csvSeparatorDialog.querySelectorAll('[data-csv-delimiter]').forEach((button) => {
      button.addEventListener('click', () => {
        exportResultCsv(button.dataset.csvDelimiter);
        csvSeparatorDialog.close();
      });
    });
  }

  const exportPdfBtn = document.getElementById('exportPdfBtn');
  if (exportPdfBtn) {
    exportPdfBtn.addEventListener('click', exportResultPdf);
  }

  questionnaireEl.addEventListener('themechange', renderCharts);
  refreshInterviewDateField();
  update();

  /* The chart library is fetched once, after the scorecard is interactive, so
     a slow or unreachable CDN can never delay an interview. */
  ensureChartLibrary().then((Chart) => {
    if (Chart) renderCharts();
  });
}

/* ------------------------------------------------------------------ */
/* Editor                                                              */
/* ------------------------------------------------------------------ */

function hydrateEditorForm() {
  const titleInput = document.getElementById('titleInput');
  const subtitleInput = document.getElementById('subtitleInput');
  const maxScoreInput = document.getElementById('maxScoreInput');
  if (!titleInput || !subtitleInput || !editorState) return;

  titleInput.value = editorState.meta.title || '';
  subtitleInput.value = editorState.meta.subtitle || '';
  if (maxScoreInput) maxScoreInput.value = editorState.meta.maxScorePerQuestion;
  renderGradingLabelsEditor();
  renderGlobalLevelsEditor();
  renderSectionsEditor();
  renderPreview();
}

function renderGradingLabelsEditor() {
  const container = document.getElementById('gradingLabelsEditor');
  if (!container || !editorState) return;

  const maxScore = editorState.meta.maxScorePerQuestion;
  editorState.grading.labels = normalizeLabels(editorState.grading.labels, maxScore);
  container.innerHTML = Array.from({ length: maxScore + 1 }, (_, score) => maxScore - score)
    .map((score) => `<label class="grading-label">
      <span>${score} / ${maxScore}</span>
      <input type="text" data-score-label="${score}" value="${escapeHtml(editorState.grading.labels[String(score)])}" />
    </label>`).join('');

  container.querySelectorAll('[data-score-label]').forEach((input) => {
    input.addEventListener('input', () => {
      const score = input.dataset.scoreLabel;
      editorState.grading.labels[score] = input.value.trim() || defaultLabelFor(Number(score), maxScore);
      persistState();
      renderPreview();
    });
  });
}

function renderGlobalLevelsEditor() {
  const container = document.getElementById('globalLevelsEditor');
  if (!container || !editorState) return;

  editorState.grading.globalLevels = normalizeLevels(editorState.grading.globalLevels);
  container.innerHTML = editorState.grading.globalLevels.map((level, index) => {
    const isRequired = level.min === 0;
    return `<div class="global-level">
      <label for="globalLevelMin-${index}">
        <span>Minimum (%)</span>
        <input type="number" id="globalLevelMin-${index}" min="0" max="100" step="1" value="${level.min}" data-global-level-min="${index}"${isRequired ? ' disabled' : ''} />
      </label>
      <label for="globalLevelLabel-${index}">
        <span>Label</span>
        <input type="text" id="globalLevelLabel-${index}" value="${escapeHtml(level.label)}" data-global-level-label="${index}" />
      </label>
      <button type="button" data-global-level-delete="${index}"${isRequired ? ' disabled title="The 0% level is required"' : ''}>Delete</button>
    </div>`;
  }).join('');

  container.querySelectorAll('[data-global-level-min]').forEach((input) => {
    input.addEventListener('input', () => {
      const index = Number(input.dataset.globalLevelMin);
      const level = editorState.grading.globalLevels[index];
      if (!level) return;
      level.min = input.value;
      persistState();
      setEditorStatus('Changes saved.');
    });
    input.addEventListener('change', () => {
      editorState.grading.globalLevels = normalizeLevels(editorState.grading.globalLevels);
      persistState();
      renderGlobalLevelsEditor();
      renderPreview();
    });
  });

  container.querySelectorAll('[data-global-level-label]').forEach((input) => {
    input.addEventListener('input', () => {
      const index = Number(input.dataset.globalLevelLabel);
      const level = editorState.grading.globalLevels[index];
      if (!level) return;
      level.label = input.value;
      persistState();
      renderPreview();
      setEditorStatus('Changes saved.');
    });
  });

  container.querySelectorAll('[data-global-level-delete]').forEach((button) => {
    button.addEventListener('click', () => {
      const index = Number(button.dataset.globalLevelDelete);
      const level = editorState.grading.globalLevels[index];
      if (!level || level.min === 0) return;
      editorState.grading.globalLevels.splice(index, 1);
      editorState.grading.globalLevels = normalizeLevels(editorState.grading.globalLevels);
      persistState();
      renderGlobalLevelsEditor();
      renderPreview();
      setEditorStatus('Level removed.');
    });
  });
}

function nextAvailableLevelMin(levels) {
  const used = new Set(levels.map((level) => Number(level.min)));
  for (let min = 100; min >= 0; min -= 1) {
    if (!used.has(min)) return min;
  }
  return 100;
}

function syncEditorMeta() {
  const titleInput = document.getElementById('titleInput');
  const subtitleInput = document.getElementById('subtitleInput');
  const maxScoreInput = document.getElementById('maxScoreInput');
  if (!editorState || !titleInput || !subtitleInput) return;

  const previousMaxScore = clampMaxScore(editorState.meta.maxScorePerQuestion);
  const nextMaxScore = clampMaxScore(maxScoreInput ? maxScoreInput.value : previousMaxScore);
  document.querySelectorAll('#gradingLabelsEditor [data-score-label]').forEach((input) => {
    const score = input.dataset.scoreLabel;
    editorState.grading.labels[score] = input.value.trim() || defaultLabelFor(Number(score), previousMaxScore);
  });

  editorState.meta.title = titleInput.value.trim();
  editorState.meta.subtitle = subtitleInput.value.trim();
  editorState.meta.maxScorePerQuestion = nextMaxScore;
  editorState.grading.labels = nextMaxScore === previousMaxScore
    ? normalizeLabels(editorState.grading.labels, nextMaxScore)
    : labelsForScaleChange(editorState.grading.labels, nextMaxScore);
  editorState.grading.globalLevels = normalizeLevels(editorState.grading.globalLevels);

  if (maxScoreInput) maxScoreInput.value = editorState.meta.maxScorePerQuestion;

  persistState();
  if (nextMaxScore !== previousMaxScore) renderGradingLabelsEditor();
  renderPreview();
}

// The destination is an insertion gap in the list before removing the source.
function moveEditorItem(sectionIndex, questionIndex, targetSection, gap) {
  const sections = editorState.sections;
  const isSection = questionIndex === null;
  const from = isSection ? sections : sections[sectionIndex].questions;
  const to = isSection ? sections : sections[targetSection].questions;
  const index = isSection ? sectionIndex : questionIndex;
  const destination = from === to && index < gap ? gap - 1 : gap;
  if (from === to && index === destination) return;

  const [item] = from.splice(index, 1);
  to.splice(destination, 0, item);
  persistState();
  renderSectionsEditor();
  renderPreview();
  const dialogId = isSection ? 'sectionDialog-' + destination : 'questionDialog-' + targetSection + '-' + destination;
  document.querySelector('[data-dialog="' + dialogId + '"]').focus();
  setEditorStatus(isSection ? 'Section moved.' : 'Question moved.');
}

function setupEditorReordering(list) {
  if (!list) return;
  let source = null;
  let marker = null;
  function clearMarker() {
    if (marker) delete marker.dataset.dropEdge;
    marker = null;
  }
  function destination(event) {
    const section = event.target.closest('[data-section-index]');
    if (!source || !section) return null;
    const targetSection = Number(section.dataset.sectionIndex);
    const question = event.target.closest('[data-question-index]');
    if (source.question !== null && !question) {
      return { element: section.querySelector('[data-question-list]'), edge: 'after',
        targetSection, gap: editorState.sections[targetSection].questions.length };
    }
    const element = source.question === null ? section : question;
    const rect = element.getBoundingClientRect();
    const after = event.clientY >= rect.top + rect.height / 2;
    const index = source.question === null ? targetSection : Number(question.dataset.questionIndex);
    return { element, edge: after ? 'after' : 'before', targetSection, gap: index + Number(after) };
  }

  list.addEventListener('dragstart', (event) => {
    if (!event.target.matches('.drag-handle')) return;
    const section = event.target.closest('[data-section-index]');
    const question = event.target.closest('[data-question-index]');
    source = { section: Number(section.dataset.sectionIndex), question: question ? Number(question.dataset.questionIndex) : null };
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', event.target.nextElementSibling.innerText);
    event.dataTransfer.setDragImage(event.target.parentElement, 12, 12);
  });
  list.addEventListener('dragover', (event) => {
    clearMarker();
    const target = destination(event);
    if (!target) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    marker = target.element;
    marker.dataset.dropEdge = target.edge;
  });
  list.addEventListener('dragleave', (event) => {
    if (!list.contains(event.relatedTarget)) clearMarker();
  });
  list.addEventListener('dragend', () => {
    clearMarker();
    source = null;
  });
  list.addEventListener('drop', (event) => {
    const target = destination(event);
    if (!target) return;
    event.preventDefault();
    clearMarker();
    const { section, question } = source;
    source = null;
    moveEditorItem(section, question, target.targetSection, target.gap);
  });
  list.addEventListener('change', (event) => {
    if (!event.target.matches('[data-move-question]')) return;
    const select = event.target;
    const target = Number(select.value);
    moveEditorItem(Number(select.dataset.section), Number(select.dataset.moveQuestion),
      target, editorState.sections[target].questions.length);
  });
}

function renderSectionsEditor() {
  const sectionsList = document.getElementById('sectionsList');
  if (!sectionsList || !editorState) return;

  sectionsList.innerHTML = '';
  if (!editorState.sections.length) {
    sectionsList.innerHTML = '<div class="empty">No sections yet.</div>';
    return;
  }

  editorState.sections.forEach((section, sIndex) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'list-item';
    wrapper.dataset.sectionIndex = sIndex;
    wrapper.innerHTML = `
      <div class="editor-row-wrap">
        <span class="drag-handle" draggable="true" title="Drag section" aria-hidden="true">⠿</span>
        <button type="button" class="editor-row" data-dialog="sectionDialog-${sIndex}" aria-haspopup="dialog">
        <span class="row-number">Section ${sIndex + 1}</span>
        <strong>${escapeHtml(section.title || 'Untitled section')}</strong><span class="row-edit">Edit</span>
      </button>
      </div>
      <dialog class="item-dialog" id="sectionDialog-${sIndex}" aria-labelledby="sectionHeading-${sIndex}">
        <h3 id="sectionHeading-${sIndex}">Edit section</h3>
        <div class="inline-grid" style="margin-top:12px;">
          <div class="form-row">
            <label for="sectionTitle-${sIndex}">Section title</label>
            <input type="text" id="sectionTitle-${sIndex}" data-field="section-title" data-section="${sIndex}" value="${escapeHtml(section.title)}" />
          </div>
          <div class="form-row">
            <label for="sectionId-${sIndex}">Identifier</label>
            <input type="text" id="sectionId-${sIndex}" data-field="section-id" data-section="${sIndex}" value="${escapeHtml(section.id)}" />
          </div>
        </div>

        <div class="form-row" style="margin-top:12px;">
          <label for="sectionDescription-${sIndex}">Description</label>
          <textarea id="sectionDescription-${sIndex}" data-field="section-description" data-section="${sIndex}">${escapeHtml(section.description)}</textarea>
        </div>

        <footer class="dialog-actions">
          <div class="toolbar">
            <button type="button" data-action="move-section-up" data-section="${sIndex}" ${sIndex === 0 ? 'disabled' : ''} title="Move section up" aria-label="Move section ${sIndex + 1} up">↑</button>
            <button type="button" data-action="move-section-down" data-section="${sIndex}" ${sIndex === editorState.sections.length - 1 ? 'disabled' : ''} title="Move section down" aria-label="Move section ${sIndex + 1} down">↓</button>
            <button type="button" data-action="delete-section" data-section="${sIndex}" title="Delete section" aria-label="Delete section ${sIndex + 1}">Delete</button>
          </div>
          <button type="button" data-close-dialog>Done</button>
        </footer>
      </dialog>
      <div class="list-box" style="margin-top:12px;">
        <div class="toolbar" style="justify-content: space-between;">
          <h4 style="margin:0;">Questions</h4>
          <button type="button" data-action="add-question" data-section="${sIndex}">Add question</button>
        </div>
        <div data-question-list="${sIndex}"></div>
      </div>
    `;
    sectionsList.appendChild(wrapper);

    const questionList = wrapper.querySelector('[data-question-list="' + sIndex + '"]');
    if (!section.questions.length) {
      questionList.innerHTML = '<div class="empty">No questions in this section.</div>';
      return;
    }

    section.questions.forEach((question, qIndex) => {
      const questionEl = document.createElement('div');
      questionEl.className = 'list-item';
      questionEl.dataset.questionIndex = qIndex;
      questionEl.innerHTML = `
        <div class="editor-row-wrap">
          <span class="drag-handle" draggable="true" title="Drag question" aria-hidden="true">⠿</span>
          <button type="button" class="editor-row" data-dialog="questionDialog-${sIndex}-${qIndex}" aria-haspopup="dialog">
          <span class="row-number">Question ${qIndex + 1}</span>
          <strong>${escapeHtml(question.label || 'Untitled question')}</strong><span class="row-edit">Edit</span>
        </button>
        </div>
        <dialog class="item-dialog" id="questionDialog-${sIndex}-${qIndex}" aria-labelledby="questionHeading-${sIndex}-${qIndex}">
          <h3 id="questionHeading-${sIndex}-${qIndex}">Edit question</h3>
          <div class="inline-grid" style="margin-top:12px;">
            <div class="form-row">
              <label for="questionLabel-${sIndex}-${qIndex}">Label</label>
              <input type="text" id="questionLabel-${sIndex}-${qIndex}" data-field="question-label" data-section="${sIndex}" data-question="${qIndex}" value="${escapeHtml(question.label)}" />
            </div>
            <div class="form-row">
              <label for="questionId-${sIndex}-${qIndex}">Identifier</label>
              <input type="text" id="questionId-${sIndex}-${qIndex}" data-field="question-id" data-section="${sIndex}" data-question="${qIndex}" value="${escapeHtml(question.id)}" />
            </div>
          </div>

          <div class="form-row" style="margin-top:12px;">
            <label for="questionText-${sIndex}-${qIndex}">Question</label>
            <textarea id="questionText-${sIndex}-${qIndex}" data-field="question-text" data-section="${sIndex}" data-question="${qIndex}">${escapeHtml(question.text)}</textarea>
          </div>

          <div class="form-row" style="margin-top:12px;">
            <label for="questionAnswers-${sIndex}-${qIndex}">Expected answers (one line = one expected point)</label>
            <textarea id="questionAnswers-${sIndex}-${qIndex}" data-field="question-answers" data-section="${sIndex}" data-question="${qIndex}">${escapeHtml(question.expectedAnswer.join('\n'))}</textarea>
          </div>
          ${editorState.sections.length > 1 ? `<label class="form-row move-question">Move to section
            <select data-move-question="${qIndex}" data-section="${sIndex}">
              ${editorState.sections.map((entry, index) => `<option value="${index}" ${index === sIndex ? 'selected' : ''}>${index + 1}. ${escapeHtml(entry.title || 'Untitled section')}</option>`).join('')}
            </select>
          </label>` : ''}
          <footer class="dialog-actions">
            <div class="toolbar">
              <button type="button" data-action="move-question-up" data-section="${sIndex}" data-question="${qIndex}" ${qIndex === 0 ? 'disabled' : ''} title="Move question up" aria-label="Move question ${qIndex + 1} up">↑</button>
              <button type="button" data-action="move-question-down" data-section="${sIndex}" data-question="${qIndex}" ${qIndex === section.questions.length - 1 ? 'disabled' : ''} title="Move question down" aria-label="Move question ${qIndex + 1} down">↓</button>
              <button type="button" data-action="delete-question" data-section="${sIndex}" data-question="${qIndex}" title="Delete question" aria-label="Delete question ${qIndex + 1}">Delete</button>
            </div>
            <button type="button" data-close-dialog>Done</button>
          </footer>
        </dialog>
      `;
      questionList.appendChild(questionEl);
    });
  });

  sectionsList.querySelectorAll('[data-dialog]').forEach((trigger) => {
    const dialog = document.getElementById(trigger.dataset.dialog);
    const title = dialog.querySelector('input');
    const caption = trigger.querySelector('strong');
    const fallback = title.dataset.field === 'section-title' ? 'Untitled section' : 'Untitled question';
    trigger.addEventListener('click', () => dialog.showModal());
    dialog.querySelector('[data-close-dialog]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
      caption.textContent = title.value.trim() || fallback;
      trigger.focus();
    });
  });
  bindDynamicEditorEvents();
}

/* Update the id inputs and badges in place. A full re-render would move the
   caret and scroll position for a change the user just made on blur. */
function syncEditorIdFields() {
  const sectionsList = document.getElementById('sectionsList');
  if (!sectionsList || !editorState) return;

  sectionsList.querySelectorAll('[data-field="section-id"]').forEach((input) => {
    const section = editorState.sections[Number(input.dataset.section)];
    if (!section) return;
    input.value = section.id;
    input.dataset.stableId = section.id;
  });

  sectionsList.querySelectorAll('[data-field="question-id"]').forEach((input) => {
    const section = editorState.sections[Number(input.dataset.section)];
    const question = section && section.questions[Number(input.dataset.question)];
    if (!question) return;
    input.value = question.id;
    input.dataset.stableId = question.id;
  });
}

/* Snapshot each rendered question id before normalization. The state already
   contains the raw text typed on `input`, so `stableId` (captured on focus)
   is the only reliable source for the id the answer is currently stored under. */
function captureQuestionIdMoves() {
  const sectionsList = document.getElementById('sectionsList');
  const moves = [];
  if (!sectionsList || !editorState) return moves;

  sectionsList.querySelectorAll('[data-field="question-id"]').forEach((input) => {
    const section = editorState.sections[Number(input.dataset.section)];
    const question = section && section.questions[Number(input.dataset.question)];
    if (!question) return;
    moves.push({
      question,
      oldId: input.dataset.stableId !== undefined ? input.dataset.stableId : question.id
    });
  });

  return moves;
}

/* Move recorded answers with their question when ids change. Every source is
   staged before any is deleted so an id swap or collision cannot overwrite an
   answer that is itself being moved. A rename onto an id still owned by a
   question that is not moving is refused: the old answer is kept rather than
   silently dropped. */
function migrateQuestionAnswers(moves) {
  if (!interviewState || !interviewState.answers || !moves.length) return false;

  let renames = moves.filter((move) => move.oldId && move.oldId !== move.question.id);
  if (!renames.length) return false;

  const movingOldIds = new Set(renames.map((move) => move.oldId));
  renames = renames.filter((move) => !interviewState.answers[move.question.id] || movingOldIds.has(move.question.id));
  if (!renames.length) return false;

  const staged = renames.map((move) => [move.question.id, interviewState.answers[move.oldId]]);
  renames.forEach((move) => {
    delete interviewState.answers[move.oldId];
  });

  let changed = false;
  staged.forEach(([newId, entry]) => {
    if (!entry || interviewState.answers[newId]) return;
    interviewState.answers[newId] = entry;
    changed = true;
  });

  if (changed) scheduleSaveInterviewState();
  return changed;
}

/* Normalize once the user leaves an id field, or before the questionnaire is
   used/exported. Returns true when something had to be repaired. */
function finalizeEditorIds() {
  const moves = captureQuestionIdMoves();
  const normalized = normalizeEditorIds();
  const migrated = migrateQuestionAnswers(moves);

  if (!normalized && !migrated) {
    /* A valid rename changes no state, but its badge still needs refreshing. */
    syncEditorIdFields();
    return false;
  }

  syncEditorIdFields();
  persistState();
  renderPreview();
  setEditorStatus(migrated && !normalized
    ? 'Identifier updated. The recorded answer moved with it.'
    : 'Identifiers normalized: they must be unique and use letters, digits, "-" or "_".');
  return true;
}

function bindDynamicEditorEvents() {
  const sectionsList = document.getElementById('sectionsList');
  if (!sectionsList || !editorState) return;

  sectionsList.querySelectorAll('[data-field]').forEach((input) => {
    const isIdField = input.dataset.field === 'section-id' || input.dataset.field === 'question-id';
    /* IDs are keyed by recorded answers, so remember the value the field had
       before the user started typing. `input` updates the state on every
       keystroke; by the time `change` fires, the old id would be gone. */
    const readCurrentId = () => {
      const section = editorState.sections[Number(input.dataset.section)];
      if (!section) return '';
      if (input.dataset.question === undefined) return section.id;
      const question = section.questions[Number(input.dataset.question)];
      return question ? question.id : '';
    };

    if (isIdField) {
      input.dataset.stableId = readCurrentId();
      input.addEventListener('focus', () => {
        input.dataset.stableId = readCurrentId();
      });
    }

    input.addEventListener('input', (event) => {
      const field = event.target.dataset.field;
      const sIndex = Number(event.target.dataset.section);
      const qIndex = event.target.dataset.question !== undefined ? Number(event.target.dataset.question) : null;
      const value = event.target.value;
      const section = editorState.sections[sIndex];

      if (!section) return;

      if (field === 'section-title') section.title = value;
      if (field === 'section-id') section.id = value;
      if (field === 'section-description') section.description = value;

      const question = qIndex === null ? null : section.questions[qIndex];
      if (question) {
        if (field === 'question-label') question.label = value;
        if (field === 'question-id') question.id = value;
        if (field === 'question-text') question.text = value;
        if (field === 'question-answers') {
          question.expectedAnswer = value.split('\n').map((line) => line.trim()).filter(Boolean);
        }
      }

      persistState();
      renderPreview();
      setEditorStatus('Changes saved.');
    });

    if (isIdField) {
      input.addEventListener('change', () => {
        finalizeEditorIds();
      });
    }
  });

  sectionsList.querySelectorAll('[data-action]').forEach((button) => {
    button.addEventListener('click', () => {
      const action = button.dataset.action;
      const sIndex = Number(button.dataset.section);
      const qIndex = button.dataset.question !== undefined ? Number(button.dataset.question) : null;
      const section = editorState.sections[sIndex];

      if (!section) return;

      if (action === 'delete-section') {
        const total = editorState.sections.reduce((sum, item) => sum + item.questions.length, 0);
        if (!window.confirm('Delete "' + (section.title || 'this section') + '" and its '
          + section.questions.length + ' question(s) (currently ' + total + ' in the questionnaire)?')) {
          return;
        }
        editorState.sections.splice(sIndex, 1);
      }
      if (action.startsWith('move-')) {
        const index = qIndex === null ? sIndex : qIndex;
        const gap = action.endsWith('-up') ? index - 1 : index + 2;
        moveEditorItem(sIndex, qIndex, sIndex, gap);
        return;
      }
      if (action === 'add-question') {
        section.questions.push({
          id: makeUniqueId('q'),
          label: 'New question',
          text: '',
          expectedAnswer: []
        });
      }
      if (action === 'delete-question' && section.questions[qIndex]) {
        if (!window.confirm('Delete "' + (section.questions[qIndex].label || 'this question') + '"?')) {
          return;
        }
        section.questions.splice(qIndex, 1);
      }


      persistState();
      renderSectionsEditor();
      renderPreview();
      setEditorStatus('Structure updated.');
      if (action === 'add-question') {
        document.querySelector('[data-dialog="questionDialog-' + sIndex + '-' + (section.questions.length - 1) + '"]').click();
      } else {
        const sectionIndex = Math.min(sIndex, editorState.sections.length - 1);
        const target = document.querySelector('[data-dialog="sectionDialog-' + sectionIndex + '"]');
        (target || document.getElementById('addSectionBtn')).focus();
      }
    });
  });
}

function renderPreview() {
  const preview = document.getElementById('preview');
  if (!preview || !editorState) return;

  const sectionCount = editorState.sections.length;
  const questionCount = editorState.sections.reduce((sum, section) => sum + section.questions.length, 0);
  const maxScore = editorState.meta.maxScorePerQuestion;
  const totalMax = questionCount * maxScore;
  const levels = normalizeLevels(editorState.grading.globalLevels);

  preview.innerHTML = `
    <div class="list-item">
      <strong>${escapeHtml(editorState.meta.title || 'Untitled')}</strong><br>
      <span class="helper">${escapeHtml(editorState.meta.subtitle || '')}</span>
      <dl class="preview-totals">
        <div><dt>Sections</dt><dd>${sectionCount}</dd></div>
        <div><dt>Questions</dt><dd>${questionCount}</dd></div>
        <div><dt>Max points</dt><dd>${totalMax}</dd></div>
      </dl>
      <p class="helper" style="margin:8px 0 0;">Levels: ${levels.map((level) => escapeHtml(level.label) + ' ≥ ' + level.min + '%').join(' · ')}</p>
    </div>
    ${editorState.sections.map((section) => `
      <div class="list-item">
        <h3 style="margin:0 0 6px 0;">${escapeHtml(section.title || 'Untitled section')}</h3>
        <p class="helper">${escapeHtml(section.description || '')}</p>
        ${section.questions.length ? `
          <ul class="compact-list">
            ${section.questions.map((question) => `
              <li>
                <strong>${escapeHtml(question.label || 'No label')}</strong><br>
                ${escapeHtml(question.text || '')}
              </li>
            `).join('')}
          </ul>
        ` : '<div class="empty">No questions.</div>'}
      </div>
    `).join('')}
  `;
}

function renderEditor() {
  if (!editorState) {
    editorState = emptyState();
  }
  hydrateEditorForm();
}

/* ------------------------------------------------------------------ */
/* Loading, creating, exporting                                        */
/* ------------------------------------------------------------------ */

function loadQuestionnaireFromObject(data, filename = '') {
  if (!canReplaceAnswers('Loading a different questionnaire.')) return false;

  discardAnswers();
  editorState = normalizeQuestionnaire(data);
  currentQuestionnaireFileName = filename || currentQuestionnaireFileName || '';
  persistState();
  buildInterviewUI(editorState);
  interviewDirty = false;
  renderEditor();
  setLoadStatus(currentQuestionnaireFileName || 'Questionnaire loaded');
  setEditorStatus('Questionnaire loaded.');
  return true;
}

function newQuestionnaire() {
  if (!canReplaceAnswers('Starting a new questionnaire.')) return;

  discardAnswers();
  editorState = emptyState();
  currentQuestionnaireFileName = '';
  persistState();
  buildInterviewUI(editorState);
  interviewDirty = false;
  renderEditor();
  setEditorStatus('New questionnaire created.');
  setLoadStatus('New questionnaire');
}

function readQuestionnaireFile(file) {
  return file.text()
    .then((text) => {
      loadQuestionnaireFromObject(JSON.parse(text), file.name || '');
    })
    .catch((error) => {
      setLoadStatus('Unable to load: ' + error.message, true);
      setEditorStatus('Unable to load: ' + error.message, true);
    });
}

function onInterviewFileSelected() {
  const fileInput = document.getElementById('configFileInput');
  const file = fileInput && fileInput.files ? fileInput.files[0] : null;

  if (!file) {
    setLoadStatus('Select a questionnaire file first.');
    return;
  }

  /* Reset the input so selecting the same file again still fires `change`. */
  fileInput.value = '';
  readQuestionnaireFile(file);
}

/* Rebuilds the scorecard from the in-memory questionnaire. Answers are kept
   only if the user explicitly agrees to drop them. */
function refreshInterviewView() {
  if (!editorState) {
    setLoadStatus('Select a questionnaire file first.');
    return;
  }

  if (!canReplaceAnswers('Rebuilding the scorecard.')) return;

  discardAnswers({ keepMeta: true });
  buildInterviewUI(editorState);
  interviewDirty = false;
  setLoadStatus(currentQuestionnaireFileName || 'Scorecard rebuilt');
}

function loadSelectedEditorFile() {
  const fileInput = document.getElementById('fileInput');
  const file = fileInput && fileInput.files ? fileInput.files[0] : null;

  if (!file) {
    setEditorStatus('Select a file before loading.', true);
    return;
  }

  /* Same-file reselection must fire again after a failed or cancelled load. */
  fileInput.value = '';
  readQuestionnaireFile(file);
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || 'download';
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  /* Revoking synchronously can cancel the download in some browsers. */
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeFilenamePart(value) {
  return toText(value).trim()
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function interviewExportBaseName() {
  const candidate = safeFilenamePart(interviewState && interviewState.candidate);
  const date = safeFilenamePart(interviewState && interviewState.date) || localIsoDate();
  return 'interview-recap' + (candidate ? '-' + candidate : '') + '-' + date;
}

function exportQuestionnaire() {
  try {
    syncEditorMeta();
    finalizeEditorIds();
    const blob = new Blob([JSON.stringify(editorState, null, 2)], { type: 'application/json' });
    triggerDownload(blob, currentQuestionnaireFileName || 'questionnaire.json');
    setEditorStatus('Questionnaire exported.');
  } catch (error) {
    setEditorStatus('Unable to export: ' + error.message, true);
  }
}

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */

function setupApp() {
  setupEditorReordering(document.getElementById('sectionsList'));
  setupPreferences();
  const openEditorBtn = document.getElementById('openEditorBtn');
  const backToInterviewBtn = document.getElementById('backToInterviewBtn');
  const loadBtn = document.getElementById('loadConfigBtn');
  const configFileInput = document.getElementById('configFileInput');
  const editorFileInput = document.getElementById('fileInput');
  const newQuestionnaireBtn = document.getElementById('newQuestionnaireBtn');
  const exportBtn = document.getElementById('exportBtn');
  const addSectionBtn = document.getElementById('addSectionBtn');
  const addGlobalLevelBtn = document.getElementById('addGlobalLevelBtn');
  const titleInput = document.getElementById('titleInput');
  const subtitleInput = document.getElementById('subtitleInput');
  const maxScoreInput = document.getElementById('maxScoreInput');

  if (openEditorBtn) {
    openEditorBtn.addEventListener('click', () => {
      flushInterviewState();
      persistState();
      showView('editor');
    });
  }

  if (backToInterviewBtn) {
    backToInterviewBtn.addEventListener('click', () => {
      syncEditorMeta();
      finalizeEditorIds();
      flushInterviewState();
      showView('interview');
    });
  }

  if (loadBtn) {
    loadBtn.addEventListener('click', refreshInterviewView);
  }

  if (configFileInput) {
    configFileInput.addEventListener('change', onInterviewFileSelected);
  }

  if (editorFileInput) {
    editorFileInput.addEventListener('change', loadSelectedEditorFile);
  }

  if (newQuestionnaireBtn) {
    newQuestionnaireBtn.addEventListener('click', newQuestionnaire);
  }

  if (exportBtn) {
    exportBtn.addEventListener('click', exportQuestionnaire);
  }

  if (addSectionBtn) {
    addSectionBtn.addEventListener('click', () => {
      if (!editorState) editorState = emptyState();
      editorState.sections.push({
        id: makeUniqueId('section'),
        title: 'New section',
        description: '',
        questions: []
      });
      persistState();
      renderSectionsEditor();
      renderPreview();
      setEditorStatus('Section added.');
      document.querySelector('[data-dialog="sectionDialog-' + (editorState.sections.length - 1) + '"]').click();
    });
  }

  if (addGlobalLevelBtn) {
    addGlobalLevelBtn.addEventListener('click', () => {
      if (!editorState) editorState = emptyState();
      editorState.grading.globalLevels = normalizeLevels(editorState.grading.globalLevels);
      editorState.grading.globalLevels.push({
        min: nextAvailableLevelMin(editorState.grading.globalLevels),
        label: 'New level'
      });
      editorState.grading.globalLevels = normalizeLevels(editorState.grading.globalLevels);
      persistState();
      renderGlobalLevelsEditor();
      renderPreview();
      setEditorStatus('Level added.');
    });
  }

  if (titleInput) {
    titleInput.addEventListener('input', syncEditorMeta);
  }

  if (subtitleInput) {
    subtitleInput.addEventListener('input', syncEditorMeta);
  }

  if (maxScoreInput) {
    maxScoreInput.addEventListener('change', syncEditorMeta);
  }

  window.addEventListener('beforeunload', flushInterviewState);

  interviewState = loadInterviewState();
  const persistedEditorState = loadPersistedState();
  editorState = persistedEditorState || emptyState();
  /* Only build the scorecard on boot when there is a saved questionnaire.
     Otherwise the "Waiting" card stays visible until the user loads or edits. */
  interviewDirty = Boolean(persistedEditorState);

  showView('interview');
  setLoadStatus(currentQuestionnaireFileName || (editorState.sections.length ? 'Questionnaire ready' : 'Select a questionnaire file.'));
}

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', setupApp);
}

/* The browser loads this file as a classic script. Node only needs the pure
   helpers for the test suite, so the export block is optional and the DOM boot
   above is skipped there. */
if (typeof module === 'object' && module.exports) {
  module.exports = {
    STORAGE_KEYS,
    MAX_SCORE_LIMIT,
    DEFAULT_MAX_SCORE,
    DEFAULT_LEVELS,
    escapeHtml,
    toText,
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
  };
}
