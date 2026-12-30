"use client";

import { useEffect, useRef, useState } from "react";
import { createTurn, degrees, START } from "@/lib/car";

const STEP = Math.PI / 12;
const KEYS = { ArrowLeft: -STEP, ArrowDown: -STEP, ArrowRight: STEP, ArrowUp: STEP };
const canDraw = () => {
  const gl = document.createElement("canvas").getContext("webgl2");
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return Boolean(gl);
};
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// A photograph of the car until the 3D one is ready, or for good where it can't be drawn.
export function RaceCar() {
  const root = useRef(null);
  const canvas = useRef(null);
  const turn = useRef(null);
  const [state, setState] = useState("still"); // then "live", or "failed"

  useEffect(() => {
    const frame = canvas.current;
    const slider = root.current;
    const abort = new AbortController();
    const { signal } = abort;
    let car, request, last;
    let seen = false;
    const motion = createTurn();

    const paint = () => {
      car.draw(motion.yaw);
      const now = degrees(motion.yaw);
      slider.setAttribute("aria-valuenow", now);
      slider.setAttribute("aria-valuetext", `${now} degrees`);
    };
    // Draws once, and keeps drawing only while the car is moving and on screen.
    const tick = (time) => {
      request = null;
      const moving = motion.step(Math.min(0.2, (time - (last ?? time - 16)) / 1000));
      paint();
      last = moving ? time : null;
      if (moving) wake();
    };
    const wake = () => {
      if (car && seen && !request) request = requestAnimationFrame(tick);
    };
    turn.current = { motion, wake };

    const load = async () => {
      if (!canDraw()) return setState("failed"); // before downloading anything
      try {
        const { createCarScene } = await import("@/lib/car-scene");
        signal.throwIfAborted();
        const scene = await createCarScene(frame, { signal });
        car = scene;
        const size = () => {
          car.resize(frame.clientWidth, frame.clientHeight);
          paint(); // now, since resizing clears the canvas
        };
        const shade = () => {
          car.shade(document.documentElement.dataset.theme === "light" ? 0.82 : 1);
          wake();
        };
        shade();
        car.resize(frame.clientWidth, frame.clientHeight);
        await car.compile();
        if (signal.aborted) return;
        const resized = new ResizeObserver(size);
        resized.observe(frame);
        const themed = new MutationObserver(shade);
        themed.observe(document.documentElement, { attributeFilter: ["data-theme"] });
        signal.addEventListener("abort", () => {
          resized.disconnect();
          themed.disconnect();
        });
        paint();
        setState("live");
      } catch {
        if (!signal.aborted) setState("failed");
      }
    };

    frame.addEventListener("webglcontextlost", () => {
      if (!signal.aborted) setState("failed");
    }, { signal });

    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      load();
    }, { rootMargin: "500px" });
    const inView = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      wake();
    });
    near.observe(slider);
    inView.observe(slider);

    return () => {
      abort.abort();
      near.disconnect();
      inView.disconnect();
      cancelAnimationFrame(request);
      car?.dispose();
      car = null;
    };
  }, []);

  const move = (action) => {
    const { motion, wake } = turn.current;
    action(motion);
    wake();
  };
  const live = state === "live";
  const slider = {
    role: "slider",
    tabIndex: 0,
    "aria-label": "Turn the car",
    "aria-valuemin": 0,
    "aria-valuemax": 360,
    "aria-valuenow": degrees(START),
    "aria-valuetext": `${degrees(START)} degrees`,
    onKeyDown(e) {
      if (!KEYS[e.key]) return;
      e.preventDefault();
      move((motion) => motion.nudge(KEYS[e.key], !calm()));
    },
    onPointerDown(e) {
      if (!live || e.button) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      move((motion) => motion.grab(e.clientX, e.timeStamp));
    },
    onPointerMove: (e) => live && move((motion) => motion.drag(e.clientX, e.timeStamp)),
    onPointerUp: (e) => live && move((motion) => motion.release(e.timeStamp, !calm())),
    onPointerCancel: (e) => live && move((motion) => motion.release(e.timeStamp, false)),
  };

  return (
    <div ref={root} className="race-car" data-state={state} {...(state === "failed" ? {} : slider)}>
      <div className="race-car-frame">
        {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
        <img
          src="/car/still.webp"
          alt={state === "failed" ? "A pearl white and emerald Formula 1 car, number 28" : ""}
          width={1419}
          height={705}
          loading="lazy"
          decoding="async"
          draggable={false}
        />
        <canvas ref={canvas} aria-hidden="true" />
      </div>
      <p>Drag the car to turn it.</p>
    </div>
  );
}
