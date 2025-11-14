// data/storage.js

const entriesKey = 'daysOffData';

export function loadEntries() {
  return JSON.parse(localStorage.getItem(entriesKey)) || [];
}

export function saveEntries(entries) {
  localStorage.setItem(entriesKey, JSON.stringify(entries));
}
