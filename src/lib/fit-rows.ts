/** How many fixed-height rows fit in `height` px (never fewer than `min`). */
export function fitRows(height: number, rowHeight: number, min: number) {
  if (!(rowHeight > 0)) return min;
  return Math.max(min, Math.floor(height / rowHeight));
}
