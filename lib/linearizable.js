// Wing–Gong search over a single register: find one order of the operations
// that respects real time and explains every read. Returns null if none exists.
// shortcut: exponential, unmemoized; fine for the hero's handful of operations.
export function linearize(ops, value = 0) {
  if (ops.length === 0) return [];
  const firstEnd = Math.min(...ops.map((op) => op.end));
  for (const op of ops) {
    if (op.start > firstEnd) continue; // another operation finished before this one began
    if (op.type === "get" && op.value !== value) continue;
    const rest = linearize(
      ops.filter((other) => other !== op),
      op.type === "set" ? op.value : value
    );
    if (rest) return [op, ...rest];
  }
  return null;
}
