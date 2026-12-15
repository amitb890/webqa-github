// Formatting shared by server and browser.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** A date as "13 Nov 2026, 5:53 pm", in the given time zone (default: the viewer's). */
export function formatDate(date: Date | string, timeZone?: string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone, year: 'numeric', month: 'numeric', day: '2-digit', hour: 'numeric', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(d).map((p) => [p.type, p.value]));
  const h = Number(parts.hour);
  return `${parts.day} ${MONTHS[Number(parts.month) - 1]} ${parts.year}, ${h % 12 || 12}:${parts.minute} ${h < 12 ? 'am' : 'pm'}`;
}

/** Text cut after `max` characters, with an ellipsis. */
export const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, max)}…` : text);

export const pad2 = (n: number) => String(n).padStart(2, '0');
