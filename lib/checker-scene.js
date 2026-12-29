import { createRope, movePins, step, thread } from "./rope";

const CORD = "#D6322B";
const INK = "#14201D";
const MARGIN = 70; // how far the canvas extends past the stage; matches .cord in CSS
const RING = 7; // height of the ring above a block
const LIFT = 30;
const REST = 0.05;
const LONGEST = 300; // steps; a cord caught on an edge may never be perfectly still

// Owns everything that moves on the table: block positions, the cord, and the
// loop that runs only while something is moving and the table is on screen.
export function createScene({ stage, plane, canvas, reduced }) {
  const ctx = canvas.getContext("2d");
  const blocks = new Map(); // id -> { op, dx, vx, lift, vl, held, frac, target }
  let geo, rope, state;
  let raf = 0;
  let last = 0;
  let still = 0;
  let ran = 0;
  let visible = true;

  function measure() {
    const css = getComputedStyle(stage);
    const tilt = (parseFloat(css.getPropertyValue("--tilt")) * Math.PI) / 180;
    const lanes = {};
    plane.querySelectorAll("[data-lane]").forEach((el) => {
      // Every 3D ancestor is an offset parent, so add them up to the table.
      let [x, y] = [0, 0];
      for (let node = el; node !== plane; node = node.offsetParent) {
        x += node.offsetLeft;
        y += node.offsetTop;
      }
      lanes[el.dataset.lane] = { x, y, w: el.offsetWidth, h: el.offsetHeight };
    });
    geo = {
      w: plane.offsetWidth,
      h: plane.offsetHeight,
      stageW: stage.offsetWidth,
      stageH: stage.offsetHeight,
      depth: parseFloat(css.perspective),
      thick: parseFloat(css.getPropertyValue("--thick")),
      cord: parseFloat(css.getPropertyValue("--cord")),
      sin: Math.sin(tilt),
      cos: Math.cos(tilt),
      lanes,
    };
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = (geo.stageW + MARGIN * 2) * ratio;
    canvas.height = (geo.stageH + MARGIN * 2) * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, MARGIN * ratio, MARGIN * ratio);
  }

  // The same transform the browser applies to the table, so the cord lines up.
  function project({ x, y, z }) {
    const py = y - geo.h / 2;
    const scale = geo.depth / (geo.depth - (py * geo.sin + z * geo.cos));
    return {
      x: geo.stageW / 2 + (x - geo.w / 2) * scale,
      y: geo.stageH / 2 + (py * geo.cos - z * geo.sin) * scale,
      scale,
    };
  }

  function rect(b) {
    const lane = geo.lanes[b.op.client];
    return {
      x: lane.x + ((b.op.start + b.dx) / 100) * lane.w,
      y: lane.y,
      w: ((b.op.end - b.op.start) / 100) * lane.w,
      h: lane.h,
    };
  }

  function ring(b) {
    const r = rect(b);
    return {
      x: r.x + Math.min(r.w - 16, Math.max(16, b.frac * r.w)),
      y: r.y + r.h / 2,
      z: geo.thick + RING + b.lift,
    };
  }

  function pegs() {
    const { A, B, C } = geo.lanes;
    // As tall as the rings, so a taut cord clears every block.
    const z = geo.thick + RING;
    return [
      { x: A.x, y: (A.y + A.h + B.y) / 2, z },
      { x: A.x + A.w, y: (B.y + B.h + C.y) / 2, z },
    ];
  }

  const pinPositions = () => {
    const [first, final] = pegs();
    return [first, ...state.order.map((op) => ring(blocks.get(op.id))), final];
  };

  // Where the first impossible read would have to sit, which is where the cord gives.
  function gap() {
    if (!state.impossible.length) return -1;
    let at = 0;
    let value = 0;
    state.order.forEach((op, i) => {
      if (op.type === "set") value = op.value;
      if (value === state.impossible[0].value) at = i + 1;
    });
    return at;
  }

  function floor(x, y) {
    for (const b of blocks.values()) {
      const r = rect(b);
      if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) return geo.thick + b.lift + 2;
    }
    return 2;
  }

  function advance() {
    let fastest = 0;
    for (const b of blocks.values()) {
      if (b.held) b.dx = b.vx = 0;
      b.vx = (b.vx - b.dx * 0.05) * 0.72;
      b.dx += b.vx;
      b.vl = (b.vl + ((b.held ? LIFT : 0) - b.lift) * 0.14) * (b.held ? 0.66 : 0.84);
      b.lift += b.vl;
      if (b.lift < 0) {
        b.lift = 0;
        b.vl = Math.abs(b.vl) > 0.6 ? -b.vl * 0.3 : 0; // a heavy block barely bounces
      }
      b.frac += (b.target - b.frac) * 0.14;
      fastest = Math.max(fastest, Math.abs(b.vx) * 5, Math.abs(b.vl), Math.abs(b.target - b.frac) * 20);
    }
    movePins(rope, pinPositions());
    return Math.max(fastest, step(rope, floor));
  }

  function place() {
    for (const [id, b] of blocks) {
      const el = plane.querySelector(`[data-op="${id}"]`);
      const lane = geo.lanes[b.op.client];
      el.style.transform = `translate3d(${(b.dx / 100) * lane.w}px,0,${b.lift}px)`;
      const shadow = el.querySelector("[data-shadow]");
      shadow.style.transform = `translate3d(${10 + b.lift * 0.9}px,${8 + b.lift * 0.7}px,${1 - b.lift}px)`;
      shadow.style.opacity = 1 - b.lift / 70;
    }
  }

  function stroke(points, width, style, dash = []) {
    ctx.beginPath();
    points.forEach((p, i) => {
      if (i === 0) return ctx.moveTo(p.x, p.y);
      if (i === points.length - 1) return ctx.lineTo(p.x, p.y);
      const next = points[i + 1];
      ctx.quadraticCurveTo(p.x, p.y, (p.x + next.x) / 2, (p.y + next.y) / 2);
    });
    ctx.setLineDash(dash);
    ctx.lineWidth = width;
    ctx.strokeStyle = style;
    ctx.stroke();
  }

  function drawRing(pin, over) {
    const p = project(pin);
    const r = geo.cord * 1.5 * p.scale;
    if (!over) {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 2, r, r * geo.cos, 0, 0, 7);
      ctx.fillStyle = INK;
      ctx.fill();
      return;
    }
    // A strap across the cord, so it reads as passing through and not over.
    const [a, b] = [pin.index - 2, pin.index + 2].map((i) =>
      project(rope.nodes[Math.max(0, Math.min(rope.nodes.length - 1, i))])
    );
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const [nx, ny] = [(-(b.y - a.y) / len) * r, ((b.x - a.x) / len) * r];
    const ends = [{ x: p.x - nx, y: p.y - ny }, { x: p.x + nx, y: p.y + ny }];
    stroke(ends, geo.cord * 0.95, INK);
    stroke(ends.map((e) => ({ x: e.x - 1, y: e.y - 1 })), 1.2, "rgb(255 255 255 / 0.45)");
  }

  function fray(end, before) {
    const angle = Math.atan2(end.y - before.y, end.x - before.x);
    for (const spread of [-0.55, -0.15, 0.25, 0.6]) {
      const tip = { x: end.x + Math.cos(angle + spread) * 11, y: end.y + Math.sin(angle + spread) * 9 };
      stroke([end, tip], 1.6, CORD);
    }
  }

  function draw() {
    ctx.clearRect(-MARGIN, -MARGIN, geo.stageW + MARGIN * 2, geo.stageH + MARGIN * 2);
    ctx.lineCap = ctx.lineJoin = "round";
    const parts =
      rope.cut < 0 ? [rope.nodes] : [rope.nodes.slice(0, rope.cut), rope.nodes.slice(rope.cut)];
    for (const part of parts) {
      const shadow = part.map((n) => {
        const under = floor(n.x, n.y);
        const up = Math.max(0, n.z - under);
        return project({ x: n.x + 3 + up * 0.4, y: n.y + 3 + up * 0.3, z: under });
      });
      stroke(shadow, geo.cord * 2, "rgb(20 32 29 / 0.07)");
      stroke(shadow, geo.cord * 1.2, "rgb(20 32 29 / 0.12)");
    }
    for (const post of [rope.pins[0], rope.pins.at(-1)]) {
      stroke([project({ ...post, z: 0 }), project(post)], geo.cord * 1.1, INK);
    }
    rope.pins.forEach((pin) => drawRing(pin, false));
    parts.forEach((part, i) => {
      const line = part.map(project);
      stroke(line, geo.cord + 2.4, "#6E1410");
      stroke(line, geo.cord, CORD);
      // A lit, broken line along the top gives the cord its twist.
      stroke(line.map((p) => ({ x: p.x - 0.8, y: p.y - geo.cord * 0.22 })), geo.cord * 0.28, "rgb(255 214 205 / 0.75)", [3, 5]);
      if (parts.length === 2) {
        const tail = i === 0 ? line.slice(-3).reverse() : line.slice(0, 3);
        fray(tail[0], tail[2]);
      }
    });
    rope.pins.forEach((pin) => drawRing(pin, true));
  }

  function frame(now) {
    raf = 0;
    const steps = Math.min(3, Math.max(1, Math.round((now - last) / (1000 / 60))));
    if (now - last < 12) return void (raf = requestAnimationFrame(frame)); // 120 Hz screens
    last = now;
    let fastest = 0;
    for (let i = 0; i < steps; i++) fastest = advance();
    place();
    draw();
    still = fastest < REST ? still + 1 : 0;
    ran += steps;
    if (still < 8 && ran < LONGEST) wake();
  }

  function wake() {
    if (!raf && visible && !reduced) raf = requestAnimationFrame(frame);
  }

  function finish() {
    for (const b of blocks.values()) {
      Object.assign(b, { dx: 0, vx: 0, vl: 0, lift: b.held ? LIFT : 0, frac: b.target });
    }
    for (let i = 0; i < 400 && advance() > REST; i++);
    place();
    draw();
  }

  function go() {
    still = ran = 0;
    if (reduced) finish();
    else wake();
  }

  function rebuild() {
    measure();
    rope = createRope(pinPositions());
    if (gap() >= 0) thread(rope, pinPositions(), gap());
    place();
    draw();
    go();
  }

  const resized = new ResizeObserver(() => state && rebuild());
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && state) wake();
  });

  return {
    // `held` is the id of the block being dragged, if any.
    update({ ops, order, impossible, times, held }) {
      const key = (s) => s && [...s.order, "|", ...s.impossible].map((o) => o.id ?? o).join();
      const rethread = key(state) !== key({ order, impossible });
      for (const op of ops) {
        const b = blocks.get(op.id) ?? { op, dx: 0, vx: 0, lift: 0, vl: 0, frac: null };
        if (!b.held) b.dx += b.op.start - op.start; // stay put on screen, then ease over
        b.op = op;
        b.held = op.id === held;
        b.target = op.id in times ? (times[op.id] - op.start) / (op.end - op.start) : 0.5;
        b.frac ??= b.target;
        blocks.set(op.id, b);
      }
      state = { order, impossible };
      if (!rope) {
        rebuild();
        stage.dataset.live = "";
        resized.observe(stage);
        seen.observe(stage);
        return;
      }
      if (rethread) thread(rope, pinPositions(), gap());
      go();
    },
    // Screen x to a start time, at the height and depth of the given block.
    timeAt(id, clientX) {
      const b = blocks.get(id);
      const lane = geo.lanes[b.op.client];
      const box = stage.getBoundingClientRect();
      const { scale } = project({ x: 0, y: lane.y + lane.h / 2, z: geo.thick + b.lift });
      const x = (clientX - box.left - geo.stageW / 2) / scale + geo.w / 2;
      return ((x - lane.x) / lane.w) * 100;
    },
    destroy() {
      cancelAnimationFrame(raf);
      resized.disconnect();
      seen.disconnect();
    },
  };
}
