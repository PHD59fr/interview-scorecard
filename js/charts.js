/* Pinned version, loaded on demand from jsDelivr. The scorecard works
   identically without it: if the CDN is unreachable the chart card simply
   never appears. Chart.js is MIT licensed (https://www.chartjs.org). */
const CHART_CDN_URL = 'https://cdn.jsdelivr.net/npm/chart.js@4.5.1/dist/chart.umd.min.js';
let chartLibraryPromise = null;
let domainChartInstance = null;
let ringChartInstance = null;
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
    /* A CORS response can be cached by the service worker; an opaque one cannot. */
    script.crossOrigin = 'anonymous';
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

/* Respects the operating system's reduced-motion setting. */
function chartAnimationDuration() {
  return typeof window !== 'undefined' && window.matchMedia
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 220;
}
