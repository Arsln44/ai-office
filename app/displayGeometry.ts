// Local +Z goes from the seated agent toward the monitor casing.
export const monitor = {
  depth: 1.62,
  front: 1.566,
  height: 1.77,
  turn: Math.PI,
};
export function displayWidth(
  distance: number,
  small: boolean,
  preview: boolean,
) {
  return (preview ? 512 : distance < 4 ? 1024 : 256) * (small ? 0.5 : 1);
}
