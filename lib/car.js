// A small F1 car made of convex solids, projected to flat shaded polygons.
// Metres: x points forward, y to the car's left, z up.
const PALE = [238, 242, 240];
const DARK = [66, 82, 77]; // light enough to show on the dark ground too
const LIGHT = [0.35, 0.45, 0.82];
// Browsers and Node differ in the last digits of sin and cos, which would make the
// server's car and the browser's car disagree.
const cos = (a) => Math.round(Math.cos(a) * 1e6) / 1e6;
const sin = (a) => Math.round(Math.sin(a) * 1e6) / 1e6;
const mirror = (part) => [part(1), part(-1)].flat();

// A solid stretched along x. Each section is [x, half width below, half width above, bottom, top].
function loft(sections, color = PALE, y = 0) {
  return sections.slice(1).map((b, i) => {
    const ring = ([x, low, high, bottom, top]) => [
      [x, y - low, bottom], [x, y + low, bottom], [x, y + high, top], [x, y - high, top],
    ];
    const [p, q] = [ring(sections[i]), ring(b)];
    const sides = p.map((_, k) => [p[k], p[(k + 1) % 4], q[(k + 1) % 4], q[k]]);
    return { color, faces: [...sides, p, q] };
  });
}

const box = (x1, x2, y, half, bottom, top, color) =>
  loft([[x1, half, half, bottom, top], [x2, half, half, bottom, top]], color, y);

// A thin strut between two points.
function bar(a, b, r, color = DARK) {
  const ring = ([x, y, z]) => [[x - r, y, z - r], [x + r, y, z - r], [x + r, y, z + r], [x - r, y, z + r]];
  const [p, q] = [ring(a), ring(b)];
  return { color, faces: [...p.map((_, k) => [p[k], p[(k + 1) % 4], q[(k + 1) % 4], q[k]]), p, q] };
}

function wheel(x, y, half, r = 0.36) {
  const ring = (side, radius) =>
    Array.from({ length: 22 }, (_, i) => {
      const a = (i / 22) * 2 * Math.PI;
      return [x + radius * cos(a), y + side, r + radius * sin(a)];
    });
  const [p, q] = [ring(-half, r), ring(half, r)];
  const tread = p.map((_, k) => [p[k], p[(k + 1) % 22], q[(k + 1) % 22], q[k]]);
  const out = Math.sign(y) * (half + 0.004);
  return { color: DARK, faces: [...tread, p, q], hubs: [ring(out, r * 0.62), ring(out, r * 0.2)] };
}

const PARTS = [
  // The floor is under everything, so it is always painted first.
  ...box(-1.75, 1.0, 0, 0.72, 0.05, 0.1, DARK),
  ...loft([[2.6, 0.09, 0.07, 0.17, 0.26], [1.5, 0.17, 0.13, 0.16, 0.48], [0.6, 0.33, 0.24, 0.11, 0.64]]),
  ...loft([[0.6, 0.33, 0.24, 0.11, 0.64], [-0.25, 0.4, 0.3, 0.11, 0.66]]),
  ...loft([[-0.25, 0.4, 0.13, 0.11, 1.0], [-1.2, 0.3, 0.08, 0.11, 0.78], [-2.1, 0.13, 0.04, 0.18, 0.5]]),
  ...mirror((s) => loft([[0.25, 0.24, 0.2, 0.14, 0.52], [-0.6, 0.24, 0.18, 0.12, 0.48], [-1.45, 0.1, 0.06, 0.12, 0.3]], PALE, s * 0.55)),
  ...box(-0.2, 0.42, 0, 0.2, 0.645, 0.67, DARK),
  ...loft([[0.14, 0.1, 0.07, 0.67, 0.84], [-0.12, 0.13, 0.09, 0.67, 0.88]]),
  bar([0.52, 0, 0.64], [0.36, 0, 0.9], 0.025),
  ...mirror((s) => [
    bar([0.36, 0, 0.9], [0.1, s * 0.25, 0.92], 0.028),
    bar([0.1, s * 0.25, 0.92], [-0.28, s * 0.22, 0.8], 0.028),
  ]),
  ...box(2.35, 2.72, 0, 0.92, 0.08, 0.11),
  ...box(2.25, 2.42, 0, 0.88, 0.17, 0.2, DARK),
  ...mirror((s) => box(2.2, 2.74, s * 0.93, 0.015, 0.06, 0.3)),
  ...box(-2.5, -2.15, 0, 0.5, 0.88, 0.92),
  ...box(-2.55, -2.42, 0, 0.5, 0.97, 1.0, DARK),
  ...mirror((s) => box(-2.58, -2.08, s * 0.52, 0.015, 0.42, 1.03)),
  bar([-2.25, 0, 0.35], [-2.3, 0, 0.88], 0.03),
  ...mirror((s) => [
    bar([1.75, s * 0.12, 0.4], [1.75, s * 0.66, 0.46], 0.018),
    bar([1.35, s * 0.15, 0.24], [1.75, s * 0.66, 0.26], 0.018),
    bar([-1.65, s * 0.15, 0.42], [-1.65, s * 0.6, 0.44], 0.02),
    wheel(1.75, s * 0.8, 0.15),
    wheel(-1.65, s * 0.78, 0.2),
  ]),
];

const mean = (points) => [0, 1, 2].map((k) => points.reduce((sum, p) => sum + p[k], 0) / points.length);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
const cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
const shade = (color, light) => `rgb(${color.map((c) => Math.round(Math.min(255, c * light))).join(" ")})`;

const TILT = 0.42;
const DISTANCE = 11;

// The car turned by `yaw`, as [points, fill] pairs to paint in order, and its shadow.
export function drawCar(yaw) {
  const [c, s, ct, st] = [cos(yaw), sin(yaw), cos(TILT), sin(TILT)];
  const turn = ([x, y, z]) => [x * c - y * s, x * s + y * c, z];
  // Camera looks along +y, from slightly above. Returns screen x, screen y and depth.
  const see = ([x, y, z]) => {
    const [up, depth] = [(z - 0.45) * ct + y * st, y * ct - (z - 0.45) * st];
    const k = 1310 / (DISTANCE + depth);
    return [x * k, -up * k, depth];
  };
  const outline = (points) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

  const polygons = PARTS.map(({ color, faces, hubs = [] }, i) => {
    const turned = faces.map((face) => face.map(turn));
    const middle = mean(turned.flat());
    const visible = [];
    const paint = (face, tint, outward) => {
      let n = cross(sub(face[1], face[0]), sub(face[2], face[0]));
      const size = Math.sqrt(dot(n, n)) || 1;
      if (dot(n, outward) < 0) n = n.map((v) => -v);
      const eye = sub([0, -DISTANCE * ct, 0.45 + DISTANCE * st], mean(face));
      if (dot(n, eye) <= 0) return;
      const lit = Math.max(0, dot(n, [-LIGHT[0], -LIGHT[1], LIGHT[2]]) / size);
      visible.push([outline(face.map(see)), shade(tint, 0.62 + 0.42 * lit)]);
    };
    turned.forEach((face) => paint(face, color, sub(mean(face), middle)));
    hubs.map((hub) => hub.map(turn)).forEach((hub, k) => paint(hub, k ? DARK : [150, 164, 159], sub(mean(hub), middle)));
    return { depth: i === 0 ? Infinity : see(middle)[2], visible };
  })
    .sort((a, b) => b.depth - a.depth)
    .flatMap((part) => part.visible);

  // Each face dropped onto the ground, away from the light.
  const shadow = PARTS.flatMap(({ faces }) =>
    faces.map((face) =>
      outline(face.map(turn).map(([x, y, z]) => see([x + z * 0.45, y + z * 0.3, 0])))
    )
  );
  return { polygons, shadow };
}
