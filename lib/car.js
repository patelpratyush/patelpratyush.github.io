// How the F1 car is framed and how it turns. The drawing is in car-scene.js.
// Metres, as in the model: x points forward, y up, z to the car's right.
export const START = -2.5; // front three-quarter
export const FOV = 17; // a long lens, so the near wheels don't balloon
export const TILT = 0.235; // the camera's fixed height, always above the ground
export const OVERHANG = 1.1; // the canvas is this much wider than the frame the car is fitted to
export const CENTRE = [-0.13, 0.47, 0];

const DRAG = 3.4; // how quickly a flick dies away, per second
const EASE = 11; // how quickly a key press catches up
const MAX_SPIN = 7;

// The extremes of the car: wing tips, tyres, the camera above the airbox, the rain light.
const EDGES = [
  [2.74, 0.22, 0.14], [2.2, 0.2, 1.0], [2.0, 0.53, 1.0], [1.69, 0, 1.0], [1.32, 0.74, 1.0],
  [-0.6, 1.2, 0.12], [-1.92, 0, 1.0], [-2.66, 0, 1.0], [-2.29, 0.73, 1.0], [-2.99, 0.95, 0.7],
  [-2.85, 1.09, 0.66], [-2.94, 0.36, 0.05],
].flatMap(([x, y, z]) => [[x, y, z], [x, y, -z]]);

// How far back the camera must be for the car, turned by `yaw`, to fill `fill` of the frame.
function reach(yaw, aspect, fill, tilt) {
  const tall = Math.tan((FOV * Math.PI) / 360) * fill;
  const wide = tall * aspect;
  const [c, s, ct, st] = [Math.cos(yaw), Math.sin(yaw), Math.cos(tilt), Math.sin(tilt)];
  return Math.max(
    ...EDGES.map(([px, py, pz]) => {
      const [x, y, z] = [px - CENTRE[0], py - CENTRE[1], pz - CENTRE[2]];
      const [across, near] = [x * c + z * s, z * c - x * s];
      const [up, depth] = [y * ct - near * st, near * ct + y * st];
      return depth + Math.max(Math.abs(across) / wide, Math.abs(up) / tall);
    })
  );
}

const widest = new Map();

// The camera's distance: far enough for the side view, drifting a little closer end on.
export function distance(yaw, aspect, tilt = TILT) {
  const key = `${aspect.toFixed(3)} ${tilt}`;
  if (!widest.has(key)) {
    widest.clear();
    widest.set(key, Math.max(...Array.from({ length: 180 }, (_, i) => reach((i / 90) * Math.PI, aspect, 0.96, tilt))));
  }
  const far = widest.get(key);
  return far + (reach(yaw, aspect, 0.96, tilt) - far) * 0.35;
}

// Where every extreme lands in the frame, from -1 to 1 each way.
export function project(yaw, aspect) {
  const d = distance(yaw, aspect);
  const tall = Math.tan((FOV * Math.PI) / 360);
  const [c, s, ct, st] = [Math.cos(yaw), Math.sin(yaw), Math.cos(TILT), Math.sin(TILT)];
  return EDGES.map(([px, py, pz]) => {
    const [x, y, z] = [px - CENTRE[0], py - CENTRE[1], pz - CENTRE[2]];
    const near = z * c - x * s;
    const depth = d - (near * ct + y * st);
    return [(x * c + z * s) / (depth * tall * aspect), (y * ct - near * st) / (depth * tall)];
  });
}

// The car's turning: follows a drag, coasts after a flick, eases after a key press.
export function createTurn(yaw = START) {
  let goal = null;
  let spin = 0;
  let held = null;
  return {
    get yaw() {
      return yaw;
    },
    grab(x, time) {
      held = { x, time };
      spin = 0;
      goal = null;
    },
    drag(x, time) {
      if (!held) return;
      const moved = (x - held.x) * 0.01;
      const dt = Math.max(1, time - held.time) / 1000;
      yaw += moved;
      spin = spin * 0.6 + (moved / dt) * 0.4;
      held = { x, time };
    },
    release(time, coast = true) {
      if (!held) return;
      // Holding still before letting go means stop here.
      const resting = time - held.time > 80;
      spin = coast && !resting ? Math.max(-MAX_SPIN, Math.min(MAX_SPIN, spin)) : 0;
      held = null;
    },
    nudge(by, ease = true) {
      spin = 0;
      goal = (goal ?? yaw) + by;
      if (!ease) [yaw, goal] = [goal, null];
    },
    // Moves on by `dt` seconds. False once the car has come to rest.
    step(dt) {
      if (held) return false;
      if (goal !== null) {
        yaw += (goal - yaw) * (1 - Math.exp(-EASE * dt));
        if (Math.abs(goal - yaw) < 0.0005) [yaw, goal] = [goal, null];
        return goal !== null;
      }
      const slower = spin * Math.exp(-DRAG * dt);
      yaw += (spin - slower) / DRAG;
      spin = Math.abs(slower) < 0.015 ? 0 : slower;
      return spin !== 0;
    },
  };
}

export const degrees = (yaw) => ((Math.round((yaw * 180) / Math.PI) % 360) + 360) % 360;
