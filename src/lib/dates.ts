// Ghana is on GMT all year, so UTC dates match local dates in Accra.

const DAY = 24 * 60 * 60 * 1000;

export function lastTalkedLabel(date: Date | null, now: Date) {
  if (!date) return "Not logged yet";
  const days = Math.floor((startOfDay(now) - startOfDay(date)) / DAY);
  if (days <= 0) return "Talked today";
  if (days === 1) return "Talked yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 30) {
    const w = Math.floor(days / 7);
    return `${w} week${w > 1 ? "s" : ""} ago`;
  }
  const m = Math.floor(days / 30);
  return `${m} month${m > 1 ? "s" : ""} ago`;
}

export function daysSince(date: Date | null, now: Date) {
  if (!date) return Infinity;
  return Math.floor((startOfDay(now) - startOfDay(date)) / DAY);
}

/** Days until the next "MM-DD" birthday, or null if not set. */
export function daysUntilBirthday(mmdd: string | null, now: Date) {
  if (!mmdd) return null;
  const [m, d] = mmdd.split("-").map(Number);
  const year = now.getUTCFullYear();
  let next = Date.UTC(year, m - 1, d);
  if (next < startOfDay(now)) next = Date.UTC(year + 1, m - 1, d);
  return Math.round((next - startOfDay(now)) / DAY);
}

export function birthdayLabel(days: number | null) {
  if (days === null || days > 14) return null;
  if (days === 0) return "Birthday today!";
  if (days === 1) return "Birthday tomorrow";
  return `Birthday in ${days} days`;
}

function startOfDay(date: Date) {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

/** Today's date in Accra as YYYY-MM-DD. */
export function todayISO(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

export function addDaysISO(days: number, now = new Date()) {
  return new Date(startOfDay(now) + days * DAY).toISOString().slice(0, 10);
}

export function longDate(now = new Date()) {
  return now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

/** "Overdue", "Today", "Tomorrow", a weekday this week, or "12 Dec". */
export function dueLabel(dueDate: string, now = new Date()) {
  const due = Date.parse(`${dueDate}T00:00:00Z`);
  const days = Math.round((due - startOfDay(now)) / DAY);
  if (days < 0) return "Overdue";
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  const d = new Date(due);
  if (days < 7) return d.toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" });
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}
