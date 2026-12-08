/* ------------------------------------------------------------------ */
/* Interview scorecard and report                                      */
/* ------------------------------------------------------------------ */

function renderRatingInputs(maxScore, labels, groupName) {
  let html = '';
  for (let score = maxScore; score >= 0; score -= 1) {
    html += '<label><input type="radio" name="' + escapeHtml(groupName) + '" value="' + score + '"> '
      + escapeHtml(labels[String(score)]) + '</label>';
  }
  return html;
}

/* N/A disables the rating buttons: the question is excluded from the
   denominator instead of being scored zero. */
function setQuestionNaState(questionEl, na) {
  questionEl.classList.toggle('na-marked', na);
  questionEl.querySelectorAll('input[type="radio"]').forEach((input) => {
    input.disabled = na;
    if (na) input.checked = false;
  });
}

function applySavedAnswer(questionEl, maxScore) {
  const saved = Object.hasOwn(interviewState.answers, questionEl.dataset.questionId) ? interviewState.answers[questionEl.dataset.questionId] : null;
  if (!saved || typeof saved !== 'object') return;

  const isNa = saved.na === true;
  const naInput = questionEl.querySelector('[data-na]');
  if (naInput) naInput.checked = isNa;
  setQuestionNaState(questionEl, isNa);

  const score = Number(saved.score);
  if (!isNa && saved.score !== null && saved.score !== undefined && Number.isInteger(score) && score >= 0 && score <= maxScore) {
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
  const answers = Object.create(null);
  const questions = [...document.querySelectorAll('#app .question')];

  questions.forEach((questionEl) => {
    const na = Boolean(questionEl.querySelector('[data-na]')?.checked);
    const checked = na ? null : questionEl.querySelector('input[type="radio"]:checked');
    const score = checked ? Number(checked.value) : null;
    const notes = toText(questionEl.querySelector('textarea').value);
    if (score === null && !na && !notes.trim()) return;
    answers[questionEl.dataset.questionId] = { score, notes, na };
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
/* Survives a rebuild (language, editor round trip); reset with the answers. */
let questionFilter = 'all';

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
          <label for="candidateInput">${t('Candidate')}</label>
          <input type="text" id="candidateInput" value="${escapeHtml(interviewState.candidate)}" placeholder="${t('Candidate name')}" />
        </div>
        <div class="form-row">
          <label for="interviewerInput">${t('Interviewer')}</label>
          <input type="text" id="interviewerInput" value="${escapeHtml(interviewState.interviewer)}" placeholder="${t('Interviewer name')}" />
        </div>
        <div class="form-row">
          <label for="interviewDateInput">${t('Interview date')}</label>
          <div class="interview-date-control">
            <input type="text" id="interviewDateInput" autocomplete="off" spellcheck="false" aria-describedby="interviewDateError" />
            <label class="interview-date-calendar">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
                <rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 4v4m8-4v4M4 11h16"/>
              </svg>
              <input type="date" id="interviewDatePicker" aria-label="${t('Choose interview date from calendar')}" value="${escapeHtml(interviewState.date)}" />
            </label>
          </div>
          <small class="interview-date-error" id="interviewDateError" role="status"></small>
        </div>
      </div>
    </header>
    <div class="layout">
      <aside class="summary">
        <div class="card">
          <h2>${t('Interview progress')}</h2>
          <div class="kpis">
            <div class="kpi"><span>${t('Score')}</span><strong id="totalScore">0 / ${totalMax}</strong></div>
            <div class="kpi"><span>${t('Completed')}</span><strong id="answeredCount">0 / ${totalQuestions}</strong></div>
          </div>
          <progress id="interviewProgress" max="${totalQuestions || 1}" value="0" aria-label="${t('Questions rated')}"></progress>
          <p id="saveStatus" class="save-status" role="status" aria-live="polite"></p>
          <p id="scoreAnnouncement" class="visually-hidden" aria-live="polite"></p>
        </div>
        <div class="card">
          <h2>${t('Levels by domain')}</h2>
          <ul id="domainLevels" class="domain-links">
            ${questionnaire.sections.map((section, index) => `<li><a href="#interview-section-${index}"><strong>${escapeHtml(section.title)}</strong><small></small></a></li>`).join('')}
          </ul>
          <div class="filter-row">
            <label for="questionFilter">${t('Show:')}</label>
            <select id="questionFilter">
              <option value="all">${t('All questions')}</option>
              <option value="unrated">${t('Only unrated')}</option>
              <option value="weak">${t('Only weak points')}</option>
              <option value="na">${t('Only N/A')}</option>
            </select>
          </div>
        </div>
        <div class="card">
          <h2>${t('Weak points')}</h2>
          <ul id="weaknesses" class="compact-list">
            <li>${t('No weak points identified.')}</li>
          </ul>
        </div>
      </aside>
      <main class="main" id="questionnaire"></main>
    </div>
    <section class="card chart-card" id="chartCard">
      <h2>${t('Score overview')}</h2>
      <div class="chart-grid chart-grid-no-radar" id="chartGrid">
        <div class="chart-verdict">
          <span class="chart-verdict-caption">${t('Overall level')}</span>
          <strong class="chart-verdict-rate" id="ratio">0%</strong>
          <span class="chart-verdict-level" id="globalLevel">${t('Pending')}</span>
        </div>
        <div class="chart-radar" hidden>
          <div class="chart-box">
            <canvas id="domainChart" role="img" aria-label="${t('Score percentage by domain')}"></canvas>
          </div>
          <ol class="chart-domain-key" aria-label="${t('Radar axis labels')}"></ol>
        </div>
        <div class="chart-box chart-box-ring" hidden>
          <canvas id="distributionChart" role="img" aria-label="${t('Answer breakdown by grade')}"></canvas>
        </div>
      </div>
    </section>
    <section class="card recap-card">
      <div class="recap-heading">
        <h2 id="recapTitle">${t('HR summary')}</h2>
        <div class="toolbar">
          <button id="exportPdfBtn" type="button">${t('Print / PDF')}</button>
          <button id="exportResultBtn" type="button">${t('Export CSV summary')}</button>
          <button id="exportJsonBtn" type="button">${t('Export JSON summary')}</button>
        </div>
      </div>
      <dialog id="csvSeparatorDialog" class="csv-separator-dialog" aria-labelledby="csvSeparatorTitle">
        <form method="dialog">
          <h3 id="csvSeparatorTitle">${t('Choose CSV separator')}</h3>
          <p>${t('Which separator should this export use?')}</p>
          <p class="helper">${t('For Excel: usually the semicolon with French regional settings, the comma with English ones.')}</p>
          <div class="csv-separator-actions">
            <button type="button" data-csv-delimiter=";">${t('Semicolon (;)')}</button>
            <button type="button" data-csv-delimiter=",">${t('Comma (,)')}</button>
          </div>
          <label class="na-toggle"><input type="checkbox" id="rememberCsvSeparator"> ${t('Remember this choice')}</label>
          <button class="dialog-cancel" value="cancel">${t('Cancel')}</button>
        </form>
      </dialog>
      <div class="table-wrap" role="region" aria-labelledby="recapTitle" tabindex="0">
        <table class="recap-table">
          <thead>
            <tr>
              <th>${t('Question')}</th>
              <th>${t('Domain')}</th>
              <th>${t('Status')}</th>
              <th>${t('Points')}</th>
              <th>${t('Answer / notes')}</th>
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
          <summary>${t('Expected answer')}</summary>
          <ul>${question.expectedAnswer.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>
        </details>` : ''}
        <div class="question-assessment">
          <span class="assessment-label">${t('Rating')}</span>
        <div class="rating" role="radiogroup" aria-label="${escapeHtml(t('Score for {question}', { question: question.label || t('this question') }))}">${renderRatingInputs(maxScore, labels, 'q-' + sIndex + '-' + qIndex)}</div>
          <label class="na-toggle"><input type="checkbox" data-na> ${t('N/A')}</label>
          <label class="note-field"><span class="assessment-label">${t('Interview notes')}</span>
            <textarea aria-label="${escapeHtml(t('Observed answer / recruiter notes for {question}', { question: question.label || t('this question') }))}" placeholder="${t('Record the candidate’s answer or your observations')}"></textarea>
          </label>
        </div>
      `;

      applySavedAnswer(questionEl, maxScore);
      sectionEl.appendChild(questionEl);
    });

    questionnaireEl.appendChild(sectionEl);
  });

  const filterEmptyEl = document.createElement('div');
  filterEmptyEl.className = 'filter-empty hidden';
  filterEmptyEl.setAttribute('role', 'status');
  questionnaireEl.appendChild(filterEmptyEl);
  const filterEmptyMessages = {
    unrated: 'No unrated questions.',
    weak: 'No weak points.',
    na: 'No N/A questions.'
  };

  function getQuestionScore(questionEl) {
    if (questionEl.querySelector('[data-na]')?.checked) return null;
    const checked = questionEl.querySelector('input[type="radio"]:checked');
    return checked ? Number(checked.value) : null;
  }

  function collectResult() {
    const questions = [...document.querySelectorAll('#app .question')];
    const responses = questions.map((questionEl) => {
      const na = Boolean(questionEl.querySelector('[data-na]')?.checked);
      const score = getQuestionScore(questionEl);
      const notes = toText(questionEl.querySelector('textarea').value).trim();
      return {
        questionId: questionEl.dataset.questionId,
        sectionId: questionEl.dataset.sectionId,
        questionLabel: questionEl.dataset.label,
        questionText: questionEl.dataset.text,
        domain: questionEl.dataset.domain,
        points: score,
        na,
        status: na ? t('N/A') : score === null ? t('Not rated') : labels[String(score)],
        notes
      };
    });

    const totalScore = responses.reduce((sum, item) => sum + (item.points ?? 0), 0);
    /* N/A questions leave the denominator; unrated ones still count as zero,
       which is the documented behaviour of the overall percentage. */
    const activeMax = responses.filter((item) => !item.na).length * maxScore;
    const ratio = activeMax ? Math.round((totalScore / activeMax) * 100) : null;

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
        totalMax: activeMax,
        ratio,
        level: responses.some((item) => item.points !== null) ? getLevel(questionnaire.grading.globalLevels, ratio) : null
      },
      byDomain,
      responses
    };
  }

  /* Reads the same collectResult() as the sidebar and the CSV, so the chart
     can never disagree with them. */
  function distributionLabels() {
    return { unratedLabel: t('Not rated'), naLabel: t('N/A') };
  }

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
        label: t('Score') + ' %',
        data: radarDomains.map((domain) => domain.percent),
        borderColor: colors.accent,
        backgroundColor: withAlpha(colors.accent, 0.18),
        borderWidth: 2,
        pointBackgroundColor: radarDomains.map((domain) => domain.level === null ? colors.neutral : bands[levelBand(levels, domain.percent)]),
        pointBorderColor: colors.accent,
        pointRadius: 4,
        pointHoverRadius: 7
      }]
    };

    const compactRadar = window.matchMedia('(max-width: 539px)');
    const radarOptions = {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: chartAnimationDuration() },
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
                ? domain.score + ' / ' + domain.max + ' (' + domain.percent + '%) - ' + (domain.level ?? t('Pending'))
                : '';
            }
          }
        }
      }
    };

    const distribution = gradeDistribution(result.responses, maxScore, labels, distributionLabels());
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
      animation: { duration: chartAnimationDuration() },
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
              const slice = gradeDistribution(currentResult.responses, maxScore, labels, distributionLabels())[context.dataIndex];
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

  function exportResultJson() {
    if (!syncInterviewMetaFromForm()) return;
    const blob = new Blob([JSON.stringify(collectResult(), null, 2)], { type: 'application/json' });
    triggerDownload(blob, interviewExportBaseName() + '.json');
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
        band: domain.level === null ? 'none' : levelBand(questionnaire.grading.globalLevels, domain.percent),
        description: escapeHtml(domain.domain + ': ' + domain.percent + '%'),
        label: `<text class="pdf-radar-label" x="${x}" y="${y + 3 - (lines.length - 1) * 5.5}" text-anchor="${textAnchor}">${text}</text>`
      };
    });

    return `<svg class="pdf-radar" viewBox="0 0 360 152" role="img" aria-label="${escapeHtml(t('Score percentage by domain'))}">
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
        <text class="pdf-donut-caption" x="54" y="68" text-anchor="middle">${totalQuestions === 1 ? t('Question') : t('Questions')}</text>
      </svg>
      <ul class="pdf-breakdown">${legend}</ul>
    </div>`;
  }

  function buildPdfReport(result) {
    const { meta, summary, responses, byDomain } = result;
    const rated = responses.filter((response) => response.points !== null && !response.na);
    const activeTotal = responses.filter((response) => !response.na).length;
    const verdictBand = rated.length ? levelBand(questionnaire.grading.globalLevels, summary.ratio) : 'none';
    const verdict = rated.length ? summary.level : summary.totalQuestions && !summary.totalMax ? t('N/A') : t('Pending');
    const distribution = gradeDistribution(responses, maxScore, labels, distributionLabels());
    const radarDomains = byDomain.filter((domain) => domain.max > 0);
    const numberedRadar = radarDomains.length > 8;
    const radar = renderPdfRadar(radarDomains, numberedRadar);
    const radarIndices = numberedRadar
      ? new Map(radarDomains.map((domain, index) => [domain, index + 1]))
      : new Map();
    const weakPoints = rated.filter((response) => isWeakScore(response.points, maxScore));

    const generatedAt = new Date(meta.exportedAt);
    const metaField = (label, value) =>
      `<div><dt>${label}</dt><dd>${escapeHtml(value || t('Not specified'))}</dd></div>`;
    const status = (band, text) => `<span class="pdf-status pdf-${band}">${escapeHtml(text)}</span>`;
    const domainRows = byDomain.map((domain) => {
      const band = domain.level !== null ? levelBand(questionnaire.grading.globalLevels, domain.percent) : 'none';
      const axis = radarIndices.get(domain);
      return `<tr>
        <th scope="row">${axis ? axis + '. ' : ''}${escapeHtml(domain.domain)}</th>
        <td class="pdf-number">${domain.score} / ${domain.max}</td>
        <td>${domain.max ? `<div class="pdf-rate"><span class="pdf-bar" aria-hidden="true"><i class="pdf-${band}" style="width:${domain.percent}%"></i></span><strong>${domain.percent}%</strong></div>` : escapeHtml(t('N/A'))}</td>
        <td>${status(band, domain.level ?? (domain.max ? t('Pending') : t('N/A')))}</td>
      </tr>`;
    }).join('');
    const breakdown = renderPdfDistribution(distribution, summary.totalQuestions);
    const weakRows = weakPoints.map((response) =>
      `<li><span>${escapeHtml(response.questionLabel || response.questionText)}<small>${escapeHtml(response.domain)}</small></span><strong class="pdf-${scoreBand(response.points, maxScore)}">${response.points} / ${maxScore}</strong></li>`
    ).join('');
    const recapRows = responses.map((response) => {
      const band = response.na || response.points === null ? 'none' : scoreBand(response.points, maxScore);
      return `<tr>
        <th scope="row">${escapeHtml(response.questionLabel || response.questionText)}</th>
        <td>${escapeHtml(response.domain)}</td>
        <td class="pdf-rating pdf-${band}">${escapeHtml(response.status)}</td>
        <td class="pdf-number">${response.na ? '<span aria-label="' + escapeHtml(t('N/A')) + '">N/A</span>' : response.points === null ? '<span aria-label="' + escapeHtml(t('Not rated')) + '">-</span>' : response.points + ' / ' + maxScore}</td>
        <td class="pdf-notes">${response.notes ? escapeHtml(response.notes) : '<span class="pdf-muted">' + t('No notes') + '</span>'}</td>
      </tr>`;
    }).join('');

    const report = document.createElement('article');
    report.className = 'pdf-document';
    report.innerHTML = `
      <header class="pdf-header">
        <div class="pdf-masthead">
          <p>${t('Interview report')}</p>
          <h1>${escapeHtml(meta.title)}</h1>
          ${meta.subtitle ? `<p class="pdf-subtitle">${escapeHtml(meta.subtitle)}</p>` : ''}
        </div>
        <dl class="pdf-meta">
          ${metaField(t('Candidate'), meta.candidate)}
          ${metaField(t('Interviewer'), meta.interviewer)}
          ${metaField(t('Interview date'), formatInterviewDate(meta.interviewDate, preferences.dateFormat))}
          ${metaField(t('Generated'), formatInterviewDate(localIsoDate(generatedAt), preferences.dateFormat))}
        </dl>
      </header>
      <section class="pdf-section">
        <h2>${t('Overall result')}</h2>
        <dl class="pdf-summary">
          <div class="pdf-verdict pdf-${verdictBand}"><dt>${t('Level')}</dt><dd>${escapeHtml(verdict)}</dd></div>
          <div><dt>${t('Score')}</dt><dd>${summary.totalScore} / ${summary.totalMax}</dd></div>
          <div><dt>${t('Rate')}</dt><dd>${summary.ratio === null ? t('N/A') : summary.ratio + '%'}</dd></div>
          <div><dt>${t('Rated')}</dt><dd>${rated.length} / ${activeTotal}</dd></div>
        </dl>
      </section>
      ${domainRows ? `<section class="pdf-section" data-print-items="tbody">
        <h2>${t('Results by domain')}</h2>
        <table class="pdf-domain-table">
          <colgroup><col style="width:34%"><col style="width:14%"><col style="width:26%"><col style="width:26%"></colgroup>
          <thead><tr><th scope="col">${t('Domain')}</th><th scope="col">${t('Score')}</th><th scope="col">${t('Rate')}</th><th scope="col">${t('Level')}</th></tr></thead>
          <tbody>${domainRows}</tbody>
        </table>
      </section>` : ''}
      ${breakdown ? `<section class="pdf-section${radar ? ' pdf-charts' : ''}">
        ${radar ? `<div><h2>${t('Domain radar')}</h2>${radar}</div>` : ''}
        <div>
          <h2>${t('Ratings breakdown')}</h2>
          ${breakdown}
        </div>
      </section>` : ''}
      <section class="pdf-section" ${weakRows ? 'data-print-items="ul"' : ''}>
        <h2>${t('Weak points')}</h2>
        ${weakRows ? `<ul class="pdf-weak-points">${weakRows}</ul>` : '<p class="pdf-muted">' + t('No weak points identified.') + '</p>'}
      </section>
      <section class="pdf-section pdf-recap" ${recapRows ? 'data-print-items="tbody"' : ''}>
        <h2>${t('Question-by-question recap')}</h2>
        ${recapRows ? `<table class="pdf-recap-table">
          <colgroup><col style="width:23%"><col style="width:16%"><col style="width:15%"><col style="width:8%"><col style="width:38%"></colgroup>
          <thead><tr><th scope="col">${t('Question')}</th><th scope="col">${t('Domain')}</th><th scope="col">${t('Rating')}</th><th scope="col">${t('Points')}</th><th scope="col">${t('Recruiter notes')}</th></tr></thead>
          <tbody>${recapRows}</tbody>
        </table>` : '<p class="pdf-muted">' + t('No questions in this interview.') + '</p>'}
      </section>`;
    return report;
  }

  function paginatePdfReport(report, preview) {
    const doc = preview.ownerDocument;
    const pages = [];
    const minimumOpeningRows = 5;
    const minimumSplitRows = 2;
    const projectLink = '<a href="https://github.com/PHD59fr/interview-scorecard"><svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82A7.65 7.65 0 0 1 8 3.86c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg><span>PHD59fr/interview-scorecard</span></a>';
    const addPage = () => {
      const page = doc.createElement('section');
      page.className = 'print-page';
      const content = doc.createElement('article');
      content.className = report.className;
      const footer = doc.createElement('footer');
      footer.className = 'pdf-footer';
      footer.innerHTML = projectLink + '<span></span>';
      page.append(content, footer);
      preview.appendChild(page);
      const layout = { page, content, footer };
      pages.push(layout);
      return layout;
    };
    const fits = ({ content, footer }) => content.getBoundingClientRect().bottom + 8 <= footer.getBoundingClientRect().top + 0.5;
    const usePrintFlow = () => {
      const page = doc.createElement('section');
      page.className = 'print-page print-flow';
      report.querySelectorAll('[data-print-items]').forEach((section) => {
        const items = [...section.querySelector(section.dataset.printItems).children];
        const openingRows = Math.min(items.length, minimumOpeningRows);
        items.slice(0, openingRows - 1).forEach((item) => item.classList.add('pdf-keep-with-next'));
      });
      const flowFooter = doc.createElement('footer');
      flowFooter.className = 'pdf-footer pdf-flow-footer';
      flowFooter.innerHTML = projectLink;
      page.append(report, flowFooter);
      preview.replaceChildren(page);
    };

    let current = addPage();
    for (const section of [...report.cloneNode(true).children]) {
      // Measure the whole section before deciding that any rows need to split.
      const previous = current;
      const followsContent = current.content.childElementCount > 0;
      current.content.append(section);
      if (fits(current)) continue;

      if (followsContent) {
        current = addPage();
        current.content.append(section);
        if (fits(current)) continue;
        // The section exceeds a full page. Reuse the space on the previous page
        // if there is enough room to make a useful start.
        current.page.remove();
        pages.pop();
        current = previous;
        current.content.append(section);
      }

      const itemSelector = section.dataset.printItems;
      if (!itemSelector) return usePrintFlow();

      let list = section.querySelector(itemSelector);
      const items = [...list.children];
      list.replaceChildren();
      const continuation = section.cloneNode(true);
      const heading = continuation.querySelector('h2');
      heading.textContent = t('{section} (continued)', { section: heading.textContent });

      if (followsContent) {
        list.append(...items.slice(0, minimumOpeningRows));
        if (!fits(current)) {
          current = addPage();
          current.content.append(section);
        }
        list.replaceChildren();
      }

      for (const [index, item] of items.entries()) {
        list.append(item);
        if (fits(current)) continue;

        item.remove();
        if (!list.childElementCount) return usePrintFlow();

        current = addPage();
        const nextBlock = continuation.cloneNode(true);
        const nextList = nextBlock.querySelector(itemSelector);
        nextList.append(item);
        current.content.append(nextBlock);
        if (!fits(current)) return usePrintFlow();

        // Avoid a continuation with just the last row when the final two can
        // share a page and the previous part still has at least two rows.
        if (index === items.length - 1 && list.childElementCount > minimumSplitRows) {
          const previousItem = list.lastElementChild;
          nextList.prepend(previousItem);
          if (!fits(current)) list.append(previousItem);
        }
        list = nextList;
      }
    }

    pages.forEach(({ footer }, index) => {
      footer.lastElementChild.textContent = (index + 1) + ' / ' + pages.length;
    });
  }

  function exportResultPdf() {
    if (!validateInterviewDate(true)) return;
    const printWindow = window.open('', 'scorecard-pdf');
    if (!printWindow) {
      window.alert(t('The print window was blocked. Allow pop-ups for this page and try again.'));
      return;
    }

    const report = buildPdfReport(collectResult());
    const title = escapeHtml(interviewExportBaseName());
    const doc = printWindow.document;
    doc.open();
    doc.write(`<!doctype html>
      <html lang="${getLanguage()}"><head><meta charset="utf-8"><title>${title}</title>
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
        .print-flow .pdf-section { break-inside: avoid; }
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
          <strong>${t('A4 print preview')}</strong>
          <button id="printNow" type="button" disabled>${t('Print / Save as PDF')}</button>
        </div></header>
        <main id="printPreview"></main>
      </body></html>`);
    doc.close();

    const button = doc.getElementById('printNow');
    button.addEventListener('click', () => printWindow.print());
    /* rAF is paused in hidden windows (a popup can open in the background),
       so a timeout fallback guarantees the preview is paginated once. */
    let paginated = false;
    const paginate = () => {
      if (paginated) return;
      paginated = true;
      if (printWindow.closed || printWindow.document.getElementById('printNow') !== button) return;
      paginatePdfReport(report, doc.getElementById('printPreview'));
      button.disabled = false;
    };
    printWindow.requestAnimationFrame(paginate);
    printWindow.setTimeout(paginate, 150);
  }

  function applyQuestionFilter() {
    let totalVisible = 0;
    document.querySelectorAll('#app .section-card').forEach((sectionEl) => {
      let visible = 0;
      sectionEl.querySelectorAll('.question').forEach((questionEl) => {
        const score = getQuestionScore(questionEl);
        const na = Boolean(questionEl.querySelector('[data-na]')?.checked);
        let show = true;
        if (questionFilter === 'unrated') show = score === null && !na;
        if (questionFilter === 'weak') show = score !== null && isWeakScore(score, maxScore);
        if (questionFilter === 'na') show = na;
        questionEl.classList.toggle('is-filtered', !show);
        if (show) visible += 1;
      });
      sectionEl.classList.toggle('is-filtered', visible === 0);
      totalVisible += visible;
    });
    const message = filterEmptyMessages[questionFilter];
    filterEmptyEl.textContent = message ? t(message) : '';
    filterEmptyEl.classList.toggle('hidden', totalVisible > 0 || !message);
  }

  function update() {
    const questions = [...document.querySelectorAll('#app .question')];
    const result = collectResult();
    const answered = result.responses.filter((response) => response.points !== null || response.na).length;
    const ratedCount = result.responses.filter((response) => response.points !== null).length;
    const totalScore = result.summary.totalScore;
    const weaknesses = [];

    questions.forEach((questionEl) => {
      const score = getQuestionScore(questionEl);
      const na = Boolean(questionEl.querySelector('[data-na]')?.checked);

      /* Clears any previous score-* band whatever the scale is. */
      Array.from(questionEl.classList).forEach((className) => {
        if (className.startsWith('score-')) questionEl.classList.remove(className);
      });

      if (na) {
        questionEl.classList.add('score-unrated');
      } else if (score !== null) {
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
    document.getElementById('totalScore').textContent = totalScore + ' / ' + result.summary.totalMax;
    const progress = document.getElementById('interviewProgress');
    progress.value = answered;
    progress.setAttribute('aria-valuetext', answered + ' / ' + totalQuestions);
    document.getElementById('answeredCount').textContent = answered + ' / ' + totalQuestions;
    document.getElementById('ratio').textContent = ratio === null ? t('N/A') : ratio + '%';

    /* "Pending" means nothing has been rated yet, not "rated zero everywhere". */
    const levelEl = document.getElementById('globalLevel');
    const rated = ratedCount > 0;
    levelEl.textContent = rated ? getLevel(questionnaire.grading.globalLevels, ratio) : totalQuestions && ratio === null ? t('N/A') : t('Pending');
    /* Same colour rule as the radar points, so the verdict and the shape agree. */
    levelEl.className = 'chart-verdict-level' + (rated ? ' level-' + levelBand(questionnaire.grading.globalLevels, ratio) : '');

    const announcement = document.getElementById('scoreAnnouncement');
    if (announcement) {
      const nextAnnouncement = ratio === null ? t('N/A') : t('Score {score} of {max}, {percent}%, {answered} of {total} questions answered.', {
        score: totalScore,
        max: result.summary.totalMax,
        percent: ratio,
        answered,
        total: totalQuestions
      });
      if (announcement.textContent !== nextAnnouncement) announcement.textContent = nextAnnouncement;
    }

    /* Owned here, not in renderCharts: that one never runs without the CDN, and
       a card showing a lone 0% would be worse than no card at all. */
    document.getElementById('chartCard').classList.toggle('hidden', totalQuestions === 0);

    const weakUl = document.getElementById('weaknesses');
    weakUl.innerHTML = weaknesses.length
      ? weaknesses.map((item) => `<li>${escapeHtml(item)}</li>`).join('')
      : `<li>${t('No weak points identified.')}</li>`;

    const domainLevels = document.getElementById('domainLevels');

    document.querySelectorAll('#app .section-card').forEach((sectionEl, index) => {
      const sectionQuestions = [...sectionEl.querySelectorAll('.question')];
      const activeQuestions = sectionQuestions.filter((questionEl) => !questionEl.querySelector('[data-na]')?.checked);
      const max = activeQuestions.length * maxScore;
      const score = activeQuestions.reduce((sum, questionEl) => sum + (getQuestionScore(questionEl) ?? 0), 0);
      const percent = max ? Math.round((score / max) * 100) : 0;
      sectionEl.querySelector('[data-section-score]').textContent = max
        ? score + ' / ' + max + ' (' + percent + '%)'
        : t('N/A');
      sectionEl.querySelector('[data-section-score]').classList.toggle('status-na', max === 0);

      const hasAnswer = sectionQuestions.some((questionEl) => questionEl.querySelector('input[type="radio"]:checked'));
      domainLevels.children[index].querySelector('small').textContent = !max ? t('N/A') : hasAnswer
        ? percent + '% · ' + getLevel(questionnaire.grading.globalLevels, percent)
        : t('Not rated');
    });

    const recapBody = document.getElementById('recapTableBody');
    recapBody.innerHTML = questions.map((questionEl) => {
      const na = Boolean(questionEl.querySelector('[data-na]')?.checked);
      const score = getQuestionScore(questionEl);
      return recapRow({
        label: questionEl.dataset.label,
        domain: questionEl.dataset.domain,
        status: na ? t('N/A') : score === null ? t('Not rated') : labels[String(score)],
        statusClass: statusClass(score, maxScore, na),
        points: na ? t('N/A') : score === null ? '-' : String(score),
        notes: toText(questionEl.querySelector('textarea').value).trim(),
        emptyNotes: t('No notes')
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
        if (questionnaireEl.isConnected) update();
      }, 200);
    };
  })();

  document.querySelectorAll('#app input[type="radio"]').forEach((input) => {
    input.addEventListener('change', update);
  });

  document.querySelectorAll('#app [data-na]').forEach((checkbox) => {
    checkbox.addEventListener('change', () => {
      setQuestionNaState(checkbox.closest('.question'), checkbox.checked);
      update();
    });
  });

  /* Digits rate the question the user is focused on; text fields keep their
     normal typing behaviour. */
  let lastOne = { question: null, time: 0 };
  questionnaireEl.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target.matches('textarea, input[type="text"], input[type="date"], select')) return;
    if (!/^\d$/.test(event.key)) return;
    const questionEl = event.target.closest('.question');
    if (!questionEl) return;
    let score = Number(event.key);
    /* "1" then "0" in quick succession rates 10. */
    if (maxScore === 10 && score === 0 && lastOne.question === questionEl && event.timeStamp - lastOne.time < 800) score = 10;
    lastOne = { question: score === 1 ? questionEl : null, time: event.timeStamp };
    if (score > maxScore) return;
    const input = questionEl.querySelector('input[type="radio"][value="' + score + '"]');
    if (!input || input.disabled) return;
    input.checked = true;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    event.preventDefault();
  });

  const filterSelect = document.getElementById('questionFilter');
  if (filterSelect) {
    filterSelect.value = questionFilter;
    filterSelect.addEventListener('change', () => {
      questionFilter = filterSelect.value;
      applyQuestionFilter();
    });
  }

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
      if (!validateInterviewDate(true)) return;
      if (preferences.csvDelimiter === ',' || preferences.csvDelimiter === ';') {
        exportResultCsv(preferences.csvDelimiter);
      } else {
        csvSeparatorDialog.showModal();
      }
    });
  }

  if (csvSeparatorDialog) {
    csvSeparatorDialog.querySelectorAll('[data-csv-delimiter]').forEach((button) => {
      button.addEventListener('click', () => {
        const remember = document.getElementById('rememberCsvSeparator');
        if (remember?.checked) {
          preferences.csvDelimiter = button.dataset.csvDelimiter === ',' ? ',' : ';';
          savePreferences();
          const csvPreference = document.getElementById('csvSeparatorPreference');
          if (csvPreference) csvPreference.value = preferences.csvDelimiter;
        }
        exportResultCsv(button.dataset.csvDelimiter);
        csvSeparatorDialog.close();
      });
    });
  }

  const exportJsonBtn = document.getElementById('exportJsonBtn');
  if (exportJsonBtn) {
    exportJsonBtn.addEventListener('click', exportResultJson);
  }

  const exportPdfBtn = document.getElementById('exportPdfBtn');
  if (exportPdfBtn) {
    exportPdfBtn.addEventListener('click', exportResultPdf);
  }

  questionnaireEl.addEventListener('themechange', renderCharts);
  refreshInterviewDateField();
  update();
  /* Not part of update(): a question must not vanish while it is being rated. */
  applyQuestionFilter();

  /* The chart library is fetched once, after the scorecard is interactive, so
     a slow or unreachable CDN can never delay an interview. */
  ensureChartLibrary().then((Chart) => {
    if (Chart && questionnaireEl.isConnected) renderCharts();
  });
}
