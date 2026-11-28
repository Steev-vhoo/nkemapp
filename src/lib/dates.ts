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
