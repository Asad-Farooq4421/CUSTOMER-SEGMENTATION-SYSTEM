export const whole = (n: number) => Math.round(n).toLocaleString('en-US');
export const one = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const plural = (n: number, word: string) => `${whole(n)} ${word}${Math.round(n) === 1 ? '' : 's'}`;

export function percent(share: number) {
  if (share > 0 && share < 0.01) return 'under 1%';
  return `${Math.round(share * 100)}%`;
}

export const day = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
