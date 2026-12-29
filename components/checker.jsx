"use client";

import { useEffect, useRef, useState } from "react";
import { effectTimes, explain } from "@/lib/linearizable";
import { createScene } from "@/lib/checker-scene";

const CLIENTS = ["A", "B", "C"];

// Times are percentages of the lane width.
const INITIAL = [
  { id: "a1", client: "A", type: "set", value: 1, start: 4, end: 28 },
  { id: "b1", client: "B", type: "set", value: 2, start: 36, end: 60 },
  { id: "c1", client: "C", type: "get", value: 1, start: 46, end: 68 },
  { id: "a2", client: "A", type: "get", value: 2, start: 70, end: 92 },
];

const STALE_START = 72;
const STEPS = { ArrowLeft: -2, ArrowDown: -2, ArrowRight: 2, ArrowUp: 2 };

const label = (op) => `${op.type === "set" ? "wrote" : "read"} ${op.value}`;

function moveOp(ops, id, wantedStart) {
  const op = ops.find((o) => o.id === id);
  const length = op.end - op.start;
  // A client does one thing at a time, so its operations cannot overlap.
  const siblings = ops.filter((o) => o.client === op.client && o.id !== id);
  const min = Math.max(0, ...siblings.filter((o) => o.end <= op.start).map((o) => o.end + 1));
  const max =
    Math.min(100, ...siblings.filter((o) => o.start >= op.end).map((o) => o.start - 1)) - length;
  const start = Math.min(max, Math.max(min, wantedStart));
  return ops.map((o) => (o.id === id ? { ...o, start, end: start + length } : o));
}

function Block({ op, impossible, scene, held, setHeld, onMove }) {
  const offset = useRef(0);
  return (
    <div
      role="slider"
      tabIndex={0}
      data-op={op.id}
      data-type={op.type}
      data-impossible={impossible || undefined}
      aria-label={`Client ${op.client} ${label(op)}, start time`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(op.start)}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        offset.current = scene.current.timeAt(op.id, e.clientX) - op.start;
        setHeld(op.id);
      }}
      onPointerMove={(e) => {
        if (held) onMove(op.id, scene.current.timeAt(op.id, e.clientX) - offset.current);
      }}
      onPointerUp={() => setHeld(null)}
      onPointerCancel={() => setHeld(null)}
      onKeyDown={(e) => {
        if (!STEPS[e.key]) return;
        e.preventDefault();
        onMove(op.id, op.start + STEPS[e.key]);
      }}
      className="block-3d"
      style={{ left: `${op.start}%`, width: `${op.end - op.start}%` }}
    >
      <span data-shadow className="block-shadow" />
      <span className="block-left" />
      <span className="block-right" />
      <span className="block-top" />
      <span className="block-front">{label(op)}</span>
    </div>
  );
}

export function Checker() {
  const [ops, setOps] = useState(INITIAL);
  const [held, setHeld] = useState(null);
  const stage = useRef(null);
  const plane = useRef(null);
  const canvas = useRef(null);
  const scene = useRef(null);

  const { order, impossible, reasons } = explain(ops);
  const consistent = impossible.length === 0;
  const times = effectTimes(order);

  useEffect(() => {
    scene.current = createScene({
      stage: stage.current,
      plane: plane.current,
      canvas: canvas.current,
      reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
    });
    return () => scene.current.destroy();
  }, []);

  useEffect(() => {
    scene.current.update({ ops, order, impossible, times, held });
  });

  // Until JavaScript runs, a still cord shows the same order.
  const still = [
    [0, 100],
    ...order.map((op) => [times[op.id], CLIENTS.indexOf(op.client) * 100 + 50]),
    [100, 200],
  ].join(" ");

  return (
    <div>
      <div ref={stage} className="stage">
        <div ref={plane} className="tabletop">
          <span className="tabletop-edge" />
          <div className="lanes">
            {CLIENTS.map((client) => (
              <div key={client} className="lane-row">
                <span className="lane-name">Client {client}</span>
                <div data-lane={client} className="lane">
                  {ops
                    .filter((op) => op.client === client)
                    .map((op) => (
                      <Block
                        key={op.id}
                        op={op}
                        impossible={impossible.includes(op)}
                        scene={scene}
                        held={held === op.id}
                        setHeld={setHeld}
                        onMove={(id, start) => setOps((prev) => moveOp(prev, id, start))}
                      />
                    ))}
                </div>
              </div>
            ))}
            <svg className="still-cord" viewBox="0 0 100 300" preserveAspectRatio="none" aria-hidden="true">
              <polyline points={still} />
            </svg>
          </div>
          <span className="time-label">Earlier</span>
          <span className="time-label time-label-end">Later</span>
        </div>
        <canvas ref={canvas} className="cord" aria-hidden="true" />
      </div>

      <div className="verdict">
        <p aria-live="polite" className="max-w-[60ch] text-lg leading-snug sm:text-xl">
          <strong className="font-bold">
            {consistent ? "An order works. " : "No order works. "}
          </strong>
          {consistent
            ? `${order.map((op) => `${op.client} ${label(op)}`).join(", then ")}.`
            : reasons.join(" ")}
        </p>
        <button
          type="button"
          onClick={() => setOps(consistent ? moveOp(INITIAL, "c1", STALE_START) : INITIAL)}
          className="stage-button"
        >
          {consistent ? "Cause a stale read" : "Put it back"}
        </button>
      </div>
    </div>
  );
}
