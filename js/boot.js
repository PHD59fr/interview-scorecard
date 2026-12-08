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
    flushPersistState();
    flushPreview();
    interviewView.classList.add('hidden');
    editorView.classList.remove('hidden');
    if (openEditorBtn) openEditorBtn.classList.add('hidden');
    if (backToInterviewBtn) backToInterviewBtn.classList.remove('hidden');
    renderEditor();
    return;
  }

  flushPersistState();
  flushPreview();
  interviewView.classList.remove('hidden');
  editorView.classList.add('hidden');
  if (openEditorBtn) openEditorBtn.classList.remove('hidden');
  if (backToInterviewBtn) backToInterviewBtn.classList.add('hidden');

  /* Rebuild only when the questionnaire actually changed: the DOM (and the
     unsaved notes still inside it) survives a simple view switch. */
  if (editorState && interviewDirty) {
    buildInterviewUI(editorState);
    interviewDirty = false;
  }
}

/* ------------------------------------------------------------------ */
/* Loading, creating, exporting                                        */
/* ------------------------------------------------------------------ */

function loadQuestionnaireFromObject(data, filename = '') {
  if (!canReplaceQuestionnaire(t('Loading a different questionnaire.'))) return false;

  discardAnswers();
  editorState = normalizeQuestionnaire(data);
  currentQuestionnaireFileName = filename || currentQuestionnaireFileName || '';
  persistState();
  markQuestionnaireClean();
  buildInterviewUI(editorState);
  interviewDirty = false;
  renderEditor();
  resetEditorHistory();
  setLoadStatus(currentQuestionnaireFileName || t('Questionnaire loaded'));
  setEditorStatus(t('Questionnaire loaded.'));
  return true;
}

function newQuestionnaire() {
  if (!canReplaceQuestionnaire(t('Starting a new questionnaire.'))) return;

  discardAnswers();
  editorState = emptyState();
  currentQuestionnaireFileName = '';
  persistState();
  buildInterviewUI(editorState);
  interviewDirty = false;
  renderEditor();
  resetEditorHistory();
  setEditorStatus(t('New questionnaire created.'));
  setLoadStatus(t('New questionnaire'));
}

function readQuestionnaireFile(file) {
  return file.text()
    .then((text) => {
      const data = JSON.parse(text);
      if (!Array.isArray(data?.sections)) throw new Error(t('The file is not a questionnaire.'));
      loadQuestionnaireFromObject(data, file.name || '');
    })
    .catch((error) => {
      setLoadStatus(t('Unable to load: {error}', { error: error.message }), true);
      setEditorStatus(t('Unable to load: {error}', { error: error.message }), true);
    });
}

function onInterviewFileSelected() {
  const fileInput = document.getElementById('configFileInput');
  const file = fileInput && fileInput.files ? fileInput.files[0] : null;

  if (!file) {
    setLoadStatus(t('Select a questionnaire file first.'));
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
    setLoadStatus(t('Select a questionnaire file first.'));
    return;
  }

  if (!canReplaceAnswers(t('Rebuilding the scorecard.'))) return;

  discardAnswers({ keepMeta: true });
  buildInterviewUI(editorState);
  interviewDirty = false;
  setLoadStatus(currentQuestionnaireFileName || t('Scorecard rebuilt'));
}

function loadSelectedEditorFile() {
  const fileInput = document.getElementById('fileInput');
  const file = fileInput && fileInput.files ? fileInput.files[0] : null;

  if (!file) {
    setEditorStatus(t('Select a file before loading.'), true);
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
    .replace(/^[-.]+|-+$/g, '')
    .slice(0, 60);
}

/* Candidate_Questionnaire_Date, without the candidate while it is empty. */
function exportBaseName(questionnaire, interview) {
  return [
    safeFilenamePart(interview?.candidate),
    safeFilenamePart(questionnaire?.meta?.title) || 'interview',
    safeFilenamePart(interview?.date) || localIsoDate()
  ].filter(Boolean).join('_');
}

function interviewExportBaseName() {
  return exportBaseName(editorState, interviewState);
}

function exportQuestionnaire() {
  try {
    flushPersistState();
    flushPreview();
    syncEditorMeta();
    finalizeEditorIds();
    const blob = new Blob([JSON.stringify(editorState, null, 2)], { type: 'application/json' });
    triggerDownload(blob, currentQuestionnaireFileName || 'questionnaire.json');
    markQuestionnaireClean();
    setEditorStatus(t('Questionnaire exported.'));
  } catch (error) {
    setEditorStatus(t('Unable to export: {error}', { error: error.message }), true);
  }
}

function registerServiceWorker() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  if (location.protocol === 'file:') return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((error) => {
      console.warn('Service worker registration failed', error);
    });
  });
}

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */

function setupApp() {
  setupEditorReordering(document.getElementById('sectionsList'));
  setupPreferences();
  if (typeof setupHistoryDialog === 'function') setupHistoryDialog();
  registerServiceWorker();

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
  const undoBtn = document.getElementById('undoBtn');
  const redoBtn = document.getElementById('redoBtn');
  const editorSearch = document.getElementById('editorSearch');
  const editorView = document.getElementById('editorView');
  const clearDataBtn = document.getElementById('clearDataBtn');
  const examplesMenu = document.getElementById('examplesMenu');

  if (examplesMenu) {
    const menuToggle = examplesMenu.querySelector('summary');
    const closeMenu = () => {
      examplesMenu.open = false;
      menuToggle.focus();
    };
    // Close before a dialog opens so its focus returns to the menu toggle.
    examplesMenu.addEventListener('click', (event) => {
      if (event.target.closest('.workspace-menu-actions button')) closeMenu();
    }, true);
    examplesMenu.addEventListener('click', (event) => {
      const button = event.target.closest('[data-example]');
      if (!button) return;
      const filename = button.dataset.example + '.' + preferences.language + '.json';
      const data = EXAMPLE_QUESTIONNAIRES[filename];
      if (!data) return;
      if (loadQuestionnaireFromObject(data, filename)) showView('interview');
      closeMenu();
    });
    document.addEventListener('click', (event) => {
      if (!examplesMenu.contains(event.target)) examplesMenu.open = false;
    });
    examplesMenu.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !examplesMenu.open) return;
      closeMenu();
    });
  }

  if (openEditorBtn) {
    openEditorBtn.addEventListener('click', () => {
      flushInterviewState();
      resetEditorHistory();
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

  if (undoBtn) undoBtn.addEventListener('click', undoEditor);
  if (redoBtn) redoBtn.addEventListener('click', redoEditor);

  document.addEventListener('keydown', (event) => {
    if (!editorView || editorView.classList.contains('hidden')) return;
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z') return;
    if (event.target.matches('input, textarea, select')) return;
    event.preventDefault();
    if (event.shiftKey) redoEditor();
    else undoEditor();
  });

  if (editorSearch) {
    let searchTimer = null;
    editorSearch.addEventListener('input', () => {
      if (searchTimer) clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        searchTimer = null;
        editorSearchTerm = editorSearch.value;
        renderSectionsEditor();
      }, 150);
    });
  }

  if (addSectionBtn) {
    addSectionBtn.addEventListener('click', () => {
      if (!editorState) editorState = emptyState();
      pushEditorHistory();
      clearEditorSearch();
      editorState.sections.push({
        id: makeUniqueId('section'),
        title: t('New section'),
        description: '',
        questions: []
      });
      persistState();
      renderSectionsEditor();
      renderPreview();
      setEditorStatus(t('Section added.'));
      document.querySelector('[data-dialog="sectionDialog-' + (editorState.sections.length - 1) + '"]').click();
    });
  }

  if (addGlobalLevelBtn) {
    addGlobalLevelBtn.addEventListener('click', () => {
      if (!editorState) editorState = emptyState();
      pushEditorHistory();
      editorState.grading.globalLevels = normalizeLevels(editorState.grading.globalLevels);
      editorState.grading.globalLevels.push({
        min: nextAvailableLevelMin(editorState.grading.globalLevels),
        label: t('New level')
      });
      editorState.grading.globalLevels = normalizeLevels(editorState.grading.globalLevels);
      persistState();
      renderGlobalLevelsEditor();
      renderPreview();
      setEditorStatus(t('Level added.'));
    });
  }

  if (titleInput) {
    titleInput.addEventListener('focus', pushEditorHistory);
    titleInput.addEventListener('input', syncEditorMeta);
  }

  if (subtitleInput) {
    subtitleInput.addEventListener('focus', pushEditorHistory);
    subtitleInput.addEventListener('input', syncEditorMeta);
  }

  if (maxScoreInput) {
    maxScoreInput.addEventListener('focus', pushEditorHistory);
    maxScoreInput.addEventListener('change', syncEditorMeta);
  }

  if (clearDataBtn) {
    clearDataBtn.addEventListener('click', () => {
      if (!window.confirm(t('Clear the locally stored questionnaire, answers and preferences?'))) return;
      clearLocalData();
      editorState = emptyState();
      interviewState = emptyInterviewState();
      currentQuestionnaireFileName = '';
      resetEditorHistory();
      const app = document.getElementById('app');
      if (app) {
        app.innerHTML = `<div class="card">
          <h2 data-i18n="Start an interview">${t('Start an interview')}</h2>
          <p data-i18n="Choose a questionnaire file above or create one in the editor.">${t('Choose a questionnaire file above or create one in the editor.')}</p>
        </div>`;
      }
      renderEditor();
      setLoadStatus(t('Select a questionnaire file.'));
      setEditorStatus(t('Local data cleared.'));
      hideStorageWarning();
    });
  }

  document.addEventListener('languagechange', () => {
    if (editorView && !editorView.classList.contains('hidden')) {
      renderEditor();
      if (document.querySelector('#app .questionnaire-heading')) interviewDirty = true;
    } else if (editorState && editorState.sections.length) {
      buildInterviewUI(editorState);
      interviewDirty = false;
    }
  });

  window.addEventListener('beforeunload', () => {
    flushInterviewState();
    flushPersistState();
  });

  interviewState = loadInterviewState();
  const persistedEditorState = loadPersistedState();
  questionnaireBaseline = readStorage(STORAGE_KEYS.baseline) || '';
  editorState = persistedEditorState || emptyState();
  /* Data saved before the baseline existed: an untouched example is safe to replace. */
  if (!questionnaireBaseline && persistedEditorState) {
    const current = questionnaireFingerprint(editorState);
    if (Object.values(EXAMPLE_QUESTIONNAIRES).some((example) => questionnaireFingerprint(example) === current)) {
      markQuestionnaireClean();
    }
  }
  resetEditorHistory();
  /* Only build the scorecard on boot when there is a saved questionnaire.
     Otherwise the "Waiting" card stays visible until the user loads or edits. */
  interviewDirty = Boolean(persistedEditorState);

  showView('interview');
  setLoadStatus(currentQuestionnaireFileName || (editorState.sections.length ? t('Questionnaire ready') : t('Select a questionnaire file.')));
}

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', setupApp);
}
