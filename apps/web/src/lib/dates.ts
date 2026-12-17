/** Class and deadline times are shown in West Africa Time, wherever the server runs. */
const TIME_ZONE = 'Africa/Lagos';

const format = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, ...options });

const weekday = format({ weekday: 'short' });
const day = format({ day: 'numeric' });
const time = format({ hour: 'numeric', minute: '2-digit' });
const longDay = format({ weekday: 'long' });
const hour = format({ hour: 'numeric', hourCycle: 'h23' });

export const dayParts = (iso: string) => ({
  weekday: weekday.format(new Date(iso)),
  day: day.format(new Date(iso)),
});

export const clockTime = (iso: string) => `${time.format(new Date(iso))} WAT`;

export const dayName = (iso: string) => longDay.format(new Date(iso));

export function greeting(now = new Date()) {
  const current = Number(hour.format(now));
  if (current < 12) return 'Good morning';
  return current < 17 ? 'Good afternoon' : 'Good evening';
}

/** "live now", "starts in 25 min", or the day and time when it is further off. */
export function startsIn(iso: string, now = new Date()) {
  const minutes = Math.ceil((new Date(iso).getTime() - now.getTime()) / 60_000);
  if (minutes <= 0) return 'live now';
  if (minutes < 60) return `starts in ${minutes} min`;
  if (minutes < 24 * 60) return `starts in ${Math.round(minutes / 60)} h`;
  return `${dayName(iso)}, ${clockTime(iso)}`;
}

const long = format({ weekday: 'long', day: 'numeric', month: 'long' });
const full = format({ day: 'numeric', month: 'long', year: 'numeric' });

export const longDate = (iso: string) => long.format(new Date(iso));

export const fullDate = (iso: string) => full.format(new Date(iso));

/** The classroom opens shortly before the class does. */
export const isJoinable = (iso: string, now = new Date()) =>
  new Date(iso).getTime() - now.getTime() <= 15 * 60_000;
