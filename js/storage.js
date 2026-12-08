const STORAGE_KEYS = {
  config: 'app.interview.config',
  filename: 'app.interview.filename',
  answers: 'app.interview.answers',
  preferences: 'app.interview.preferences',
  baseline: 'app.interview.baseline'
};

const DEFAULT_PREFERENCES = {
  theme: 'dark',
  language: 'en',
  dateFormat: 'DD-MM-YYYY',
  csvDelimiter: ''
};

function defaultPreferences() {
  return {
    theme: typeof window !== 'undefined' && window.matchMedia
      && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : DEFAULT_PREFERENCES.theme,
    language: typeof navigator !== 'undefined' && /^fr/i.test(navigator.language || '')
      ? 'fr' : DEFAULT_PREFERENCES.language,
    dateFormat: DEFAULT_PREFERENCES.dateFormat,
    csvDelimiter: DEFAULT_PREFERENCES.csvDelimiter
  };
}

let preferences = defaultPreferences();
let editorState = null;
let currentQuestionnaireFileName = '';
let interviewState = null;
/* Starts clean: on a first visit we keep the "Waiting" card instead of
   replacing it with an empty scorecard. Loading or editing sets it to true. */
let interviewDirty = false;
let saveTimer = null;
let persistTimer = null;
let previewTimer = null;
let questionnaireBaseline = '';

/* ------------------------------------------------------------------ */
/* Storage                                                             */
/* ------------------------------------------------------------------ */

function showStorageWarning() {
  const warning = document.getElementById('storageWarning');
  if (warning) warning.hidden = false;
}

function hideStorageWarning() {
  const warning = document.getElementById('storageWarning');
  if (warning) warning.hidden = true;
}

function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch (e) {
    console.warn('localStorage read failed for ' + key, e);
    showStorageWarning();
    return null;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (e) {
    console.warn('localStorage write failed for ' + key, e);
    showStorageWarning();
    return false;
  }
}

function setupPreferences() {
  const button = document.getElementById('openPreferencesBtn');
  const dialog = document.getElementById('preferencesDialog');
  const themeInput = document.getElementById('themePreference');
  const languageInput = document.getElementById('languagePreference');
  const dateInput = document.getElementById('dateFormatPreference');
  const csvInput = document.getElementById('csvSeparatorPreference');
  const status = document.getElementById('preferencesStatus');
  const dismissWarning = document.getElementById('dismissStorageWarning');

  if (dismissWarning) {
    dismissWarning.addEventListener('click', hideStorageWarning);
  }

  try {
    const stored = readStorage(STORAGE_KEYS.preferences);
    const saved = stored ? JSON.parse(stored) : null;
    const defaults = defaultPreferences();
    preferences = {
      theme: saved?.theme === 'light' || saved?.theme === 'dark' ? saved.theme : defaults.theme,
      language: normalizeLanguage(saved?.language || defaults.language),
      dateFormat: saved?.dateFormat === 'YYYY-MM-DD' ? 'YYYY-MM-DD' : DEFAULT_PREFERENCES.dateFormat,
      csvDelimiter: saved?.csvDelimiter === ',' || saved?.csvDelimiter === ';' ? saved.csvDelimiter : ''
    };
  } catch {
    preferences = defaultPreferences();
  }

  themeInput.value = preferences.theme;
  languageInput.value = preferences.language;
  dateInput.value = preferences.dateFormat;
  csvInput.value = preferences.csvDelimiter;
  applyPreferences();

  if (!button || !dialog) return;
  button.addEventListener('click', () => dialog.showModal());
  dialog.addEventListener('change', () => {
    const previous = preferences;
    preferences = {
      theme: themeInput.value === 'light' ? 'light' : 'dark',
      language: normalizeLanguage(languageInput.value),
      dateFormat: dateInput.value === 'YYYY-MM-DD' ? 'YYYY-MM-DD' : 'DD-MM-YYYY',
      csvDelimiter: csvInput.value === ',' || csvInput.value === ';' ? csvInput.value : ''
    };
    applyPreferences();
    if (preferences.dateFormat !== previous.dateFormat) refreshInterviewDateField();
    if (preferences.theme !== previous.theme) {
      document.getElementById('questionnaire')?.dispatchEvent(new Event('themechange'));
    }
    if (preferences.language !== previous.language) {
      document.dispatchEvent(new Event('languagechange'));
    }
    const saved = savePreferences();
    status.textContent = saved ? '' : t('Browser storage is unavailable. These settings apply until you leave the page.');
  });
}

function savePreferences() {
  return writeStorage(STORAGE_KEYS.preferences, JSON.stringify(preferences));
}

function applyPreferences() {
  setLanguage(preferences.language);
  document.documentElement.lang = preferences.language;
  document.documentElement.dataset.theme = preferences.theme;
  document.documentElement.dataset.dateFormat = preferences.dateFormat;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) {
    const background = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    if (background) themeColor.content = background;
  }
  applyI18n();
}

function refreshInterviewDateField() {
  const input = document.getElementById('interviewDateInput');
  if (!input || !interviewState) return;
  input.value = formatInterviewDate(interviewState.date, preferences.dateFormat);
  input.placeholder = preferences.dateFormat;
  setInterviewDateError(input, false);
}

function setInterviewDateError(input, invalid) {
  if (invalid) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
  const error = document.getElementById('interviewDateError');
  if (error) {
    error.textContent = invalid ? t('Enter a valid date in {format} format.', { format: preferences.dateFormat }) : '';
  }
}

function persistState() {
  if (!editorState) return false;
  const savedConfig = writeStorage(STORAGE_KEYS.config, JSON.stringify(editorState));
  const savedName = writeStorage(STORAGE_KEYS.filename, currentQuestionnaireFileName || '');
  /* The questionnaire changed, so the rendered scorecard is stale. */
  interviewDirty = true;
  updateHistoryButtons();
  return savedConfig && savedName;
}

/* The editor saves on every keystroke; debouncing keeps large questionnaires
   responsive while still marking the scorecard as stale immediately. */
function schedulePersistState() {
  if (!editorState) return;
  interviewDirty = true;
  updateHistoryButtons();
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    persistTimer = null;
    persistState();
  }, 250);
}

function flushPersistState() {
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
    persistState();
  }
}

function schedulePreview() {
  if (previewTimer) clearTimeout(previewTimer);
  previewTimer = setTimeout(() => {
    previewTimer = null;
    renderPreview();
  }, 150);
}

function flushPreview() {
  if (previewTimer) {
    clearTimeout(previewTimer);
    previewTimer = null;
    renderPreview();
  }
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

function loadInterviewState() {
  const base = emptyInterviewState();
  const stored = readStorage(STORAGE_KEYS.answers);
  if (!stored) return base;

  try {
    const parsed = JSON.parse(stored);
    if (!parsed || typeof parsed !== 'object') return base;
    return {
      answers: parsed.answers && typeof parsed.answers === 'object' && !Array.isArray(parsed.answers)
        ? Object.assign(Object.create(null), parsed.answers)
        : Object.create(null),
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

function setSaveStatus(state) {
  const status = document.getElementById('saveStatus');
  if (!status) return;
  status.dataset.state = state;
  status.textContent = state === 'saving' ? t('Saving…') : state === 'error' ? t('Not saved') : t('Saved');
}

function saveInterviewState() {
  if (!interviewState) return false;
  const saved = writeStorage(STORAGE_KEYS.answers, JSON.stringify(interviewState));
  setSaveStatus(saved ? 'saved' : 'error');
  return saved;
}

function scheduleSaveInterviewState() {
  setSaveStatus('saving');
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    saveInterviewState();
  }, 250);
}

/* Called before any rebuild so a pending debounce can't lose the last keystrokes.
   Writes only when something is pending: an idle tab closing must not overwrite
   what another tab has saved since. */
function flushInterviewState() {
  if (!saveTimer) return;
  clearTimeout(saveTimer);
  saveTimer = null;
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
  questionFilter = 'all';
  saveInterviewState();
}

function isRecordedAnswer(entry) {
  if (!entry || typeof entry !== 'object') return false;
  const scored = entry.score !== null && entry.score !== undefined;
  return scored || entry.na === true || toText(entry.notes).trim() !== '';
}

function countAnswers() {
  if (!interviewState || !interviewState.answers) return 0;
  return Object.values(interviewState.answers).filter(isRecordedAnswer).length;
}

function canReplaceAnswers(reason) {
  const answered = countAnswers();
  if (answered === 0) return true;

  return window.confirm(
    t('{count} answered question(s) are recorded.', { count: answered }) + '\n\n' +
    reason + '\n\n' + t('Recorded answers will be cleared. Continue?')
  );
}

function questionnaireFingerprint(questionnaire) {
  return JSON.stringify(normalizeQuestionnaire(questionnaire));
}

/* Called whenever the questionnaire exists somewhere else: just loaded from a
   source, or just exported. */
function markQuestionnaireClean() {
  questionnaireBaseline = questionnaireFingerprint(editorState);
  writeStorage(STORAGE_KEYS.baseline, questionnaireBaseline);
}

function hasUnexportedChanges() {
  if (!editorState) return false;
  const current = questionnaireFingerprint(editorState);
  return current !== questionnaireBaseline && current !== questionnaireFingerprint(emptyState());
}

function canDiscardQuestionnaireEdits() {
  return !hasUnexportedChanges()
    || window.confirm(t('The current questionnaire has changes that were not exported. They will be lost. Continue?'));
}

/* With recorded answers, canReplaceAnswers already asks. */
function canClearNames() {
  if (countAnswers() || !(interviewState?.candidate || interviewState?.interviewer)) return true;
  return window.confirm(t('The candidate and interviewer names will be cleared. Continue?'));
}

function canReplaceQuestionnaire(reason) {
  return canDiscardQuestionnaireEdits() && canClearNames() && canReplaceAnswers(reason);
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

function clearLocalData() {
  if (saveTimer) clearTimeout(saveTimer);
  if (persistTimer) clearTimeout(persistTimer);
  if (previewTimer) clearTimeout(previewTimer);
  saveTimer = persistTimer = previewTimer = null;
  Object.values(STORAGE_KEYS).forEach((key) => {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.warn('localStorage remove failed for ' + key, e);
    }
  });
  editorState = emptyState();
  currentQuestionnaireFileName = '';
  questionnaireBaseline = '';
  interviewState = emptyInterviewState();
  interviewDirty = false;
  preferences = defaultPreferences();
  document.getElementById('themePreference').value = preferences.theme;
  document.getElementById('languagePreference').value = preferences.language;
  document.getElementById('dateFormatPreference').value = preferences.dateFormat;
  document.getElementById('csvSeparatorPreference').value = preferences.csvDelimiter;
  applyPreferences();
}

/* ------------------------------------------------------------------ */
/* Status helpers                                                      */
/* ------------------------------------------------------------------ */

function setLoadStatus(message, isError = false) {
  const el = document.getElementById('loadStatus');
  if (!el) return;
  el.textContent = message || '';
  el.classList.toggle('is-error', Boolean(isError));
}

function setEditorStatus(message, isError = false) {
  const statusBox = document.getElementById('editorStatus');
  if (!statusBox) return;
  const nextMessage = message || '';
  /* The editor saves on every keystroke. Rewriting the same announcement
     would make an aria-live status region noisy for screen-reader users. */
  if (statusBox.textContent !== nextMessage) statusBox.textContent = nextMessage;
  statusBox.classList.toggle('is-error', Boolean(isError));
}
