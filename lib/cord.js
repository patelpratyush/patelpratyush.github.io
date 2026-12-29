// A cut end leaves its node toward the other one, then hangs.
export function loose([x, y], [toX, toY]) {
  const along = (t, drop) => `${x + (toX - x) * t} ${y + (toY - y) * t + drop}`;
  return `M${x} ${y}C${along(0.22, 0)} ${along(0.34, 4)} ${along(0.33, 48)}`;
}
