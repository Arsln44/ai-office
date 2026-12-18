export const pitch = Math.atan2(18.9, 16);
export function bounds(
  width: number,
  height: number,
  left: number,
  right: number,
) {
  const rise = 8.4 * Math.cos(pitch),
    span = 20.6 * Math.sin(pitch) + rise;
  const fit = Math.min(width / (right - left), height / span);
  return { fit, center: (left + right) / 2, span, width, height, left, right };
}
export function constrain(
  b: ReturnType<typeof bounds>,
  x: number,
  y: number,
  zoom: number,
) {
  const z = Math.max(b.fit, Math.min(zoom, b.fit * 9));
  const dx = Math.max(0, (b.right - b.left - b.width / z) / 2),
    dy = Math.max(0, (b.span - b.height / z) / 2);
  return {
    x: Math.max(-dx, Math.min(x, dx)),
    y: Math.max(-dy, Math.min(y, dy)),
    zoom: z,
  };
}
