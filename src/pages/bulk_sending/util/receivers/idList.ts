/**
 * Short list of receiver IDs for a toast: the first `max` IDs, then "… (+n)".
 * Used to report all IDs of one receiver check in a single toast.
 */
export function formatIdList(ids: Iterable<string>, max = 5): string {
  const all = [...new Set(ids)];
  const shown = all.slice(0, max).join(', ');
  return all.length > max ? `${shown}, … (+${all.length - max})` : shown;
}
