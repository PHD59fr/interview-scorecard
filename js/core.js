const MAX_SCORE_LIMIT = 10;
const DEFAULT_MAX_SCORE = 2;
const DEFAULT_LEVELS = [
  { min: 70, label: 'Good' },
  { min: 50, label: 'Average / needs improvement' },
  { min: 0, label: 'Insufficient' }
];
let idCounter = 0;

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
    /* N/A questions are excluded from the denominator: not applicable is not
       the same as unanswered or failed. */
    const scored = items.filter((item) => item.na !== true);
    const max = scored.length * maxScore;
    const score = scored.reduce((sum, item) => sum + (item.points ?? 0), 0);
    const percent = max ? Math.round((score / max) * 100) : null;
    return {
      domain: section.title,
      score,
      max,
      percent,
      level: max && scored.some((item) => item.points !== null && item.points !== undefined) ? getLevel(levels, percent) : null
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
  rows.push(['Overall rate', result.summary.ratio === null ? 'N/A' : result.summary.ratio + '%']);
  rows.push(['Overall level', result.summary.level ?? (result.summary.totalMax ? 'Pending' : 'N/A')]);
  rows.push([]);
  rows.push(['Domain', 'Score', 'Max', 'Percentage', 'Level']);
  result.byDomain.forEach((domain) => {
    rows.push([domain.domain, domain.score, domain.max, domain.max ? domain.percent + '%' : 'N/A', domain.level ?? (domain.max ? 'Pending' : 'N/A')]);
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
function statusClass(score, maxScore, na = false) {
  if (na) return 'status-na';
  return score === null ? 'status-none' : 'status-' + scoreBand(score, maxScore);
}

/* One recap row, kept pure so both the escaping and the status colour are
   covered by the tests. Every field is escaped: all of them can come from a
   questionnaire file or from recruiter notes. */
function recapRow(row) {
  const emptyNotes = row.emptyNotes || 'No notes';
  return `<tr>
        <td>${escapeHtml(row.label)}</td>
        <td>${escapeHtml(row.domain)}</td>
        <td class="status ${escapeHtml(row.statusClass)}">${escapeHtml(row.status)}</td>
        <td>${escapeHtml(row.points)}</td>
        <td>${row.notes ? escapeHtml(row.notes) : '<span class="muted">' + escapeHtml(emptyNotes) + '</span>'}</td>
      </tr>`;
}

/* Composition of the recorded answers for the doughnut, best grade first.
   Unrated questions are kept as their own slice on purpose: a ring that
   silently dropped them would look complete when the interview is not.
   N/A questions get their own slice too, so the ring always sums to the
   number of questions. */
function gradeDistribution(responses, maxScore, labels, options = {}) {
  const counts = new Map();
  let unrated = 0;
  let notApplicable = 0;

  responses.forEach((response) => {
    if (response.na === true) {
      notApplicable += 1;
      return;
    }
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

  if (unrated) slices.push({ name: options.unratedLabel || 'Not rated', count: unrated, band: 'none' });
  if (notApplicable) slices.push({ name: options.naLabel || 'N/A', count: notApplicable, band: 'none' });
  return slices;
}

function emptyInterviewState() {
  return {
    answers: Object.create(null),
    candidate: '',
    interviewer: '',
    date: localIsoDate(),
    csvDelimiter: ';'
  };
}

/* The browser loads this file as a classic script. Node only needs the pure
   helpers for the test suite, so the export block is optional and the DOM boot
   above is skipped there. */
if (typeof module === 'object' && module.exports) {
  module.exports = {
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
