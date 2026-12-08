/* Browser tests. Run with `npm run test:dom` after installing Playwright.

   They use the file:// URL on purpose: the app is designed to run by
   double-clicking index.html, and this avoids needing a web server. */
const { test, expect } = require('@playwright/test');
const path = require('node:path');
const fs = require('node:fs');

const appUrl = 'file://' + path.resolve(__dirname, '..', 'index.html');
const example = path.resolve(__dirname, '..', 'examples', 'software-qa.en.json');

async function chooseMenuAction(page, selector) {
  await page.locator('#examplesMenu summary').click();
  await page.locator(selector).click();
}

test.beforeEach(async ({ page }) => {
  await page.goto(appUrl);
});

test('storage warning appears only after a storage failure', async ({ page }) => {
  await expect(page.locator('#storageWarning')).toBeHidden();
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function () { throw new DOMException('Storage blocked', 'SecurityError'); };
    try { writeStorage('test', 'value'); } finally { Storage.prototype.setItem = original; }
  });
  await expect(page.locator('#storageWarning')).toBeVisible();
  await page.click('#dismissStorageWarning');
  await expect(page.locator('#storageWarning')).toBeHidden();
});

test('loads a questionnaire, rates a question and marks it N/A', async ({ page }) => {
  await page.setInputFiles('#configFileInput', example);
  await expect(page.locator('.questionnaire-title')).toHaveText('Software QA Interview');

  const question = page.locator('#app .question').first();
  await question.locator('input[type="radio"][value="3"]').check();
  await expect(page.locator('#totalScore')).toHaveText('3 / 18');
  await expect(page.locator('#answeredCount')).toHaveText('1 / 6');

  await question.locator('[data-na]').check();
  await expect(page.locator('#totalScore')).toHaveText('0 / 15');
  await expect(question.locator('input[type="radio"][value="3"]')).toBeDisabled();
});

test('question labels cannot inject HTML into assessment controls', async ({ page }) => {
  const questionnaire = JSON.parse(fs.readFileSync(example, 'utf8'));
  const label = '\"><img src=x onerror="window.injected=true">';
  questionnaire.sections[0].questions[0].label = label;
  await page.setInputFiles('#configFileInput', {
    name: 'questionnaire.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(questionnaire))
  });
  const question = page.locator('#app .question').first();
  await expect(question.locator('img')).toHaveCount(0);
  await expect(question.locator('.rating')).toHaveAttribute('aria-label', 'Score for ' + label);
  expect(await page.evaluate(() => window.injected)).toBeUndefined();
});

test('grading labels cannot inject HTML into the editor preview', async ({ page }) => {
  const questionnaire = JSON.parse(fs.readFileSync(example, 'utf8'));
  questionnaire.grading.globalLevels[0].label = '<img src=x onerror="window.injected=true">';
  await page.setInputFiles('#configFileInput', {
    name: 'questionnaire.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(questionnaire))
  });
  await chooseMenuAction(page, '#openEditorBtn');
  await expect(page.locator('#preview img')).toHaveCount(0);
  await expect(page.locator('.preview-levels')).toContainText('<img src=x');
  expect(await page.evaluate(() => window.injected)).toBeUndefined();
});

test('a domain with only N/A answers has no score level', async ({ page }) => {
  await page.setInputFiles('#configFileInput', example);
  for (const checkbox of await page.locator('#app .section-card').first().locator('[data-na]').all()) await checkbox.check();
  await expect(page.locator('#domainLevels li').first().locator('small')).toHaveText('N/A');
  const downloadPromise = page.waitForEvent('download');
  await page.click('#exportJsonBtn');
  const download = await downloadPromise;
  const result = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
  expect(result.byDomain[0].level).toBeNull();
  expect(result.byDomain[0].percent).toBeNull();
});

test('all N/A answers produce no overall percentage', async ({ page }) => {
  await page.setInputFiles('#configFileInput', example);
  for (const checkbox of await page.locator('#app [data-na]').all()) await checkbox.check();
  await expect(page.locator('#ratio')).toHaveText('N/A');
  await expect(page.locator('#globalLevel')).toHaveText('N/A');
  const downloadPromise = page.waitForEvent('download');
  await page.click('#exportJsonBtn');
  const result = JSON.parse(fs.readFileSync(await (await downloadPromise).path(), 'utf8'));
  expect(result.summary.ratio).toBeNull();
});

test('special object keys are preserved as question identifiers', async ({ page }) => {
  const questionnaire = JSON.parse(fs.readFileSync(example, 'utf8'));
  questionnaire.sections[0].questions[0].id = '__proto__';
  await page.setInputFiles('#configFileInput', {
    name: 'questionnaire.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(questionnaire))
  });
  await page.locator('#app .question').first().locator('input[type="radio"][value="3"]').check();
  await page.reload();
  await expect(page.locator('#app .question').first().locator('input[type="radio"][value="3"]')).toBeChecked();
});

test('malformed interview data cannot replace the current interview', async ({ page }) => {
  await page.setInputFiles('#configFileInput', example);
  await page.locator('#app .question').first().locator('input[type="radio"][value="3"]').check();
  await chooseMenuAction(page, '#openHistoryBtn');
  page.once('dialog', (dialog) => dialog.accept());
  await page.setInputFiles('#importStateInput', {
    name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{"questionnaire":[],"interview":{}}')
  });
  await expect(page.locator('#historyStatus')).toContainText('Unable to load');
  await page.click('#closeHistoryBtn');
  await expect(page.locator('#app .question').first().locator('input[type="radio"][value="3"]')).toBeChecked();
});

test('an empty questionnaire can be saved and restored from the archive', async ({ page }) => {
  await chooseMenuAction(page, '#openHistoryBtn');
  await page.locator('#historyName').fill('Empty');
  await page.locator('#historyName').press('Enter');
  await expect(page.locator('#historyStatus')).toHaveText('Interview saved.');
  await expect(page.locator('[data-history-load]')).toHaveCount(1);
  page.once('dialog', (dialog) => dialog.accept());
  await page.locator('[data-history-load]').click();
  await expect(page.locator('#historyDialog')).not.toBeVisible();
});

test('quick examples load in the chosen language and respect cancellation', async ({ page }) => {
  await chooseMenuAction(page, '#openPreferencesBtn');
  await page.selectOption('#languagePreference', 'fr');
  await page.locator('#preferencesDialog button[type="submit"]').click();
  await page.locator('#examplesMenu summary').click();
  await page.locator('[data-example="software-qa"]').click();
  const frenchTitle = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'examples', 'software-qa.fr.json'), 'utf8')).meta.title;
  await expect(page.locator('.questionnaire-title')).toHaveText(frenchTitle);
  await page.locator('#app .question').first().locator('input[type="radio"][value="3"]').check();
  await page.locator('#examplesMenu summary').click();
  page.once('dialog', (dialog) => dialog.dismiss());
  await page.locator('[data-example="accountant"]').click();
  await expect(page.locator('.questionnaire-title')).toHaveText(frenchTitle);
  await expect(page.locator('#app .question').first().locator('input[type="radio"][value="3"]')).toBeChecked();
});

test('unrated interviews export pending levels', async ({ page }) => {
  await page.setInputFiles('#configFileInput', example);
  const jsonPromise = page.waitForEvent('download');
  await page.click('#exportJsonBtn');
  const result = JSON.parse(fs.readFileSync(await (await jsonPromise).path(), 'utf8'));
  expect(result.summary.level).toBeNull();
  expect(result.byDomain[0].level).toBeNull();
  await page.click('#exportResultBtn');
  const csvPromise = page.waitForEvent('download');
  await page.click('[data-csv-delimiter=";"]');
  const csv = fs.readFileSync(await (await csvPromise).path(), 'utf8');
  expect(csv).toContain('"Overall level";"Pending"');
});

test('clearing local data resets all current preferences', async ({ page }) => {
  const defaults = await page.evaluate(() => defaultPreferences());
  await chooseMenuAction(page, '#openPreferencesBtn');
  await page.selectOption('#dateFormatPreference', 'YYYY-MM-DD');
  await page.selectOption('#csvSeparatorPreference', ',');
  page.once('dialog', (dialog) => dialog.accept());
  await page.click('#clearDataBtn');
  await expect(page.locator('#dateFormatPreference')).toHaveValue(defaults.dateFormat);
  await expect(page.locator('#csvSeparatorPreference')).toHaveValue(defaults.csvDelimiter);
  await page.selectOption('#dateFormatPreference', 'YYYY-MM-DD');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('app.interview.preferences')));
  expect(saved.csvDelimiter).toBe(defaults.csvDelimiter);
});

test('restoring notes without a rating leaves the question unrated', async ({ page }) => {
  await page.setInputFiles('#configFileInput', example);
  await page.locator('#app .question').first().locator('textarea').fill('Notes only');
  await page.reload();
  const question = page.locator('#app .question').first();
  await expect(question.locator('textarea')).toHaveValue('Notes only');
  await expect(question.locator('input[type="radio"]:checked')).toHaveCount(0);
  await expect(page.locator('#answeredCount')).toHaveText('0 / 6');
});

test('undo and redo preserve an answer when a question identifier changes', async ({ page }) => {
  await page.setInputFiles('#configFileInput', example);
  await page.locator('#app .question').first().locator('input[type="radio"][value="3"]').check();
  await chooseMenuAction(page, '#openEditorBtn');
  await page.locator('[data-dialog="questionDialog-0-0"]').click();
  await page.locator('#questionDialog-0-0 [data-field="question-id"]').fill('renamed-question');
  await page.locator('#questionDialog-0-0 [data-close-dialog]').click();
  await page.click('#undoBtn');
  await page.click('#redoBtn');
  await page.click('#undoBtn');
  await chooseMenuAction(page, '#backToInterviewBtn');
  await expect(page.locator('#app .question').first().locator('input[type="radio"][value="3"]')).toBeChecked();
  await page.reload();
  await expect(page.locator('#app .question').first().locator('input[type="radio"][value="3"]')).toBeChecked();
});

test('normalizing an identifier preserves answers to questions hidden by search', async ({ page }) => {
  await page.setInputFiles('#configFileInput', example);
  await page.locator('#app .question').nth(1).locator('input[type="radio"][value="3"]').check();
  await chooseMenuAction(page, '#openEditorBtn');
  await page.locator('#editorSearch').fill('Boundary values');
  await expect(page.locator('[data-dialog="questionDialog-0-1"]')).toHaveCount(0);
  await page.locator('[data-dialog="sectionDialog-0"]').click();
  await page.locator('#sectionDialog-0 [data-field="section-id"]').fill('discount-rules');
  await page.locator('#sectionDialog-0 [data-close-dialog]').click();
  await chooseMenuAction(page, '#backToInterviewBtn');
  await expect(page.locator('#app .question').nth(1).locator('input[type="radio"][value="3"]')).toBeChecked();
  await page.reload();
  await expect(page.locator('#app .question').nth(1).locator('input[type="radio"][value="3"]')).toBeChecked();
});

test('a pending notes update cannot overwrite a newly loaded scorecard', async ({ page }) => {
  await page.setInputFiles('#configFileInput', example);
  const score = await page.evaluate(async () => {
    const note = document.querySelector('#app .question textarea');
    note.value = 'Note';
    note.dispatchEvent(new Event('input', { bubbles: true }));
    window.confirm = () => true;
    const next = structuredClone(editorState);
    next.meta.maxScorePerQuestion = 10;
    loadQuestionnaireFromObject(next, 'next.json');
    await new Promise((resolve) => setTimeout(resolve, 350));
    return document.querySelector('#totalScore').textContent;
  });
  expect(score).toBe('0 / 60');
});

test('editor adds a section and supports undo and redo', async ({ page }) => {
  await page.setInputFiles('#configFileInput', example);
  await chooseMenuAction(page, '#openEditorBtn');
  await expect(page.locator('[data-section-index]')).toHaveCount(3);

  await page.click('#addSectionBtn');
  await expect(page.locator('[data-section-index]')).toHaveCount(4);
  await page.locator('#sectionDialog-3 [data-close-dialog]').click();

  await page.click('#undoBtn');
  await expect(page.locator('[data-section-index]')).toHaveCount(3);

  await page.click('#redoBtn');
  await expect(page.locator('[data-section-index]')).toHaveCount(4);
});

test('editor undoes field edits and moves, including after a redo', async ({ page }) => {
  await page.setInputFiles('#configFileInput', example);
  await chooseMenuAction(page, '#openEditorBtn');
  const title = page.locator('#titleInput');
  const original = await title.inputValue();
  await title.fill('Changed title');
  await page.click('#undoBtn');
  await expect(title).toHaveValue(original);
  await page.click('#redoBtn');
  await expect(title).toHaveValue('Changed title');
  await page.locator('[data-dialog="sectionDialog-0"]').click();
  await page.locator('#sectionDialog-0 [data-action="move-section-down"]').click();
  await page.click('#undoBtn');
  await expect(page.locator('[data-dialog="sectionDialog-0"] strong')).toHaveText('Test design');
});

test('adding items clears an active editor search and opens the new item', async ({ page }) => {
  await page.setInputFiles('#configFileInput', example);
  await chooseMenuAction(page, '#openEditorBtn');
  await page.locator('#editorSearch').fill('unmatched search');
  await expect(page.locator('.search-empty')).toBeVisible();
  await page.click('#addSectionBtn');
  await expect(page.locator('#sectionDialog-3')).toBeVisible();
  await expect(page.locator('#editorSearch')).toHaveValue('');
  await page.locator('#sectionDialog-3 [data-close-dialog]').click();
  await page.locator('#editorSearch').fill('Test design');
  await expect(page.locator('[data-section-index]')).toHaveCount(1);
  await page.locator('[data-section-index="0"] [data-action="add-question"]').click();
  await expect(page.locator('#questionDialog-0-2')).toBeVisible();
  await expect(page.locator('#editorSearch')).toHaveValue('');
});

for (const { count, repetitions, wholeSection } of [
  { count: 13, repetitions: 2, wholeSection: true },
  { count: 52, repetitions: 0, wholeSection: false }
]) {
  test(`PDF pagination keeps ${count} weak points together where they fit`, async ({ page }) => {
    const sections = Array.from({ length: 3 }, (_, index) => ({
      id: 'domain-' + index,
      title: 'Domain ' + index,
      questions: []
    }));
    for (let index = 0; index < count; index += 1) {
      const label = 'Question ' + String(index + 1).padStart(2, '0') + ' '
        + 'Describe the decision and explain which evidence would support it. '.repeat(repetitions);
      sections[index % 3].questions.push({ id: 'q-' + index, label, text: label });
    }

    await page.setInputFiles('#configFileInput', {
      name: 'pagination.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ meta: { title: 'PDF pagination' }, sections }))
    });
    await expect(page.locator('#app .question')).toHaveCount(count);
    await page.locator('#app input[type="radio"][value="0"]').evaluateAll((buttons) =>
      buttons.forEach((button) => button.click()));

    const popupPromise = page.waitForEvent('popup');
    await page.click('#exportPdfBtn');
    const popup = await popupPromise;
    await expect(popup.locator('#printNow')).toBeEnabled();
    const weakPointLists = popup.locator('.pdf-weak-points');
    const sizes = await weakPointLists.evaluateAll((lists) => lists.map((list) => list.childElementCount));
    if (wholeSection) {
      expect(sizes).toEqual([count]);
    } else {
      expect(sizes.length).toBeGreaterThan(1);
      expect(sizes.every((size) => size > 1)).toBe(true);
    }
    const expectedLabels = sections.flatMap((section) =>
      section.questions.map((question) => question.label + section.title));
    await expect(weakPointLists.locator('li > span')).toHaveText(expectedLabels);
    await expect(popup.locator('.pdf-recap-table tbody tr')).toHaveCount(count);
  });
}

test('the CSV export remembers the chosen separator', async ({ page }) => {
  await page.setInputFiles('#configFileInput', example);
  await page.click('#exportResultBtn');
  await expect(page.locator('#csvSeparatorDialog')).toBeVisible();

  await page.check('#rememberCsvSeparator');
  const downloadPromise = page.waitForEvent('download');
  await page.click('[data-csv-delimiter=";"]');
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.csv$/);
});

async function openEditor(page) {
  await chooseMenuAction(page, '#openEditorBtn');
  await page.locator('.editor-scoring summary').click();
}

test('closing an idle tab keeps the notes saved by another tab', async ({ page, context }) => {
  await page.setInputFiles('#configFileInput', example);
  await expect(page.locator('#saveStatus')).toHaveText('Saved');
  const other = await context.newPage();
  await other.goto(appUrl);
  await expect(other.locator('#saveStatus')).toHaveText('Saved');
  await page.locator('#app textarea').first().fill('typed in the first tab');
  await expect(page.locator('#saveStatus')).toHaveText('Saved');
  await other.close({ runBeforeUnload: true });
  await expect.poll(() => other.isClosed()).toBe(true);
  expect(await page.evaluate(() => localStorage.getItem('app.interview.answers'))).toContain('typed in the first tab');
});

test('a JSON file without sections cannot replace the questionnaire', async ({ page }) => {
  await page.setInputFiles('#configFileInput', example);
  await page.setInputFiles('#configFileInput', {
    name: 'other.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}')
  });
  await expect(page.locator('#loadStatus')).toContainText('not a questionnaire');
  await expect(page.locator('.questionnaire-title')).toHaveText('Software QA Interview');
});

test('unexported questionnaire edits are not replaced without confirmation', async ({ page }) => {
  await page.setInputFiles('#configFileInput', example);
  await openEditor(page);
  await page.fill('#titleInput', 'Hand written');
  await page.reload();
  await chooseMenuAction(page, '#openEditorBtn');

  page.once('dialog', (dialog) => dialog.dismiss());
  await page.click('#newQuestionnaireBtn');
  await expect(page.locator('#titleInput')).toHaveValue('Hand written');

  page.once('dialog', (dialog) => dialog.accept());
  await page.click('#newQuestionnaireBtn');
  await expect(page.locator('#titleInput')).toHaveValue('New questionnaire');
});

test('changing the scale asks before clearing ratings and keeps notes', async ({ page }) => {
  await page.setInputFiles('#configFileInput', example);
  const question = page.locator('#app .question').first();
  await question.locator('input[type="radio"][value="3"]').check();
  await question.locator('textarea').fill('kept note');
  await openEditor(page);

  page.once('dialog', (dialog) => dialog.dismiss());
  await page.fill('#maxScoreInput', '2');
  await page.locator('#maxScoreInput').blur();
  await expect(page.locator('#maxScoreInput')).toHaveValue('3');

  page.once('dialog', (dialog) => dialog.accept());
  await page.fill('#maxScoreInput', '5');
  await page.locator('#maxScoreInput').blur();
  await chooseMenuAction(page, '#backToInterviewBtn');
  await expect(page.locator('#totalScore')).toHaveText('0 / 30');
  await expect(page.locator('#app textarea').first()).toHaveValue('kept note');
});

test('a duplicate level threshold is refused instead of dropping a level', async ({ page }) => {
  await page.setInputFiles('#configFileInput', example);
  await openEditor(page);
  const inputs = page.locator('[data-global-level-min]');
  const count = await inputs.count();
  const first = await inputs.first().inputValue();
  await inputs.first().fill(await inputs.nth(1).inputValue());
  await inputs.first().blur();
  await expect(inputs).toHaveCount(count);
  await expect(inputs.first()).toHaveValue(first);
  await expect(page.locator('#editorStatus')).toContainText('own minimum percentage');
});

test('a language change made in the editor reaches the scorecard', async ({ page }) => {
  await page.setInputFiles('#configFileInput', example);
  await chooseMenuAction(page, '#openEditorBtn');
  await chooseMenuAction(page, '#openPreferencesBtn');
  await page.selectOption('#languagePreference', 'fr');
  await page.locator('#preferencesDialog button[type="submit"]').click();
  await chooseMenuAction(page, '#backToInterviewBtn');
  await expect(page.locator('#exportResultBtn')).not.toHaveText('Export CSV summary');
});

test('moving a question out of the search results does not throw', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setInputFiles('#configFileInput', example);
  await chooseMenuAction(page, '#openEditorBtn');
  await page.evaluate(() => {
    editorSearchTerm = editorState.sections[0].title;
    renderSectionsEditor();
    moveEditorItem(0, 0, 1, 0);
  });
  await expect(page.locator('#editorStatus')).toHaveText('Question moved.');
  expect(errors).toEqual([]);
});

test('deleting a rated question warns that its answer will be lost', async ({ page }) => {
  await page.setInputFiles('#configFileInput', example);
  await page.locator('#app .question').first().locator('input[type="radio"][value="3"]').check();
  await chooseMenuAction(page, '#openEditorBtn');
  await page.locator('[data-dialog="questionDialog-0-0"]').click();
  let message = '';
  page.once('dialog', (dialog) => { message = dialog.message(); dialog.dismiss(); });
  await page.locator('#questionDialog-0-0 [data-action="delete-question"]').click();
  expect(message).toContain('1 recorded answer(s) will be lost.');
});

test('an archived interview is exported under its own title', async ({ page }) => {
  const downloadPromise = page.waitForEvent('download');
  await page.evaluate(() => exportInterviewData({ questionnaire: { meta: { title: 'Archived role' } } }));
  expect((await downloadPromise).suggestedFilename()).toMatch(/^Archived-role_\d{4}-\d{2}-\d{2}_backup\.json$/);
});

test('typing 1 then 0 rates ten', async ({ page }) => {
  const questionnaire = JSON.parse(fs.readFileSync(example, 'utf8'));
  questionnaire.meta.maxScorePerQuestion = 10;
  await page.setInputFiles('#configFileInput', {
    name: 'ten.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(questionnaire))
  });
  const question = page.locator('#app .question').first();
  await question.locator('[data-na]').focus();
  await page.keyboard.press('1');
  await page.keyboard.press('0');
  await expect(question.locator('input[type="radio"][value="10"]')).toBeChecked();
});

test('French covers the editor hints and the card shown after clearing data', async ({ page }) => {
  page.once('dialog', (dialog) => dialog.accept());
  await chooseMenuAction(page, '#openPreferencesBtn');
  await page.click('#clearDataBtn');
  await page.selectOption('#languagePreference', 'fr');
  await expect(page.locator('#app h2')).not.toHaveText('Start an interview');
  await expect(page.locator('#titleInput')).toHaveAttribute('placeholder', /^Ex\. :/);
  await expect(page.locator('#undoBtn')).not.toHaveAttribute('aria-label', 'Undo');
});

test('summary exports are named after the candidate, questionnaire and date', async ({ page }) => {
  await page.setInputFiles('#configFileInput', example);
  await page.fill('#candidateInput', 'Alex Martin');
  await page.fill('#interviewDatePicker', '2026-03-04');
  const jsonPromise = page.waitForEvent('download');
  await page.click('#exportJsonBtn');
  expect((await jsonPromise).suggestedFilename()).toBe('Alex-Martin_Software-QA-Interview_2026-03-04.json');
  await page.click('#exportResultBtn');
  const csvPromise = page.waitForEvent('download');
  await page.click('[data-csv-delimiter=";"]');
  expect((await csvPromise).suggestedFilename()).toBe('Alex-Martin_Software-QA-Interview_2026-03-04.csv');
  const [popup] = await Promise.all([page.waitForEvent('popup'), page.click('#exportPdfBtn')]);
  await expect(popup).toHaveTitle('Alex-Martin_Software-QA-Interview_2026-03-04');
});

test('a question stays visible while rated under a filter, which survives a language change', async ({ page }) => {
  await page.setInputFiles('#configFileInput', example);
  await page.selectOption('#questionFilter', 'unrated');
  const question = page.locator('#app .question').first();
  await question.locator('input[type="radio"]').first().check();
  await expect(question).toBeVisible();
  await chooseMenuAction(page, '#openPreferencesBtn');
  await page.selectOption('#languagePreference', 'fr');
  await expect(page.locator('#questionFilter')).toHaveValue('unrated');
  await expect(question).toBeHidden();
});

test('reloading during an identifier edit keeps the recorded answer', async ({ page }) => {
  await page.setInputFiles('#configFileInput', example);
  await page.locator('#app .question input[type="radio"]').first().check();
  await chooseMenuAction(page, '#openEditorBtn');
  await page.locator('[data-dialog="questionDialog-0-0"]').click();
  const before = await page.inputValue('#questionId-0-0');
  await page.fill('#questionId-0-0', 'renamed');
  await page.reload();
  expect(await page.evaluate(() => Object.keys(interviewState.answers))).toEqual([before]);
});

test('typed names are not cleared without confirmation', async ({ page }) => {
  await page.setInputFiles('#configFileInput', example);
  await page.fill('#candidateInput', 'Alex');
  page.once('dialog', (dialog) => dialog.dismiss());
  await page.setInputFiles('#configFileInput', example);
  await expect(page.locator('#candidateInput')).toHaveValue('Alex');
});

test('saving the same interview again can replace the archived entry', async ({ page }) => {
  await page.setInputFiles('#configFileInput', example);
  await chooseMenuAction(page, '#openHistoryBtn');
  await page.click('#saveHistoryBtn');
  await expect(page.locator('.history-entry')).toHaveCount(1);
  const prompt = page.locator('#replaceHistoryDialog');
  for (const [answer, count] of [['replace', 1], ['Escape', 1], ['cancel', 1], ['keep', 2]]) {
    await page.click('#saveHistoryBtn');
    await expect(prompt).toBeVisible();
    if (answer === 'Escape') await page.keyboard.press('Escape');
    else await prompt.locator('button[value="' + answer + '"]').click();
    await expect(page.locator('#saveHistoryBtn')).toBeEnabled();
    await expect(page.locator('.history-entry')).toHaveCount(count);
  }
});

test('archiving an edited questionnaire counts as saving it', async ({ page }) => {
  await page.setInputFiles('#configFileInput', example);
  await chooseMenuAction(page, '#openEditorBtn');
  await page.fill('#titleInput', 'Edited');
  await chooseMenuAction(page, '#openHistoryBtn');
  await page.click('#saveHistoryBtn');
  await expect(page.locator('.history-entry')).toHaveCount(1);
  expect(await page.evaluate(() => hasUnexportedChanges())).toBe(false);
});

test('after an upgrade an untouched example is not reported as unexported', async ({ page }) => {
  await page.evaluate(() => {
    loadQuestionnaireFromObject(EXAMPLE_QUESTIONNAIRES['accountant.en.json']);
    localStorage.removeItem('app.interview.baseline');
  });
  await page.reload();
  expect(await page.evaluate(() => hasUnexportedChanges())).toBe(false);
});

test('an emptied answer is not announced as lost', async ({ page }) => {
  await page.setInputFiles('#configFileInput', example);
  const warning = await page.evaluate(() => {
    const question = editorState.sections[0].questions[0];
    interviewState.answers[question.id] = { score: null, notes: '', na: false };
    return lostAnswersWarning([question]);
  });
  expect(warning).toBe('');
});

test('a data backup counts as an export, and a padded subtitle is not an edit', async ({ page }) => {
  const questionnaire = JSON.parse(fs.readFileSync(example, 'utf8'));
  questionnaire.meta.subtitle += ' \n';
  await page.setInputFiles('#configFileInput', {
    name: 'padded.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(questionnaire))
  });
  await chooseMenuAction(page, '#openEditorBtn');
  await chooseMenuAction(page, '#backToInterviewBtn');
  expect(await page.evaluate(() => hasUnexportedChanges())).toBe(false);

  await chooseMenuAction(page, '#openEditorBtn');
  await page.fill('#titleInput', 'Edited');
  await chooseMenuAction(page, '#openHistoryBtn');
  await page.click('#exportStateBtn');
  expect(await page.evaluate(() => hasUnexportedChanges())).toBe(false);
});

test('export names never start with a dot', async ({ page }) => {
  expect(await page.evaluate(() => exportBaseName({ meta: { title: '.NET Developer' } }, { date: '2026-03-04' })))
    .toBe('NET-Developer_2026-03-04');
});
