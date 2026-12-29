// A cord on a tabletop, simulated in the table's own coordinates: x and y along
// the surface, z up from it. Verlet integration, no DOM, so it can be tested.
export const NODES = 132;
const GRAVITY = 0.55;
const DRAG = 0.975;
const ITERATIONS = 24;
// Tension pulls a taut span toward its line; the drag lets it twang, then settle.
const TENSION = 0.07;
const TAUT_DRAG = 0.9;
const SAG = 0.012;

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

export function createRope(pins) {
  const rope = { nodes: [], pins: [], rests: [], cut: -1 };
  thread(rope, pins, -1);
  for (let j = 0; j + 1 < pins.length; j++) {
    const [from, to] = [rope.pins[j], rope.pins[j + 1]];
    for (let i = from.index; i <= to.index; i++) {
      const t = (i - from.index) / (to.index - from.index);
      const at = (k) => pins[j][k] + (pins[j + 1][k] - pins[j][k]) * t;
      rope.nodes[i] = { x: at("x"), y: at("y"), z: at("z") };
    }
  }
  rope.nodes.forEach((n) => Object.assign(n, { px: n.x, py: n.y, pz: n.z }));
  return rope;
}

// Assigns the cord to a new sequence of pins. `gap` is the span that is cut, or -1.
export function thread(rope, pins, gap) {
  const lengths = pins.slice(1).map((p, i) => Math.max(dist(p, pins[i]), 1));
  const total = lengths.reduce((a, b) => a + b, 0);
  const spare = NODES - 1 - lengths.length * 4;
  let index = 0;
  rope.pins = pins.map((pin, i) => {
    if (i > 0) index += 4 + Math.floor((spare * lengths[i - 1]) / total);
    return { ...pin, index: i === pins.length - 1 ? NODES - 1 : index };
  });
  const wasCut = rope.cut >= 0;
  rope.cut = gap < 0 ? -1 : Math.round((rope.pins[gap].index + rope.pins[gap + 1].index) / 2);
  measure(rope, gap);
  if (rope.cut >= 0 && !wasCut && rope.nodes.length) recoil(rope, gap);
}

// A cut cord keeps some spare length, most of it beside the cut.
function measure(rope, gap = rope.gap) {
  rope.gap = gap;
  rope.rests = rope.pins.slice(1).map((pin, i) => {
    const from = rope.pins[i];
    const give = gap < 0 ? 1.02 : i === gap ? 1.25 : 1.05;
    return (dist(pin, from) * give) / (pin.index - from.index);
  });
}

// The two ends spring apart, up, and into a loose curl.
function recoil(rope, gap) {
  const [from, to] = [rope.pins[gap].index, rope.pins[gap + 1].index];
  for (let i = from + 1; i < to; i++) {
    const left = i < rope.cut;
    const near = left ? (i - from) / (rope.cut - from) : (to - i) / (to - rope.cut);
    const n = rope.nodes[i];
    n.px += (left ? 11 : -11) * near;
    n.py -= Math.sin(near * 5) * 5 * (left ? 1 : -1);
    n.pz -= 7 * near;
  }
}

export function movePins(rope, positions) {
  rope.pins.forEach((pin, i) => Object.assign(pin, positions[i]));
  measure(rope);
}

// Advances one 60 Hz step. `floor(x, y)` is the height of whatever is underneath.
// Returns the fastest node's speed, so the caller can stop when the cord is still.
export function step(rope, floor) {
  const { nodes, pins, rests, cut } = rope;
  const taut = cut < 0;
  let fastest = 0;
  for (const n of nodes) {
    const before = { x: n.x, y: n.y, z: n.z };
    const grounded = n.z <= floor(n.x, n.y) + 0.5;
    const keep = grounded ? 0.6 : DRAG;
    n.x += (n.x - n.px) * (taut ? TAUT_DRAG : keep);
    n.y += (n.y - n.py) * (taut ? TAUT_DRAG : keep);
    n.z += (n.z - n.pz) * (taut ? TAUT_DRAG : DRAG) - (taut ? 0 : GRAVITY);
    [n.px, n.py, n.pz] = [before.x, before.y, before.z];
  }
  if (taut) {
    for (let s = 0; s < rests.length; s++) {
      const [from, to] = [pins[s], pins[s + 1]];
      const sag = dist(from, to) * SAG * 4;
      for (let i = from.index + 1; i < to.index; i++) {
        const t = (i - from.index) / (to.index - from.index);
        const n = nodes[i];
        n.x += (from.x + (to.x - from.x) * t - n.x) * TENSION;
        n.y += (from.y + (to.y - from.y) * t - n.y) * TENSION;
        n.z += (from.z + (to.z - from.z) * t - sag * t * (1 - t) - n.z) * TENSION;
      }
    }
  }
  for (let k = 0; k < ITERATIONS; k++) {
    for (let s = 0; s < rests.length; s++) {
      // Alternate direction so neither end of a span converges faster.
      const [lo, hi] = [pins[s].index, pins[s + 1].index];
      for (let q = lo; q < hi; q++) {
        const i = k % 2 ? hi - 1 - (q - lo) : q;
        if (i + 1 === cut) continue;
        const [a, b] = [nodes[i], nodes[i + 1]];
        const d = dist(a, b) || 1e-6;
        // A cord can bunch up but never stretch.
        if (d <= rests[s]) continue;
        const f = ((d - rests[s]) / d) * 0.5;
        const [dx, dy, dz] = [(b.x - a.x) * f, (b.y - a.y) * f, (b.z - a.z) * f];
        a.x += dx; a.y += dy; a.z += dz;
        b.x -= dx; b.y -= dy; b.z -= dz;
      }
    }
    for (const pin of pins) {
      // Pins reel the cord in over a few frames instead of teleporting it.
      const n = nodes[pin.index];
      const pull = dist(n, pin) < 1.5 ? 1 : 0.02;
      n.x += (pin.x - n.x) * pull;
      n.y += (pin.y - n.y) * pull;
      n.z += (pin.z - n.z) * pull;
    }
  }
  for (const n of nodes) {
    const ground = floor(n.x, n.y);
    if (n.z < ground) n.z = ground;
    fastest = Math.max(fastest, Math.hypot(n.x - n.px, n.y - n.py, n.z - n.pz));
  }
  return fastest;
}
