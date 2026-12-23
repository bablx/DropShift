// Paying by UPI and counting days worked. The app only opens the owner's own UPI app: it never touches money.

/** Matches the server's check, so mistakes show before sending. */
export const validUpi = (id: string) => /^[A-Za-z0-9._-]{2,100}@[A-Za-z][A-Za-z0-9]{1,40}$/.test(id.trim());

/** Android shows its own chooser for "any". iPhone has no chooser, so there the owner picks from this list. */
export const PAY_APPS = [
  { name: 'Google Pay', start: 'tez://upi/pay' },
  { name: 'PhonePe', start: 'phonepe://pay' },
  { name: 'Paytm', start: 'paytmmp://pay' },
  { name: 'Another UPI app', start: 'upi://pay' },
];

/** Opens a payment app with the person and the amount filled in. */
export const upiLink = (id: string, name: string, rupees: number, start = 'upi://pay') =>
  `${start}?pa=${id}&pn=${encodeURIComponent(name)}&am=${rupees.toFixed(2)}&cu=INR&tn=${encodeURIComponent('DropShift job')}`;

const dayBefore = (iso: string, n = 1) => new Date(Date.parse(iso) - n * 86400_000).toISOString().slice(0, 10);

/** Days in a row worked, up to today. A day that is not over yet does not break it. */
export function streak(days: string[], today: string): number {
  const worked = new Set(days);
  let day = worked.has(today) ? today : dayBefore(today);
  let n = 0;
  for (; worked.has(day); day = dayBefore(day)) n++;
  return n;
}

/** The last five days, oldest first. */
export const lastFive = (days: string[], today: string) =>
  [4, 3, 2, 1, 0].map((n) => { const iso = dayBefore(today, n); return { iso, name: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(iso).getUTCDay()], worked: days.includes(iso) }; });
