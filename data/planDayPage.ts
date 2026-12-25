// Keep the selected reading on the visible page, even after resuming or resizing.
export function planDayPage(total: number, selected: number, phone: boolean) {
  const size = phone ? 9 : 15;
  const index = Math.max(0, Math.min(total - 1, selected - 1));
  const start = Math.floor(index / size) * size;
  return { size, start, earlier: start > 0 ? start - size + 1 : null, later: start + size < total ? start + size + 1 : null };
}
