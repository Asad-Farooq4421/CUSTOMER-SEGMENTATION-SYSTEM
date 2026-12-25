// Groups are numbered by average spend, so group 1 always gets the first colour.
const GROUP_COLOURS = [
  '#8DB1F2', '#EBA37A', '#7CC4B0', '#E6D08A',
  '#C3A6E0', '#D4607E', '#93B056', '#5A7FC0',
];
const EXTRA_GROUP_COLOUR = '#B3BDCF'; // DBSCAN can make more than eight groups
const UNGROUPED_COLOUR = '#6B7890';

export function groupColour(cluster: number): string {
  if (cluster === -1) return UNGROUPED_COLOUR;
  return GROUP_COLOURS[cluster] ?? EXTRA_GROUP_COLOUR;
}

export function groupNumber(cluster: number): string {
  return cluster === -1 ? '–' : String(cluster + 1);
}

export function whole(value: number): string {
  return Math.round(value).toLocaleString('en-US');
}

export function short(value: number): string {
  return value.toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 2 });
}

export function percent(share: number): string {
  if (share > 0 && share < 0.01) return 'under 1%';
  return `${Math.round(share * 100)}%`;
}

export function date(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  });
}
