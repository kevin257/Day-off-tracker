// components/analytics.js

import { loadEntries } from '../data/storage.js';
import { getCurrentYearPeriod } from '../utils/dateUtils.js';

// Uses global t() translation function from app.js

export function renderAnalytics(containerId) {
  const container = document.getElementById(containerId);
  const settings = JSON.parse(localStorage.getItem('settings')) || { allowance: 15, resetDate: '01-01' };
  const { start, end } = getCurrentYearPeriod(settings.resetDate);

  const entries = loadEntries().filter(e => {
    const d = new Date(e.date);
    return d >= start && d < end;
  });

  const byCategory = {};
  const byMonth = {};

  entries.forEach(e => {
    // Category counts
    if (!byCategory[e.category]) byCategory[e.category] = 0;
    byCategory[e.category] += 1;

    // Month counts
    const d = new Date(e.date);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (!byMonth[ym]) byMonth[ym] = 0;
    byMonth[ym] += 1;
  });

  let html = `<h3>${t('analytics')}</h3>`;
  html += `<p><strong>${t('totalTaken')}</strong> ${entries.length}<br>`;
  html += `<strong>${t('remaining')}</strong> ${settings.allowance - entries.length}</p>`;

  html += `<h4>${t('byCategory')}</h4><ul>`;
  for (const cat in byCategory) {
    html += `<li>${cat}: ${byCategory[cat]}</li>`;
  }
  html += `</ul>`;

  html += `<h4>${t('byMonth')}</h4><ul>`;
  for (const ym in byMonth) {
    html += `<li>${ym}: ${byMonth[ym]}</li>`;
  }
  html += `</ul>`;

  container.innerHTML = html;
}
