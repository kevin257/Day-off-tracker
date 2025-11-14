// components/calendar.js

import { loadEntries, saveEntries } from '../data/storage.js';
import { getCurrentYearPeriod, formatDate } from '../utils/dateUtils.js';

let calendarContainer;
let currentMonthDate;
let rangeStart = null;

export function initCalendar(containerId) {
  calendarContainer = document.getElementById(containerId);
  currentMonthDate = new Date();
  currentMonthDate.setDate(1);
  renderCalendar();
}

function renderCalendar() {
  const settings = JSON.parse(localStorage.getItem('settings')) || { allowance: 15, resetDate: '01-01' };
  const { start: periodStart, end: periodEnd } = getCurrentYearPeriod(settings.resetDate);

  const entries = loadEntries();
  const periodEntries = entries.filter(e => {
    const d = new Date(e.date);
    return d >= periodStart && d < periodEnd;
  });

  const entryMap = {};
  periodEntries.forEach(e => {
    entryMap[e.date] = e;
  });

  const year = currentMonthDate.getFullYear();
  const month = currentMonthDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const startDayOfWeek = firstDay.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  calendarContainer.innerHTML = '';

  const header = document.createElement('div');
  header.classList.add('cal-header');
  const prevBtn = document.createElement('button');
  prevBtn.textContent = '<';
  prevBtn.onclick = () => { changeMonth(-1); };
  const nextBtn = document.createElement('button');
  nextBtn.textContent = '>';
  nextBtn.onclick = () => { changeMonth(1); };
  const title = document.createElement('span');
  title.textContent = `${year} ‑ ${month+1}`;
  header.append(prevBtn, title, nextBtn);
  calendarContainer.appendChild(header);

  const weekdayRow = document.createElement('div');
  weekdayRow.classList.add('cal-weekdays');
  ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].forEach(wd => {
    const wdEl = document.createElement('div');
    wdEl.textContent = wd;
    weekdayRow.appendChild(wdEl);
  });
  calendarContainer.appendChild(weekdayRow);

  const grid = document.createElement('div');
  grid.classList.add('cal-grid');
  for (let i = 0; i < startDayOfWeek; i++) {
    const blank = document.createElement('div');
    blank.classList.add('cal-day','blank');
    grid.appendChild(blank);
  }
  for (let date = 1; date <= daysInMonth; date++) {
    const dateStr = formatDate(new Date(year, month, date));
    const dayEl = document.createElement('div');
    dayEl.classList.add('cal-day');
    dayEl.textContent = date;

    if (entryMap[dateStr]) {
      dayEl.classList.add('taken');
      dayEl.title = `${entryMap[dateStr].category}: ${entryMap[dateStr].reason}`;
    }

    dayEl.onclick = () => handleDayClick(dateStr);

    grid.appendChild(dayEl);
  }
  calendarContainer.appendChild(grid);
}

function changeMonth(delta) {
  currentMonthDate.setMonth(currentMonthDate.getMonth() + delta);
  renderCalendar();
}

function handleDayClick(dateStr) {
  if (!rangeStart) {
    rangeStart = dateStr;
    alert(`Range start set to ${dateStr}. Now click end date.`);
    return;
  }
  const rangeEnd = dateStr;
  const [y1,m1,d1] = rangeStart.split('-').map(Number);
  const [y2,m2,d2] = rangeEnd.split('-').map(Number);
  const startDate = new Date(y1,m1-1,d1);
  const endDate = new Date(y2,m2-1,d2);
  const low = startDate <= endDate ? startDate : endDate;
  const high = startDate <= endDate ? endDate : startDate;

  const days = [];
  for (let d = new Date(low); d <= high; d.setDate(d.getDate()+1)) {
    days.push(formatDate(new Date(d)));
  }

  const reason = prompt(`Enter reason for days from ${formatDate(low)} to ${formatDate(high)}`);
  if (!reason) {
    rangeStart = null;
    return;
  }
  const category = prompt('Enter category (Vacation, Personal, Sick)', 'Vacation') || 'Vacation';

  days.forEach(dateStr2 => {
    addSingleDay(dateStr2, reason, category);
  });

  rangeStart = null;
  renderCalendar();
  // Trigger externally defined updates
  const evt = new Event('entriesChanged');
  window.dispatchEvent(evt);
}

function addSingleDay(dateStr, reason, category) {
  const entries = loadEntries();
  if (entries.some(e => e.date === dateStr)) {
    return;
  }

  const settings = JSON.parse(localStorage.getItem('settings')) || { allowance: 15, resetDate: '01-01' };
  const { start: pStart, end: pEnd } = getCurrentYearPeriod(settings.resetDate);
  const used = entries.filter(e => {
    const d = new Date(e.date);
    return d >= pStart && d < pEnd;
  });
  if (used.length >= settings.allowance) {
    alert("Cannot add more days; allowance reached.");
    return;
  }

  entries.push({
    date: dateStr,
    reason,
    category,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });
  saveEntries(entries);
}
