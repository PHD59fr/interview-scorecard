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
/* Undo / redo                                                         */
/* ------------------------------------------------------------------ */

const EDITOR_HISTORY_LIMIT = 50;
let editorHistory = [];
let editorHistoryIndex = -1;

function editorSnapshot() {
  return editorState ? JSON.stringify({ questionnaire: editorState, answers: interviewState?.answers || {} }) : '';
}

function updateHistoryButtons() {
  const undoBtn = document.getElementById('undoBtn');
  const redoBtn = document.getElementById('redoBtn');
  const changed = editorHistoryIndex >= 0 && editorHistory[editorHistoryIndex] !== editorSnapshot();
  if (undoBtn) undoBtn.disabled = editorHistoryIndex <= 0 && !changed;
  if (redoBtn) redoBtn.disabled = changed || editorHistoryIndex >= editorHistory.length - 1;
}

function pushEditorHistory() {
  if (!editorState) return;
  const snapshot = editorSnapshot();
  if (editorHistory[editorHistoryIndex] === snapshot) return;
  editorHistory = editorHistory.slice(0, editorHistoryIndex + 1);
  editorHistory.push(snapshot);
  if (editorHistory.length > EDITOR_HISTORY_LIMIT) editorHistory.shift();
  editorHistoryIndex = editorHistory.length - 1;
  updateHistoryButtons();
}

function resetEditorHistory() {
  editorHistory = editorState ? [editorSnapshot()] : [];
  editorHistoryIndex = editorHistory.length - 1;
  updateHistoryButtons();
}

function restoreEditorHistory(index) {
  if (index < 0 || index >= editorHistory.length) return;
  editorHistoryIndex = index;
  const snapshot = JSON.parse(editorHistory[index]);
  editorState = snapshot.questionnaire;
  if (interviewState) {
    interviewState.answers = Object.assign(Object.create(null), snapshot.answers);
    saveInterviewState();
  }
  persistState();
  hydrateEditorForm();
  updateHistoryButtons();
}

function undoEditor() {
  if (editorHistoryIndex >= 0 && editorHistory[editorHistoryIndex] !== editorSnapshot()) {
    pushEditorHistory();
  }
  if (editorHistoryIndex <= 0) {
    setEditorStatus(t('Nothing to undo.'));
    return;
  }
  restoreEditorHistory(editorHistoryIndex - 1);
  setEditorStatus(t('Undone.'));
}

function redoEditor() {
  if (editorHistoryIndex >= 0 && editorHistory[editorHistoryIndex] !== editorSnapshot()) return;
  if (editorHistoryIndex >= editorHistory.length - 1) {
    setEditorStatus(t('Nothing to redo.'));
    return;
  }
  restoreEditorHistory(editorHistoryIndex + 1);
  setEditorStatus(t('Redone.'));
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
    input.addEventListener('focus', pushEditorHistory);
    input.addEventListener('input', () => {
      const score = input.dataset.scoreLabel;
      editorState.grading.labels[score] = input.value.trim() || defaultLabelFor(Number(score), maxScore);
      schedulePersistState();
      schedulePreview();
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
        <span>${t('Minimum (%)')}</span>
        <input type="number" id="globalLevelMin-${index}" min="0" max="100" step="1" value="${level.min}" data-global-level-min="${index}"${isRequired ? ' disabled' : ''} />
      </label>
      <label for="globalLevelLabel-${index}">
        <span>${t('Label')}</span>
        <input type="text" id="globalLevelLabel-${index}" value="${escapeHtml(level.label)}" data-global-level-label="${index}" />
      </label>
      <button type="button" data-global-level-delete="${index}"${isRequired ? ' disabled title="' + escapeHtml(t('The 0% level is required')) + '"' : ''}>${t('Delete')}</button>
    </div>`;
  }).join('');

  container.querySelectorAll('[data-global-level-min]').forEach((input) => {
    input.addEventListener('focus', pushEditorHistory);
    input.addEventListener('change', () => {
      const index = Number(input.dataset.globalLevelMin);
      const levels = editorState.grading.globalLevels;
      if (!levels[index]) return;
      const min = Math.min(100, Math.max(0, Math.round(Number(input.value))));
      const refused = input.value === '' || levels.some((level, other) => other !== index && level.min === min);
      if (!refused) levels[index].min = min;
      editorState.grading.globalLevels = normalizeLevels(levels);
      persistState();
      renderGlobalLevelsEditor();
      renderPreview();
      setEditorStatus(refused ? t('Each level needs its own minimum percentage.') : t('Changes saved.'), refused);
    });
  });

  container.querySelectorAll('[data-global-level-label]').forEach((input) => {
    input.addEventListener('focus', pushEditorHistory);
    input.addEventListener('input', () => {
      const index = Number(input.dataset.globalLevelLabel);
      const level = editorState.grading.globalLevels[index];
      if (!level) return;
      level.label = input.value;
      schedulePersistState();
      schedulePreview();
      setEditorStatus(t('Changes saved.'));
    });
  });

  container.querySelectorAll('[data-global-level-delete]').forEach((button) => {
    button.addEventListener('click', () => {
      const index = Number(button.dataset.globalLevelDelete);
      const level = editorState.grading.globalLevels[index];
      if (!level || level.min === 0) return;
      pushEditorHistory();
      editorState.grading.globalLevels.splice(index, 1);
      editorState.grading.globalLevels = normalizeLevels(editorState.grading.globalLevels);
      persistState();
      renderGlobalLevelsEditor();
      renderPreview();
      setEditorStatus(t('Level removed.'));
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
  let nextMaxScore = clampMaxScore(maxScoreInput ? maxScoreInput.value : previousMaxScore);
  if (nextMaxScore !== previousMaxScore && !confirmScaleChange()) nextMaxScore = previousMaxScore;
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

  schedulePersistState();
  if (nextMaxScore !== previousMaxScore) renderGradingLabelsEditor();
  schedulePreview();
}

/* Returns false when the interviewer keeps the ratings, and so the old scale.
   Notes and N/A marks do not depend on the scale and are kept. */
function confirmScaleChange() {
  const answers = interviewState?.answers || {};
  const rated = Object.keys(answers).filter((id) => typeof answers[id]?.score === 'number');
  if (!rated.length) return true;
  if (!window.confirm(t('Changing the scale clears {count} recorded rating(s). Notes are kept. Continue?', { count: rated.length }))) {
    return false;
  }
  rated.forEach((id) => {
    answers[id] = { ...answers[id], score: null };
  });
  scheduleSaveInterviewState();
  return true;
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

  pushEditorHistory();
  const [item] = from.splice(index, 1);
  to.splice(destination, 0, item);
  persistState();
  renderSectionsEditor();
  renderPreview();
  const dialogId = isSection ? 'sectionDialog-' + destination : 'questionDialog-' + targetSection + '-' + destination;
  (document.querySelector('[data-dialog="' + dialogId + '"]') || document.getElementById('editorSearch'))?.focus();
  setEditorStatus(isSection ? t('Section moved.') : t('Question moved.'));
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

let editorSearchTerm = '';

function clearEditorSearch() {
  editorSearchTerm = '';
  const input = document.getElementById('editorSearch');
  if (input) input.value = '';
}

function matchesEditorSearch(value) {
  const term = editorSearchTerm.trim().toLowerCase();
  return !term || toText(value).toLowerCase().includes(term);
}

function renderSectionsEditor() {
  const sectionsList = document.getElementById('sectionsList');
  if (!sectionsList || !editorState) return;

  sectionsList.innerHTML = '';
  if (!editorState.sections.length) {
    sectionsList.innerHTML = '<div class="empty">' + t('No sections yet.') + '</div>';
    return;
  }

  let rendered = 0;
  editorState.sections.forEach((section, sIndex) => {
    const sectionMatches = matchesEditorSearch(section.title)
      || matchesEditorSearch(section.id)
      || matchesEditorSearch(section.description);
    const visibleQuestions = section.questions
      .map((question, qIndex) => ({ question, qIndex }))
      .filter(({ question }) => sectionMatches
        || matchesEditorSearch(question.label)
        || matchesEditorSearch(question.id)
        || matchesEditorSearch(question.text)
        || question.expectedAnswer.some((item) => matchesEditorSearch(item)));
    if (!sectionMatches && !visibleQuestions.length) return;
    rendered += 1;

    const wrapper = document.createElement('div');
    wrapper.className = 'list-item';
    wrapper.dataset.sectionIndex = sIndex;
    wrapper.innerHTML = `
      <div class="editor-row-wrap">
        <span class="drag-handle" draggable="true" title="${t('Drag section')}" aria-hidden="true">⠿</span>
        <button type="button" class="editor-row" data-dialog="sectionDialog-${sIndex}" aria-haspopup="dialog">
        <span class="row-number">${t('Section {n}', { n: sIndex + 1 })}</span>
        <strong>${escapeHtml(section.title || t('Untitled section'))}</strong><span class="row-edit">${t('Edit')}</span>
      </button>
      </div>
      <dialog class="item-dialog" id="sectionDialog-${sIndex}" aria-labelledby="sectionHeading-${sIndex}">
        <h3 id="sectionHeading-${sIndex}">${t('Edit section')}</h3>
        <div class="inline-grid mt-12">
          <div class="form-row">
            <label for="sectionTitle-${sIndex}">${t('Section title')}</label>
            <input type="text" id="sectionTitle-${sIndex}" data-field="section-title" data-section="${sIndex}" value="${escapeHtml(section.title)}" />
          </div>
          <div class="form-row">
            <label for="sectionId-${sIndex}">${t('Identifier')}</label>
            <input type="text" id="sectionId-${sIndex}" data-field="section-id" data-section="${sIndex}" value="${escapeHtml(section.id)}" />
          </div>
        </div>

        <div class="form-row mt-12">
          <label for="sectionDescription-${sIndex}">${t('Description')}</label>
          <textarea id="sectionDescription-${sIndex}" data-field="section-description" data-section="${sIndex}">${escapeHtml(section.description)}</textarea>
        </div>

        <footer class="dialog-actions">
          <div class="toolbar">
            <button type="button" data-action="move-section-up" data-section="${sIndex}" ${sIndex === 0 ? 'disabled' : ''} title="${t('Move section up')}" aria-label="${t('Move section up')}">↑</button>
            <button type="button" data-action="move-section-down" data-section="${sIndex}" ${sIndex === editorState.sections.length - 1 ? 'disabled' : ''} title="${t('Move section down')}" aria-label="${t('Move section down')}">↓</button>
            <button type="button" data-action="duplicate-section" data-section="${sIndex}" title="${t('Duplicate section')}" aria-label="${t('Duplicate section')}">⧉</button>
            <button type="button" data-action="delete-section" data-section="${sIndex}" title="${t('Delete')}" aria-label="${t('Delete')}">${t('Delete')}</button>
          </div>
          <button type="button" data-close-dialog>${t('Done')}</button>
        </footer>
      </dialog>
      <div class="list-box mt-12">
        <div class="toolbar toolbar-between">
          <h4 class="inline-heading">${t('Questions')}</h4>
          <button type="button" data-action="add-question" data-section="${sIndex}">${t('Add question')}</button>
        </div>
        <div data-question-list="${sIndex}"></div>
      </div>
    `;
    sectionsList.appendChild(wrapper);

    const questionList = wrapper.querySelector('[data-question-list="' + sIndex + '"]');
    if (!section.questions.length) {
      questionList.innerHTML = '<div class="empty">' + t('No questions in this section.') + '</div>';
      return;
    }

    visibleQuestions.forEach(({ question, qIndex }) => {
      const questionEl = document.createElement('div');
      questionEl.className = 'list-item';
      questionEl.dataset.questionIndex = qIndex;
      questionEl.innerHTML = `
        <div class="editor-row-wrap">
          <span class="drag-handle" draggable="true" title="${t('Drag question')}" aria-hidden="true">⠿</span>
          <button type="button" class="editor-row" data-dialog="questionDialog-${sIndex}-${qIndex}" aria-haspopup="dialog">
          <span class="row-number">${t('Question {n}', { n: qIndex + 1 })}</span>
          <strong>${escapeHtml(question.label || t('Untitled question'))}</strong><span class="row-edit">${t('Edit')}</span>
        </button>
        </div>
        <dialog class="item-dialog" id="questionDialog-${sIndex}-${qIndex}" aria-labelledby="questionHeading-${sIndex}-${qIndex}">
          <h3 id="questionHeading-${sIndex}-${qIndex}">${t('Edit question')}</h3>
          <div class="inline-grid mt-12">
            <div class="form-row">
              <label for="questionLabel-${sIndex}-${qIndex}">${t('Label')}</label>
              <input type="text" id="questionLabel-${sIndex}-${qIndex}" data-field="question-label" data-section="${sIndex}" data-question="${qIndex}" value="${escapeHtml(question.label)}" />
            </div>
            <div class="form-row">
              <label for="questionId-${sIndex}-${qIndex}">${t('Identifier')}</label>
              <input type="text" id="questionId-${sIndex}-${qIndex}" data-field="question-id" data-section="${sIndex}" data-question="${qIndex}" value="${escapeHtml(question.id)}" />
            </div>
          </div>

          <div class="form-row mt-12">
            <label for="questionText-${sIndex}-${qIndex}">${t('Question')}</label>
            <textarea id="questionText-${sIndex}-${qIndex}" data-field="question-text" data-section="${sIndex}" data-question="${qIndex}">${escapeHtml(question.text)}</textarea>
          </div>

          <div class="form-row mt-12">
            <label for="questionAnswers-${sIndex}-${qIndex}">${t('Expected answers (one line = one expected point)')}</label>
            <textarea id="questionAnswers-${sIndex}-${qIndex}" data-field="question-answers" data-section="${sIndex}" data-question="${qIndex}">${escapeHtml(question.expectedAnswer.join('\n'))}</textarea>
          </div>
          ${editorState.sections.length > 1 ? `<label class="form-row move-question">${t('Move to section')}
            <select data-move-question="${qIndex}" data-section="${sIndex}">
              ${editorState.sections.map((entry, index) => `<option value="${index}" ${index === sIndex ? 'selected' : ''}>${index + 1}. ${escapeHtml(entry.title || t('Untitled section'))}</option>`).join('')}
            </select>
          </label>` : ''}
          <footer class="dialog-actions">
            <div class="toolbar">
              <button type="button" data-action="move-question-up" data-section="${sIndex}" data-question="${qIndex}" ${qIndex === 0 ? 'disabled' : ''} title="${t('Move question up')}" aria-label="${t('Move question up')}">↑</button>
              <button type="button" data-action="move-question-down" data-section="${sIndex}" data-question="${qIndex}" ${qIndex === section.questions.length - 1 ? 'disabled' : ''} title="${t('Move question down')}" aria-label="${t('Move question down')}">↓</button>
              <button type="button" data-action="duplicate-question" data-section="${sIndex}" data-question="${qIndex}" title="${t('Duplicate question')}" aria-label="${t('Duplicate question')}">⧉</button>
              <button type="button" data-action="delete-question" data-section="${sIndex}" data-question="${qIndex}" title="${t('Delete')}" aria-label="${t('Delete')}">${t('Delete')}</button>
            </div>
            <button type="button" data-close-dialog>${t('Done')}</button>
          </footer>
        </dialog>
      `;
      questionList.appendChild(questionEl);
    });
  });

  if (!rendered) sectionsList.innerHTML = '<div class="search-empty">' + t('No sections match your search.') + '</div>';

  sectionsList.querySelectorAll('[data-dialog]').forEach((trigger) => {
    const dialog = document.getElementById(trigger.dataset.dialog);
    const title = dialog.querySelector('input');
    const caption = trigger.querySelector('strong');
    const fallback = title.dataset.field === 'section-title' ? t('Untitled section') : t('Untitled question');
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

/* Capture all questions, including those hidden by search. A visible field's
   stableId is the key used by its answer before the current edit. */
function captureQuestionIdMoves() {
  const sectionsList = document.getElementById('sectionsList');
  if (!editorState) return [];
  const moves = editorState.sections.flatMap((section) =>
    section.questions.map((question) => ({ question, oldId: question.id })));
  if (!sectionsList) return moves;
  const byQuestion = new Map(moves.map((move) => [move.question, move]));

  sectionsList.querySelectorAll('[data-field="question-id"]').forEach((input) => {
    const section = editorState.sections[Number(input.dataset.section)];
    const question = section && section.questions[Number(input.dataset.question)];
    if (!question) return;
    if (input.dataset.stableId !== undefined) byQuestion.get(question).oldId = input.dataset.stableId;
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
    ? t('Identifier updated. The recorded answer moved with it.')
    : t('Identifiers normalized: they must be unique and use letters, digits, "-" or "_".'));
  return true;
}

function lostAnswersWarning(questions) {
  const count = questions.filter((question) => isRecordedAnswer(interviewState?.answers[question.id])).length;
  return count ? '\n\n' + t('{count} recorded answer(s) will be lost.', { count }) : '';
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

    /* One undo step per editing session: the snapshot is taken before the
       first change, not on every keystroke. */
    input.addEventListener('focus', () => {
      pushEditorHistory();
      if (isIdField) input.dataset.stableId = readCurrentId();
    });

    input.addEventListener('input', (event) => {
      if (isIdField) return;
      const field = event.target.dataset.field;
      const sIndex = Number(event.target.dataset.section);
      const qIndex = event.target.dataset.question !== undefined ? Number(event.target.dataset.question) : null;
      const value = event.target.value;
      const section = editorState.sections[sIndex];

      if (!section) return;

      if (field === 'section-title') section.title = value;
      if (field === 'section-description') section.description = value;

      const question = qIndex === null ? null : section.questions[qIndex];
      if (question) {
        if (field === 'question-label') question.label = value;
        if (field === 'question-text') question.text = value;
        if (field === 'question-answers') {
          question.expectedAnswer = value.split('\n').map((line) => line.trim()).filter(Boolean);
        }
      }

      schedulePersistState();
      schedulePreview();
      setEditorStatus(t('Changes saved.'));
    });

    if (isIdField) {
      input.addEventListener('change', () => {
        const section = editorState.sections[Number(input.dataset.section)];
        const target = input.dataset.question === undefined ? section : section?.questions[Number(input.dataset.question)];
        if (!target) return;
        input.dataset.stableId = target.id;
        target.id = input.value;
        finalizeEditorIds();
        persistState();
        renderPreview();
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

      if (action.startsWith('move-')) {
        const index = qIndex === null ? sIndex : qIndex;
        const gap = action.endsWith('-up') ? index - 1 : index + 2;
        moveEditorItem(sIndex, qIndex, sIndex, gap);
        return;
      }

      pushEditorHistory();

      if (action === 'delete-section') {
        if (!window.confirm(t('Delete "{name}" and its {count} question(s)?', {
          name: section.title || t('Untitled section'),
          count: section.questions.length
        }) + lostAnswersWarning(section.questions))) {
          return;
        }
        editorState.sections.splice(sIndex, 1);
      }
      if (action === 'duplicate-section') {
        const copy = JSON.parse(JSON.stringify(section));
        copy.id = makeUniqueId('section');
        copy.questions = copy.questions.map((question) => ({ ...question, id: makeUniqueId('q') }));
        editorState.sections.splice(sIndex + 1, 0, copy);
      }
      if (action === 'add-question') {
        clearEditorSearch();
        section.questions.push({
          id: makeUniqueId('q'),
          label: t('New question'),
          text: '',
          expectedAnswer: []
        });
      }
      if (action === 'duplicate-question' && section.questions[qIndex]) {
        const copy = JSON.parse(JSON.stringify(section.questions[qIndex]));
        copy.id = makeUniqueId('q');
        section.questions.splice(qIndex + 1, 0, copy);
      }
      if (action === 'delete-question' && section.questions[qIndex]) {
        if (!window.confirm(t('Delete "{name}"?', { name: section.questions[qIndex].label || t('Untitled question') })
          + lostAnswersWarning([section.questions[qIndex]]))) {
          return;
        }
        section.questions.splice(qIndex, 1);
      }

      persistState();
      renderSectionsEditor();
      renderPreview();
      const statusKey = action === 'add-question' ? 'Question added.'
        : action === 'duplicate-question' ? 'Question duplicated.'
        : action === 'delete-question' ? 'Question removed.'
        : action === 'duplicate-section' ? 'Section duplicated.'
        : action === 'delete-section' ? 'Section removed.'
        : 'Structure updated.';
      setEditorStatus(t(statusKey));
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

function validateEditorState() {
  const warnings = [];
  if (!editorState.sections.length) warnings.push(t('The questionnaire has no sections.'));

  const sectionTitles = new Set();
  const questionLabels = new Set();
  let questionNumber = 0;

  editorState.sections.forEach((section) => {
    if (!section.questions.length) warnings.push(t('This section has no questions.') + ' (' + (section.title || t('Untitled section')) + ')');

    if (section.title && sectionTitles.has(section.title)) warnings.push(t('Two sections share the same title.') + ' (' + section.title + ')');
    sectionTitles.add(section.title);

    section.questions.forEach((question) => {
      questionNumber += 1;
      if (!question.label.trim()) warnings.push(t('Question {n} has no label.', { n: questionNumber }));
      if (!question.text.trim()) warnings.push(t('Question {n} has no question text.', { n: questionNumber }));
      if (question.label && questionLabels.has(question.label)) warnings.push(t('Two questions share the same label.') + ' (' + question.label + ')');
      questionLabels.add(question.label);
    });
  });

  return warnings;
}

function renderPreview() {
  const preview = document.getElementById('preview');
  if (!preview || !editorState) return;

  const sectionCount = editorState.sections.length;
  const questionCount = editorState.sections.reduce((sum, section) => sum + section.questions.length, 0);
  const maxScore = editorState.meta.maxScorePerQuestion;
  const totalMax = questionCount * maxScore;
  const levels = normalizeLevels(editorState.grading.globalLevels);
  const warnings = validateEditorState();

  preview.innerHTML = `
    <div class="list-item">
      <strong>${escapeHtml(editorState.meta.title || t('Untitled'))}</strong><br>
      <span class="helper">${escapeHtml(editorState.meta.subtitle || '')}</span>
      <dl class="preview-totals">
        <div><dt>${t('Sections')}</dt><dd>${sectionCount}</dd></div>
        <div><dt>${t('Questions')}</dt><dd>${questionCount}</dd></div>
        <div><dt>${t('Max points')}</dt><dd>${totalMax}</dd></div>
      </dl>
      <p class="helper preview-levels">${escapeHtml(t('Levels: {levels}', { levels: levels.map((level) => level.label + ' ≥ ' + level.min + '%').join(' · ') }))}</p>
      ${warnings.length ? `<div class="editor-warnings">
        <h4>${t('Validation')}</h4>
        <ul>${warnings.map((warning) => `<li>${escapeHtml(warning)}</li>`).join('')}</ul>
      </div>` : `<p class="helper">${t('No issues found.')}</p>`}
    </div>
    ${editorState.sections.map((section) => `
      <div class="list-item">
        <h3 class="preview-section-title">${escapeHtml(section.title || t('Untitled section'))}</h3>
        <p class="helper">${escapeHtml(section.description || '')}</p>
        ${section.questions.length ? `
          <ul class="compact-list">
            ${section.questions.map((question) => `
              <li>
                <strong>${escapeHtml(question.label || t('No label'))}</strong><br>
                ${escapeHtml(question.text || '')}
              </li>
            `).join('')}
          </ul>
        ` : `<div class="empty">${t('No questions.')}</div>`}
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
