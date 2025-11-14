// app.js

import { loadEntries, saveEntries } from './data/storage.js';
import { getCurrentYearPeriod, formatDate } from './utils/dateUtils.js';
import { initCalendar } from './components/calendar.js';
import { renderAnalytics } from './components/analytics.js';

const settingsKey = 'settings';

function loadSettings() {
  const settings = JSON.parse(localStorage.getItem(settingsKey)) || {
    allowance: 15,
    resetDate: '01-01'
  };
  document.getElementById('allowanceInput').value = settings.allowance;
  document.getElementById('resetDateInput').value = settings.resetDate;
  return settings;
}

function saveSettings() {
  const allowance = parseInt(document.getElementById('allowanceInput').value, 10);
  const resetDate = document.getElementById('resetDateInput').value;
  const settings = { allowance, resetDate };
  localStorage.setItem(settingsKey, JSON.stringify(settings));
  updateStatus();
  // Trigger updates
  window.dispatchEvent(new Event('entriesChanged'));
}

function getCurrentEntriesInPeriod() {
  const settings = loadSettings();
  const { start, end } = getCurrentYearPeriod(settings.resetDate);
  return loadEntries().filter(e => {
    const d = new Date(e.date);
    return d >= start && d < end;
  });
}

function updateStatus() {
  const settings = loadSettings();
  const usedEntries = getCurrentEntriesInPeriod();
  const remaining = settings.allowance - usedEntries.length;
  document.getElementById('remainingDays').innerText = `Remaining Days: ${remaining} / ${settings.allowance}`;
}

function updateList() {
  const list = document.getElementById('dayOffList');
  list.innerHTML = '';
  const entries = loadEntries().sort((a, b) => new Date(a.date) - new Date(b.date));

  entries.forEach(entry => {
    const li = document.createElement('li');
    li.innerHTML = `
      <strong>${entry.date}</strong> — ${entry.reason} [${entry.category}]
      <br><small>Created: ${new Date(entry.createdAt).toLocaleString()}</small>
      <br><small>Updated: ${new Date(entry.updatedAt).toLocaleString()}</small>
      <br>
      <button data-date="${entry.date}" class="edit-btn">Edit</button>
      <button data-date="${entry.date}" class="delete-btn">Delete</button>
    `;
    list.appendChild(li);
  });

  list.querySelectorAll('.edit-btn').forEach(btn => {
    btn.addEventListener('click', (ev) => {
      const date = ev.target.getAttribute('data-date');
      editEntry(date);
    });
  });
  list.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', (ev) => {
      const date = ev.target.getAttribute('data-date');
      deleteEntry(date);
    });
  });
}

let currentEditDate = null;

function editEntry(dateStr) {
  const entries = loadEntries();
  const entry = entries.find(e => e.date === dateStr);
  if (!entry) return;

  const newReason = prompt('Edit reason:', entry.reason);
  if (newReason === null) return; // cancelled
  const newCategory = prompt('Edit category (Vacation, Personal, Sick):', entry.category);
  if (newCategory === null) return;

  entry.reason = newReason;
  entry.category = newCategory;
  entry.updatedAt = new Date().toISOString();
  saveEntries(entries);
  updateList();
  updateStatus();

  window.dispatchEvent(new Event('entriesChanged'));
}

function deleteEntry(dateStr) {
  if (!confirm(`Delete day off for ${dateStr}?`)) return;
  let entries = loadEntries();
  entries = entries.filter(e => e.date !== dateStr);
  saveEntries(entries);
  updateList();
  updateStatus();

  window.dispatchEvent(new Event('entriesChanged'));
}

function addDayOffEntry(dateStr, reason, category) {
  const entries = loadEntries();
  if (entries.some(e => e.date === dateStr)) {
    alert("You already marked this day.");
    return;
  }

  const settings = loadSettings();
  const { start, end } = getCurrentYearPeriod(settings.resetDate);
  const used = entries.filter(e => {
    const d = new Date(e.date);
    return d >= start && d < end;
  });

  if (used.length >= settings.allowance) {
    alert("You have reached your allowance limit!");
    return;
  }

  const entry = {
    date: dateStr,
    reason,
    category,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  entries.push(entry);
  saveEntries(entries);
  updateStatus();
  updateList();

  window.dispatchEvent(new Event('entriesChanged'));
}

document.getElementById('saveSettings').addEventListener('click', () => {
  saveSettings();
});

document.getElementById('addDayOff').addEventListener('click', () => {
  const date = document.getElementById('dayOffPicker').value;
  const reason = document.getElementById('reasonInput').value.trim();
  const category = document.getElementById('categoryInput').value;
  if (!date || !reason || !category) {
    alert("Please complete all fields.");
    return;
  }
  addDayOffEntry(date, reason, category);
  document.getElementById('reasonInput').value = '';
  document.getElementById('dayOffPicker').value = '';
});

window.addEventListener('DOMContentLoaded', () => {
  loadSettings();
  updateStatus();
  updateList();
  initCalendar('calendarContainer');
  renderAnalytics('analyticsContainer');
});

window.addEventListener('entriesChanged', () => {
  updateStatus();
  updateList();
  renderAnalytics('analyticsContainer');
});
