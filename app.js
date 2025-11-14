// app.js

import { loadEntries, saveEntries } from './data/storage.js';
import { getCurrentYearPeriod, formatDate } from './utils/dateUtils.js';
import { initCalendar } from './components/calendar.js';
import { renderAnalytics } from './components/analytics.js';

// --- Translations ---
const translations = {
  en: {
    title: "Days Off Tracker",
    settings: "Settings",
    allowance: "Annual Allowance",
    resetDate: "Reset Date (MM‑DD)",
    saveSettings: "Save Settings",
    selectDay: "Select a Day Off",
    reasonPlaceholder: "Reason (e.g., Vacation)",
    addDay: "Add Day Off",
    status: "Status",
    remainingDays: "Remaining Days",
    daysTaken: "Days Taken",
    calendar: "Calendar View",
    analytics: "Analytics",
    totalTaken: "Total days taken:",
    remaining: "Remaining days:",
    byCategory: "By Category",
    byMonth: "By Month",
    edit: "Edit",
    delete: "Delete"
  },
  es: {
    title: "Seguimiento de Días Libres",
    settings: "Configuración",
    allowance: "Días Anuales Permitidos",
    resetDate: "Fecha de Reinicio (MM‑DD)",
    saveSettings: "Guardar Configuración",
    selectDay: "Selecciona un Día Libre",
    reasonPlaceholder: "Motivo (ej. Vacaciones)",
    addDay: "Agregar Día Libre",
    status: "Estado",
    remainingDays: "Días Restantes",
    daysTaken: "Días Tomados",
    calendar: "Vista del Calendario",
    analytics: "Analítica",
    totalTaken: "Días tomados:",
    remaining: "Días restantes:",
    byCategory: "Por Categoría",
    byMonth: "Por Mes",
    edit: "Editar",
    delete: "Eliminar"
  }
};

const settingsKey = 'settings';

function getLanguage() {
  return localStorage.getItem('language') || 'en';
}

function setLanguage(lang) {
  localStorage.setItem('language', lang);
  applyTranslations();
}

function t(key) {
  const lang = getLanguage();
  return translations[lang][key] || key;
}

function applyTranslations() {
  document.getElementById('appTitle').textContent = t('title');
  document.getElementById('settingsTitle').textContent = t('settings');
  document.getElementById('selectDayTitle').textContent = t('selectDay');
  document.getElementById('statusTitle').textContent = t('status');
  document.getElementById('daysTakenTitle').textContent = t('daysTaken');
  document.getElementById('calendarTitle').textContent = t('calendar');
  document.getElementById('analyticsTitle').textContent = t('analytics');

  document.getElementById('allowanceLabel').textContent = t('allowance') + ":";
  document.getElementById('resetDateLabel').textContent = t('resetDate') + ":";

  document.getElementById('saveSettings').textContent = t('saveSettings');
  document.getElementById('reasonInput').placeholder = t('reasonPlaceholder');
  document.getElementById('addDayOff').textContent = t('addDay');
}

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
  // Trigger other updates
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
  document.getElementById('remainingDays').innerText =
    `${t('remainingDays')}: ${remaining} / ${settings.allowance}`;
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
      <button data-date="${entry.date}" class="edit-btn">${t('edit')}</button>
      <button data-date="${entry.date}" class="delete-btn">${t('delete')}</button>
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

function editEntry(dateStr) {
  const entries = loadEntries();
  const entry = entries.find(e => e.date === dateStr);
  if (!entry) return;

  const newReason = prompt(t('reasonPlaceholder'), entry.reason);
  if (newReason === null) return;
  const newCategory = prompt(`${t('selectDay')} (${entry.category})`, entry.category);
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
  if (!confirm(`${t('delete')} ${dateStr}?`)) return;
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
    alert(t('addDay') + " — " + t('remainingDays') + " error");
    return;
  }

  const settings = loadSettings();
  const { start, end } = getCurrentYearPeriod(settings.resetDate);
  const used = entries.filter(e => {
    const d = new Date(e.date);
    return d >= start && d < end;
  });

  if (used.length >= settings.allowance) {
    alert(t('remainingDays') + " — " + t('addDay') + " error");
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

// Event bindings
document.getElementById('saveSettings').addEventListener('click', () => {
  saveSettings();
});

document.getElementById('addDayOff').addEventListener('click', () => {
  const date = document.getElementById('dayOffPicker').value;
  const reason = document.getElementById('reasonInput').value.trim();
  const category = document.getElementById('categoryInput').value;
  if (!date || !reason || !category) {
    alert(t('reasonPlaceholder'));
    return;
  }
  addDayOffEntry(date, reason, category);
  document.getElementById('reasonInput').value = '';
  document.getElementById('dayOffPicker').value = '';
});

const langSelect = document.getElementById('languageSelect');
langSelect.value = getLanguage();
langSelect.addEventListener('change', (e) => {
  setLanguage(e.target.value);
});

window.addEventListener('DOMContentLoaded', () => {
  applyTranslations();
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
