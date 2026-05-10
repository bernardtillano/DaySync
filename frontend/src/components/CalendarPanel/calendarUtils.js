/* Date math helpers — written from scratch instead of pulling in a date
   library, since the calendar only needs day/week/month arithmetic. */

export function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

export function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isSameMonth(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

export function startOfWeek(date, weekStartsOn = 0) {
  const d = startOfDay(date);
  const diff = (d.getDay() - weekStartsOn + 7) % 7;
  d.setDate(d.getDate() - diff);
  return d;
}

export function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function endOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

export function monthGrid(date, weekStartsOn = 0) {
  // Always render exactly 42 cells (6 weeks) for stable layout.
  const first = startOfMonth(date);
  const gridStart = startOfWeek(first, weekStartsOn);
  return Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
}

export function weekGrid(date, weekStartsOn = 0) {
  const start = startOfWeek(date, weekStartsOn);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function parseEventStart(event) {
  // event.start can be an ISO datetime ("2026-05-12T09:00:00-07:00") or an
  // all-day date ("2026-05-12"). Treat all-day events as starting at local midnight.
  if (!event?.start) return null;
  const s = event.start;
  if (event.all_day || (s.length === 10 && /^\d{4}-\d{2}-\d{2}$/.test(s))) {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(s);
}

export function parseEventEnd(event) {
  if (!event?.end) return null;
  const s = event.end;
  if (event.all_day || (s.length === 10 && /^\d{4}-\d{2}-\d{2}$/.test(s))) {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(s);
}

export function formatTime(date) {
  if (!date) return "";
  return date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function groupEventsByDay(events) {
  const map = new Map();
  for (const ev of events) {
    const start = parseEventStart(ev);
    if (!start) continue;
    const key = `${start.getFullYear()}-${start.getMonth()}-${start.getDate()}`;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push({ ...ev, _start: start });
  }
  for (const list of map.values()) {
    list.sort((a, b) => a._start - b._start);
  }
  return map;
}

export function eventsForDay(map, day) {
  const key = `${day.getFullYear()}-${day.getMonth()}-${day.getDate()}`;
  return map.get(key) || [];
}
