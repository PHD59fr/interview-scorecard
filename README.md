# Interview Scorecard

Interview Scorecard is a browser-based application for creating questionnaires, conducting structured interviews, and sharing scored summaries. It runs with HTML, CSS, and JavaScript and stores the current interview in the browser.

## Getting started

Start a local web server from the project directory:

```bash
python3 -m http.server 8000
```

Open [localhost:8000](http://localhost:8000), select a questionnaire from the file picker, and start scoring. You can also create a questionnaire with **Open questionnaire editor**.

No build or runtime installation is required. The interface is in English, and the example questionnaires are available in French and English.

## Example questionnaires

| Questionnaire | French | English |
| --- | --- | --- |
| Customer service | [FR](examples/customer-service.fr.json) | [EN](examples/customer-service.en.json) |
| DevOps / SRE | [FR](examples/devops-sre.fr.json) | [EN](examples/devops-sre.en.json) |
| Software QA | [FR](examples/software-qa.fr.json) | [EN](examples/software-qa.en.json) |
| Data analyst | [FR](examples/data-analyst.fr.json) | [EN](examples/data-analyst.en.json) |
| Project manager | [FR](examples/project-manager.fr.json) | [EN](examples/project-manager.en.json) |
| Accountant | [FR](examples/accountant.fr.json) | [EN](examples/accountant.en.json) |

Import an example from the scorecard or the editor. Export your edited questionnaire as JSON to keep a reusable copy.

## Conduct an interview

Enter the candidate, interviewer, and interview date at the top of the scorecard. For each question, select a rating, record notes, and expand **Expected answer** when needed.

The summary shows progress, scores by domain, and weak points. Domain names link to their corresponding sections. The score overview contains the overall level, a ratings breakdown, and a radar chart when at least three domains contain questions.

Open **Settings** to choose a light or dark theme and a date format, either `DD-MM-YYYY` or `YYYY-MM-DD`. The chosen format applies to the interview date and the dates displayed in exports. The CSV export timestamp uses ISO 8601.

## Edit a questionnaire

The editor provides fields for the title, subtitle, scoring scale, labels, and overall levels. Add sections and questions, then select an item to edit its details. Drag the handles to reorder sections and questions or move questions between sections. The editing dialog also provides controls for moving items.

Changes are saved in the browser as you edit. Use **Export JSON** to download the questionnaire and import it again later.

Section and question identifiers must be unique. They are used to associate saved answers with questions. The editor normalizes identifiers and preserves associated answers when a question identifier is renamed.

## Scoring

Each question can be rated from zero to `meta.maxScorePerQuestion`, with a configurable label for each score. The maximum is constrained to 1 through 10. The overall percentage is calculated against the maximum score for all questions, including questions that have not yet been rated. The overall level remains pending until at least one question is rated.

`grading.globalLevels` assigns a label to each minimum percentage. A level starting at 0% is retained. Question colours reflect the score relative to the scale. Questions scoring at or below half of the maximum are included in weak points.

## Export results

- **Export CSV summary** downloads interview details, overall and domain scores, question statuses, and notes. Choose a comma or semicolon separator.
- **Print / PDF** opens an A4 report with the score overview, domain scores, ratings breakdown, weak points, and question recap. Use the browser print dialog to print it or save it as a PDF.
- **Export JSON** in the editor downloads the questionnaire structure for reuse.

The PDF includes a ratings doughnut and, when there are at least three domains with questions, a radar chart. These report charts work offline.

## Questionnaire format

A questionnaire contains metadata, grading settings, and sections. Each section contains questions with an identifier, a label, the question text, and expected answer points.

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

The editor can generate this format. See the [examples directory](examples/) for complete questionnaires.

## Browser storage

The questionnaire, interview answers, candidate details, and preferences are saved in `localStorage` for the current browser and origin. Export the questionnaire and results when you need files to share or retain independently of browser storage.

**Rebuild scorecard** asks for confirmation before clearing recorded scores and notes. Candidate, interviewer, and date are retained. Loading another questionnaire or creating a new one starts a fresh interview.

## Charts and offline use

The web charts use Chart.js 4.5.1, loaded on demand from jsDelivr. Scoring, notes, summaries, and exports remain available if the library cannot be loaded. For a fully local setup, provide a local Chart.js file and update `CHART_CDN_URL` in `app.js`.

## Development

The application has no framework or build step. Node.js is used for the test suite:

```bash
npm test
```

The same command runs in the GitHub Actions workflow with Node.js 22.

| Path | Purpose |
| --- | --- |
| `index.html` | Application layout |
| `styles.css` | Responsive styles and themes |
| `app.js` | Questionnaire editor, scoring, storage, and exports |
| `examples/` | French and English questionnaires |
| `tests/` | Tests using the Node.js test runner |
| `.github/workflows/` | Continuous integration |

## License

[MIT](LICENSE)
