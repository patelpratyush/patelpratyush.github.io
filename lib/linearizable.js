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

// When each operation takes effect: inside its own interval, in the given order.
export function effectTimes(order) {
  const times = {};
  let earliest = -Infinity;
  order.forEach((op, i) => {
    earliest = Math.max(earliest, op.start);
    const latest = Math.min(...order.slice(i).map((o) => o.end));
    times[op.id] = earliest = (earliest + latest) / 2;
  });
  return times;
}

function subsets(items, size) {
  if (size === 0) return [[]];
  return items.flatMap((item, i) =>
    subsets(items.slice(i + 1), size - 1).map((rest) => [item, ...rest])
  );
}

function reason(read, ops) {
  const who = `Client ${read.client} read ${read.value}`;
  const writes = ops.filter((o) => o.type === "set");
  const sources = writes.filter((w) => w.value === read.value);
  if (sources.every((w) => w.start > read.end)) {
    return sources.length
      ? `${who}, but client ${sources[0].client} hadn’t started writing ${sources[0].value} yet.`
      : `${who}, but nobody ever wrote ${read.value}.`;
  }
  // A later write buries a source once it starts after that source has finished.
  const buries = (w) => w.value !== read.value && sources.every((s) => s.end < w.start);
  const newer = writes.find((w) => buries(w) && w.end < read.start);
  if (newer) {
    return `${who}, but client ${newer.client} had already finished writing ${newer.value} before that read began.`;
  }
  const seen = ops.find(
    (o) =>
      o.type === "get" &&
      o.end < read.start &&
      writes.some((w) => w.value === o.value && buries(w))
  );
  if (seen) {
    return `${who}, but client ${seen.client} had already read ${seen.value} before that read began.`;
  }
  return `${who}, and no order of the other operations allows that.`;
}

// Runs the checker. If no order works, blames the fewest reads that, once set
// aside, leave a history that does; among equals, the latest one.
export function explain(ops) {
  const order = linearize(ops);
  if (order) return { order, impossible: [], reasons: [] };
  const reads = ops.filter((o) => o.type === "get").sort((a, b) => b.start - a.start);
  for (let size = 1; size <= reads.length; size++) {
    for (const impossible of subsets(reads, size)) {
      const rest = linearize(ops.filter((o) => !impossible.includes(o)));
      if (rest) return { order: rest, impossible, reasons: impossible.map((r) => reason(r, ops)) };
    }
  }
  return { order: [], impossible: reads, reasons: reads.map((r) => reason(r, ops)) };
}
