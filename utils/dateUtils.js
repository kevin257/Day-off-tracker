// utils/dateUtils.js

export function parseDateString(dateStr) {
    const [y,m,d] = dateStr.split('-').map(Number);
    return new Date(y, m-1, d);
  }
  
  export function formatDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth()+1).padStart(2,'0');
    const d = String(date.getDate()).padStart(2,'0');
    return `${y}-${m}-${d}`;
  }
  
  export function getCurrentYearPeriod(resetDateStr) {
    const [mm, dd] = resetDateStr.split('-').map(Number);
    const now = new Date();
    const year = now.getFullYear();
    const resetThisYear = new Date(year, mm-1, dd);
    if (now >= resetThisYear) {
      return {
        start: resetThisYear,
        end: new Date(year+1, mm-1, dd)
      };
    } else {
      return {
        start: new Date(year-1, mm-1, dd),
        end: resetThisYear
      };
    }
  }
  