# 📋 Interview Scorecard

Interview Scorecard is a browser-based application for building questionnaires, conducting structured interviews, and exporting scored summaries.

Built with HTML, CSS and JavaScript, it runs without a backend or build step. The current questionnaire, interview and preferences are stored in the browser. The interface is available in English and French; example questionnaires are available in both languages too.

## Quick start

Clone the repository:

```bash
git clone https://github.com/PHD59fr/interview-scorecard.git
cd interview-scorecard
```

Double-click `index.html` to open it in your browser, then:

1. Open **Menu → Examples** to load a questionnaire in the interface language, or choose **Open questionnaire editor** to build your own. You can also open a questionnaire from a JSON file.
2. Enter the candidate, interviewer and interview date, then rate questions and add notes.
3. Review the summary and export it as CSV, JSON or an A4 PDF. To keep the interview editable, choose **Menu → Saved interviews** and save it to the archive.

No application dependencies, build step or local web server are needed.

Alternatively, you can serve the files locally with Python:

```bash
python3 -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000). Any other static HTTP server can also be used.

The project is automatically deployed to GitHub Pages: <https://phd59fr.github.io/interview-scorecard/>

> 🔒 **Privacy: your data stays on your device.** The hosted version is provided for testing and demonstration. Everything you enter (questionnaires, candidate names, answers, notes, scores) is stored **only in your own browser** and in the JSON/CSV/PDF files you export yourself. There is **no database, no server-side storage and no logging**: the site is static, nothing is sent to or collected by any server.

---

## ✨ Key Concept - Reusable Questionnaires, Local Interviews

A questionnaire defines the sections, questions, expected answers and scoring scale. Import it from JSON or build it in the editor, then use it to run an interview. Export the questionnaire to reuse it and export the results to keep or share the interview summary.

The current interview is saved automatically in the browser. The archive keeps named copies you can restore later. Use a JSON backup to move an interview to another browser or device.

---

## 🔍 Features Overview

### 📝 Build a questionnaire

| Feature | Description |
| --- | --- |
| Editor and preview | Edit the title, subtitle, sections, questions and expected answer points alongside a preview. |
| Scoring settings | Set the maximum score per question from 1 to 10, labels for each rating and percentage thresholds for overall levels. |
| Organize questions | Drag sections and questions to reorder them or move questions between sections; the editing dialog also provides move controls. |
| Safe editing | Undo/redo, duplicate sections and questions, search the editor and see validation warnings before exporting. |
| Import and export | Import a questionnaire from JSON and export the edited structure for reuse. |
| Stable identifiers | Unique section and question IDs associate saved answers with questions; the editor preserves answers when a question ID is renamed. |

### 🎯 Conduct and review an interview

| Feature | Description |
| --- | --- |
| Interview details | Record the candidate, interviewer and interview date. |
| Ratings and notes | Rate each question, add notes and expand expected answers when needed. |
| Live summary | Review completion, domain scores and weak points; domain names link to their sections. |
| Score overview | See the overall level, ratings breakdown and a radar chart when at least three domains contain questions. |
| Preferences | Choose a light or dark theme, the interface language, a date format and whether to remember the CSV separator. |
| N/A answers | Mark a question as not applicable: it is excluded from the score denominator instead of counting as zero. |
| Filters and shortcuts | Show all, unrated, weak or N/A questions, and press 0-9 to rate the focused question (type 1 then 0 quickly for 10). |
| Saved interviews | Open the archive from **Menu** to save a named copy, load a previous interview, or export or delete an archived copy. |
| Browser persistence | Restore the current questionnaire, answers and preferences in the same browser and origin. |

### 📤 Export results

| Format | Contents |
| --- | --- |
| CSV summary | Interview details, overall and domain scores, question statuses and notes; choose a comma or semicolon separator, optionally remembered. |
| JSON summary | The scored result as structured JSON, for reuse in another tool. |
| JSON backup | The questionnaire and interview data together. Export and import these files from **Saved interviews** to resume an interview. |
| Print / PDF | An A4 report with scores, ratings breakdown, weak points and question recap. Use the browser print dialog to print or save as PDF. |
| Questionnaire JSON | The reusable questionnaire structure, exported from the editor. |

The print report includes a ratings doughnut and, with at least three domains with applicable questions, a radar chart. These charts work offline. The A4 preview keeps each report section together when it fits on one page. Longer sections repeat their heading across pages, with at least two rows in the final part whenever they fit together.

---

## 📚 Example Questionnaires

| Questionnaire | French | English |
| --- | --- | --- |
| Customer service | [FR](examples/customer-service.fr.json) | [EN](examples/customer-service.en.json) |
| DevOps / SRE | [FR](examples/devops-sre.fr.json) | [EN](examples/devops-sre.en.json) |
| Software QA | [FR](examples/software-qa.fr.json) | [EN](examples/software-qa.en.json) |
| Data analyst | [FR](examples/data-analyst.fr.json) | [EN](examples/data-analyst.en.json) |
| Project manager | [FR](examples/project-manager.fr.json) | [EN](examples/project-manager.en.json) |
| Accountant | [FR](examples/accountant.fr.json) | [EN](examples/accountant.en.json) |

Use **Menu → Examples** for quick loading, or open either language version from the files above. Export any edits from the questionnaire editor to keep a reusable copy.

---

## Scoring and interview reset

Each question is rated from zero to `meta.maxScorePerQuestion`, or marked **N/A**. The overall percentage uses the maximum score for all questions that are not N/A, including those not yet rated. N/A questions are excluded from the denominator and from weak points. The overall level remains pending until at least one question is rated.

`grading.globalLevels` defines the minimum percentage for each level; a level starting at 0% is retained. Question colours reflect the score relative to the scale. Questions scoring at or below half of the maximum appear as weak points.

**Rebuild scorecard** asks for confirmation before clearing recorded scores and notes. It keeps the candidate, interviewer and date. Loading another questionnaire or creating a new one starts a fresh interview.

---

## 📄 Questionnaire Format

A questionnaire contains metadata, grading settings and sections. Each section contains questions with unique identifiers, labels, question text and expected answer points:

```json
{
  "meta": {
    "title": "Technical interview",
    "subtitle": "Systems fundamentals",
    "maxScorePerQuestion": 2
  },
  "grading": {
    "labels": {
      "0": "Incorrect",
      "1": "Partial",
      "2": "Correct"
    },
    "globalLevels": [
      { "min": 70, "label": "Good" },
      { "min": 50, "label": "Needs improvement" },
      { "min": 0, "label": "Insufficient" }
    ]
  },
  "sections": [
    {
      "id": "systems",
      "title": "Systems",
      "description": "Core concepts",
      "questions": [
        {
          "id": "process-thread",
          "label": "Processes and threads",
          "text": "Explain the difference between a process and a thread.",
          "expectedAnswer": [
            "A process has its own memory space",
            "Threads share their process memory"
          ]
        }
      ]
    }
  ]
}
```


The editor can generate this format. See the [examples directory](examples/) for complete questionnaires. Section and question identifiers must be unique.

---

## 🔐 Storage and Offline Use

**Your data exists only in your browser and in the files you export.** The application has no backend, no database and no logs: GitHub Pages only serves static files, and no interview data is ever transmitted. Clearing your browser data erases it, so export a JSON backup to keep it.

The current questionnaire, answers, interview details and preferences are saved in `localStorage` for the current browser and origin. Named archives use IndexedDB. **Menu → Settings → Clear local data** resets the current interview and preferences. Named archives can be removed individually in **Saved interviews**. Export a JSON backup before clearing site data through the browser.

The interactive web charts use Chart.js 4.5.1, loaded on demand from jsDelivr. Scoring, notes, summaries and exports remain available if it cannot be loaded; report charts work offline. For a fully local setup, provide a local Chart.js file and update `CHART_CDN_URL` in `js/charts.js`.

When served over HTTP(S), a service worker caches the app shell so the application keeps working offline; Chart.js is cached after its first successful load. Opening `index.html` directly from disk still works, without the service worker.

---

## 🛠️ Development

Node.js 20 or newer is used for the test suite and tooling. No framework or build step is required:

```bash
npm test              # unit tests (Node.js test runner)
npm run test:coverage # unit tests with coverage
npm run lint          # syntax check of every script
```

For browser tests, install Playwright's dependencies and Chromium:

```bash
npm install
npx playwright install chromium
npm run test:dom
```

The unit tests run in GitHub Actions on Node.js 20, 22 and 24. The browser tests run in Chromium with Playwright.

### GitHub Pages

Before the first deployment, open the repository's [Pages settings](https://github.com/PHD59fr/interview-scorecard/settings/pages). Under **Build and deployment**, set **Source** to **GitHub Actions**. Then run **deploy-pages** from the **Actions** tab or push to `master`. Deployment is automatic, but only triggered when a published site file changes (`index.html`, styles, `js/`, `examples/`, `icons/`, `manifest.webmanifest`, `sw.js`) or the workflow itself; changes to the README, tests or other files do not redeploy. If `actions/configure-pages` returns **Get Pages site failed (404)**, check that Pages is enabled and that this source is selected.

| Path | Purpose |
| --- | --- |
| `index.html` | Application layout |
| `styles.css`, `workspace-menu.css`, `history-dialog.css` | Responsive styles for the app, menu and archive |
| `js/core.js` | Pure helpers: dates, levels, scoring, CSV, questionnaire normalization |
| `js/i18n.js` | English/French UI translations |
| `js/storage.js` | Preferences, localStorage persistence and status helpers |
| `js/charts.js` | Optional Chart.js loading and theme colours |
| `js/scorecard.js` | Scorecard, charts and PDF report |
| `js/editor.js` | Questionnaire editor, undo/redo and validation |
| `js/history.js` | Saved interviews (IndexedDB) and JSON export/import |
| `js/boot.js` | View switching, file loading and application boot |
| `sw.js`, `manifest.webmanifest` | Offline service worker and installable PWA metadata |
| `icons/` | Application icons |
| `examples/` | French and English questionnaires |
| `js/examples-data.js` | Bundled examples for quick loading, including when opening the app from disk; regenerate with `node scripts/update-examples.js` after editing examples |
| `tests/` | Node.js unit tests and Playwright browser tests |
| `.github/workflows/` | Continuous integration and GitHub Pages deployment |

---

## 📜 License

[MIT](LICENSE)
