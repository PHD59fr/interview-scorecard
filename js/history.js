/* Saved interviews.

   The active interview stays in localStorage so boot remains synchronous;
   the archive lives in IndexedDB, which has a much larger quota. The archive
   is optional: when IndexedDB is unavailable (some file:// contexts, private
   modes) the dialog explains it and JSON export/import still works. */

const HISTORY_DB_NAME = 'interview-scorecard';
const HISTORY_DB_VERSION = 1;
const HISTORY_STORE = 'interviews';

let historySnapshots = new Map();
let historyDbPromise = null;
let historyListRequest = 0;

function openHistoryDb() {
  if (historyDbPromise) return historyDbPromise;

  historyDbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable'));
      return;
    }
    /* Some file:// contexts leave indexedDB.open() pending forever instead of
       firing an error, so the dialog gets a bounded wait. */
    const timer = setTimeout(() => reject(new Error('IndexedDB did not respond')), 3000);
    const request = indexedDB.open(HISTORY_DB_NAME, HISTORY_DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(HISTORY_STORE)) {
        db.createObjectStore(HISTORY_STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => {
      clearTimeout(timer);
      resolve(request.result);
    };
    request.onerror = () => {
      clearTimeout(timer);
      reject(request.error || new Error('IndexedDB could not be opened'));
    };
    request.onblocked = () => {
      clearTimeout(timer);
      reject(new Error('IndexedDB is blocked'));
    };
  }).catch((error) => {
    historyDbPromise = null;
    throw error;
  });

  return historyDbPromise;
}

function historyRequest(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function historyStore(mode, action) {
  const db = await openHistoryDb();
  const transaction = db.transaction(HISTORY_STORE, mode);
  const completed = new Promise((resolve, reject) => {
    transaction.oncomplete = resolve;
    transaction.onabort = () => reject(transaction.error || new Error('Transaction aborted'));
    transaction.onerror = () => reject(transaction.error || new Error('Transaction failed'));
  });
  const store = transaction.objectStore(HISTORY_STORE);
  const [result] = await Promise.all([action(store), completed]);
  return result;
}

function listHistorySnapshots() {
  return historyStore('readonly', (store) => historyRequest(store.getAll()))
    .then((snapshots) => snapshots.sort((a, b) => String(b.savedAt).localeCompare(String(a.savedAt))));
}

function putHistorySnapshot(snapshot) {
  return historyStore('readwrite', (store) => historyRequest(store.put(snapshot)));
}

function removeHistorySnapshot(id) {
  return historyStore('readwrite', (store) => historyRequest(store.delete(id)));
}

function newSnapshotId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return 'snapshot-' + Date.now() + '-' + Math.random().toString(16).slice(2);
}

function setHistoryStatus(message, isError = false) {
  const status = document.getElementById('historyStatus');
  if (!status) return;
  status.textContent = message || '';
  status.classList.toggle('is-error', Boolean(isError));
}

function snapshotName() {
  const input = document.getElementById('historyName');
  const typed = input ? input.value.trim() : '';
  if (typed) return typed;
  const title = editorState?.meta?.title || '';
  const date = formatInterviewDate(interviewState?.date || localIsoDate(), preferences.dateFormat);
  return (title || t('Interview')) + ' · ' + date;
}

function normalizeImportedInterview(raw) {
  const base = emptyInterviewState();
  if (!raw || typeof raw !== 'object') return base;
  return {
    answers: Object.assign(Object.create(null), raw.answers && typeof raw.answers === 'object' && !Array.isArray(raw.answers) ? raw.answers : {}),
    candidate: toText(raw.candidate),
    interviewer: toText(raw.interviewer),
    date: typeof raw.date === 'string' ? raw.date : base.date,
    csvDelimiter: raw.csvDelimiter === ',' ? ',' : ';'
  };
}

function exportInterviewData(payload) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  /* The suffix keeps a backup apart from the JSON summary of the same interview. */
  triggerDownload(blob, exportBaseName(payload.questionnaire, payload.interview) + '_backup.json');
}

function currentInterviewPayload() {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    filename: currentQuestionnaireFileName,
    questionnaire: editorState,
    interview: interviewState
  };
}

function applyImportedPayload(payload) {
  if (!payload || typeof payload !== 'object' || !payload.questionnaire || typeof payload.questionnaire !== 'object'
    || Array.isArray(payload.questionnaire) || !Array.isArray(payload.questionnaire.sections)
    || !payload.interview || typeof payload.interview !== 'object' || Array.isArray(payload.interview)) {
    throw new Error(t('The file is not a valid interview export.'));
  }

  const normalized = normalizeQuestionnaire(payload.questionnaire);
  discardAnswers();
  editorState = normalized;
  currentQuestionnaireFileName = toText(payload.filename);
  interviewState = normalizeImportedInterview(payload.interview);
  persistState();
  markQuestionnaireClean();
  saveInterviewState();
  buildInterviewUI(editorState);
  interviewDirty = false;
  renderEditor();
  resetEditorHistory();
}

async function renderHistoryList() {
  const list = document.getElementById('historyList');
  if (!list) return;

  const request = ++historyListRequest;
  const showListMessage = (message) => {
    const item = document.createElement('li');
    item.className = 'history-empty';
    item.textContent = message;
    list.replaceChildren(item);
  };
  if (!list.hasChildNodes()) showListMessage(t('Loading saved interviews…'));

  let snapshots = [];
  try {
    snapshots = await listHistorySnapshots();
  } catch (error) {
    console.warn(error);
    if (request === historyListRequest) {
      historySnapshots.clear();
      showListMessage(t('Saved interviews are unavailable in this browser.'));
    }
    return;
  }

  if (request !== historyListRequest) return;
  historySnapshots = new Map(snapshots.map((snapshot) => [snapshot.id, snapshot]));
  if (!snapshots.length) {
    showListMessage(t('No saved interviews yet.'));
    return;
  }

  list.replaceChildren(...snapshots.map((snapshot) => {
    const item = document.createElement('li');
    item.className = 'history-entry';
    const savedAt = formatInterviewDate(localIsoDate(new Date(snapshot.savedAt)), preferences.dateFormat);
    item.innerHTML = `
      <span class="history-meta">
        <strong>${escapeHtml(snapshot.name)}</strong>
        <small>${escapeHtml(t('Saved {date}', { date: savedAt }))}</small>
      </span>
      <span class="history-actions">
        <button type="button" data-history-load="${escapeHtml(snapshot.id)}">${t('Load')}</button>
        <button type="button" data-history-export="${escapeHtml(snapshot.id)}">${t('Export')}</button>
        <button type="button" data-history-delete="${escapeHtml(snapshot.id)}">${t('Delete')}</button>
      </span>
    `;
    return item;
  }));
}

/* Resolves with "replace", "keep", or anything else to give up (Escape). */
function askAboutExisting(name) {
  const dialog = document.getElementById('replaceHistoryDialog');
  document.getElementById('replaceHistoryMessage').textContent = t('“{name}” is already saved.', { name });
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue), { once: true });
  });
}

function setupHistoryDialog() {
  const openBtn = document.getElementById('openHistoryBtn');
  const dialog = document.getElementById('historyDialog');
  const saveForm = document.getElementById('historySaveForm');
  const saveBtn = document.getElementById('saveHistoryBtn');
  const exportBtn = document.getElementById('exportStateBtn');
  const importInput = document.getElementById('importStateInput');
  const list = document.getElementById('historyList');

  if (!openBtn || !dialog) return;

  openBtn.addEventListener('click', () => {
    setHistoryStatus('');
    const nameInput = document.getElementById('historyName');
    if (nameInput) {
      nameInput.value = '';
      nameInput.placeholder = snapshotName();
    }
    renderHistoryList();
    dialog.showModal();
  });

  if (saveForm && saveBtn) {
    saveForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (saveBtn.disabled) return;
      saveBtn.disabled = true;
      const snapshot = {
        id: newSnapshotId(),
        name: snapshotName(),
        savedAt: new Date().toISOString(),
        filename: currentQuestionnaireFileName,
        questionnaire: editorState,
        interview: interviewState
      };
      try {
        const existing = (await listHistorySnapshots()).find((entry) => entry.name === snapshot.name
          && entry.interview?.candidate === snapshot.interview.candidate
          && entry.interview?.date === snapshot.interview.date);
        if (existing) {
          const choice = await askAboutExisting(existing.name);
          if (choice === 'replace') snapshot.id = existing.id;
          else if (choice !== 'keep') return;
        }
        await putHistorySnapshot(snapshot);
        markQuestionnaireClean();
        setHistoryStatus(t('Interview saved.'));
        await renderHistoryList();
      } catch (error) {
        setHistoryStatus(t('Unable to save the interview: {error}', { error: error.message }), true);
      } finally {
        saveBtn.disabled = false;
      }
    });
  }

  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      exportInterviewData(currentInterviewPayload());
      markQuestionnaireClean();
      setHistoryStatus(t('Data exported.'));
    });
  }

  if (importInput) {
    importInput.addEventListener('change', async () => {
      const file = importInput.files && importInput.files[0];
      importInput.value = '';
      if (!file) return;
      try {
        const payload = JSON.parse(await file.text());
        if (!canReplaceQuestionnaire(t('Loading a different questionnaire.'))) return;
        applyImportedPayload(payload);
        setHistoryStatus(t('Data imported.'));
      } catch (error) {
        setHistoryStatus(t('Unable to load: {error}', { error: error.message }), true);
      }
    });
  }

  if (list) {
    list.addEventListener('click', async (event) => {
      const loadButton = event.target.closest('[data-history-load]');
      const exportButton = event.target.closest('[data-history-export]');
      const deleteButton = event.target.closest('[data-history-delete]');
      if (!loadButton && !exportButton && !deleteButton) return;

      const id = (loadButton || exportButton || deleteButton).dataset[
        loadButton ? 'historyLoad' : exportButton ? 'historyExport' : 'historyDelete'
      ];
      const snapshot = historySnapshots.get(id);
      if (!snapshot) return;

      if (loadButton) {
        if (!window.confirm(t('Load “{name}”? Recorded answers in the current interview will be replaced.', { name: snapshot.name }))) return;
        if (!canDiscardQuestionnaireEdits()) return;
        try {
          applyImportedPayload({ questionnaire: snapshot.questionnaire, interview: snapshot.interview, filename: snapshot.filename });
          setHistoryStatus(t('Interview loaded.'));
          dialog.close();
        } catch (error) {
          setHistoryStatus(t('Unable to load: {error}', { error: error.message }), true);
        }
      }

      if (exportButton) {
        exportInterviewData({ version: 1, exportedAt: new Date().toISOString(), ...snapshot });
      }

      if (deleteButton) {
        if (!window.confirm(t('Delete “{name}” from saved interviews?', { name: snapshot.name }))) return;
        try {
          await removeHistorySnapshot(id);
          setHistoryStatus(t('Interview deleted.'));
          await renderHistoryList();
          if (dialog.open && document.activeElement === document.body) {
            (list.querySelector('[data-history-load]') || document.getElementById('closeHistoryBtn')).focus();
          }
        } catch (error) {
          setHistoryStatus(t('Unable to save the interview: {error}', { error: error.message }), true);
        }
      }
    });
  }
}
