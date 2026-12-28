"use client";

import { useRef, useState } from "react";
import { linearize } from "@/lib/linearizable";

const CLIENTS = ["A", "B", "C"];

// Times are percentages of the track width.
const INITIAL = [
  { id: "a1", client: "A", type: "set", value: 1, start: 4, end: 28 },
  { id: "b1", client: "B", type: "set", value: 2, start: 36, end: 60 },
  { id: "c1", client: "C", type: "get", value: 1, start: 46, end: 68 },
  { id: "a2", client: "A", type: "get", value: 2, start: 70, end: 92 },
];

const STALE_START = 72;

// The history plays back in time order on load. Fixed per bar, because changing
// the delay of a finished animation while dragging would restart it.
const INTRO_DELAY = Object.fromEntries(INITIAL.map((op) => [op.id, 150 + op.start * 10]));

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

function Operation({ op, order, point, onMove }) {
  const drag = useRef(null);
  const [dragging, setDragging] = useState(false);
  const label = op.type === "set" ? `set ${op.value}` : `got ${op.value}`;
  const step = { ArrowLeft: -2, ArrowDown: -2, ArrowRight: 2, ArrowUp: 2 };

  function endDrag() {
    drag.current = null;
    setDragging(false);
  }

  return (
    <>
      <div
        role="slider"
        tabIndex={0}
        aria-label={`Client ${op.client} ${label}, start time`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(op.start)}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = {
            x: e.clientX,
            start: op.start,
            width: e.currentTarget.parentElement.offsetWidth,
          };
          setDragging(true);
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const { x, start, width } = drag.current;
          onMove(op.id, start + ((e.clientX - x) / width) * 100);
        }}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={(e) => {
          if (!step[e.key]) return;
          e.preventDefault();
          onMove(op.id, op.start + step[e.key]);
        }}
        className={`absolute inset-y-1.5 flex cursor-grab touch-pan-y select-none items-center justify-center rounded-full text-base font-semibold text-ink bar draw active:cursor-grabbing ${
          op.type === "set" ? "bg-marigold" : "bg-cornflower"
        } ${dragging ? "bar-lifted" : ""}`}
        style={{
          left: `${op.start}%`,
          width: `${op.end - op.start}%`,
          animationDelay: `${INTRO_DELAY[op.id]}ms`,
        }}
      >
        {label}
      </div>
      <span
        aria-hidden="true"
        className={`marker pointer-events-none absolute -bottom-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-text text-xs font-bold text-ink ${
          dragging ? "marker-dragging" : ""
        } ${order ? "" : "marker-hidden"}`}
        style={{
          left: `clamp(0px, ${point ?? op.start}% - 12px, 100% - 24px)`,
          animationDelay: `${INTRO_DELAY[op.id] + 450}ms`,
        }}
      >
        {order}
      </span>
    </>
  );
}

export function Hero() {
  const [ops, setOps] = useState(INITIAL);
  const order = linearize(ops);
  const consistent = order !== null;

  // Each operation takes effect as early as the order it was given allows.
  const placed = {};
  let time = 0;
  order?.forEach((op, i) => {
    time = Math.max(time, op.start);
    placed[op.id] = { order: i + 1, point: time };
  });

  return (
    <div
      className={`relative isolate overflow-hidden transition-colors duration-500 motion-reduce:transition-none ${
        consistent ? "bg-ink" : "bg-fault"
      }`}
    >
      <header className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-6 font-semibold">
        <span>Pratyush Patel</span>
        <nav aria-label="Main">
          <ul className="flex gap-5 sm:gap-8">
            <li><a className="link" href="#projects">Projects</a></li>
            <li><a className="link" href="#experience">Experience</a></li>
            <li><a className="link" href="#contact">Contact</a></li>
          </ul>
        </nav>
      </header>

      <section className="wrap pb-14 pt-8 sm:pb-20 sm:pt-12">
        <h1 className={`display transition-colors duration-500 ${consistent ? "text-text" : "text-coral"} text-[clamp(2rem,4.6vw,3.75rem)]`}>
          Hi, I am Pratyush.
        </h1>
        <p className="mt-6 max-w-[58ch] text-lg leading-relaxed">
          I&apos;m a forward deployed engineer at Tata Consultancy
          Services, and I did my bachelor&apos;s and master&apos;s in computer science at
          Stevens. On the side I built an F1 stats site and a tool that breaks databases
          to see what goes wrong.
        </p>

        <div className="raised relative mt-10 rounded-[1.75rem] p-5 sm:mt-12 sm:p-8">
          <div
            aria-hidden="true"
            className={`glow transition-colors duration-500 ${consistent ? "bg-cornflower" : "bg-coral"}`}
          />
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between lg:gap-12">
            <p className="max-w-[62ch] leading-relaxed">
              Three clients share one stored value. Drag a bar to change when it
              happened, and this checker looks for an order that explains every result.
            </p>
            <button
              type="button"
              onClick={() => setOps(consistent ? moveOp(INITIAL, "c1", STALE_START) : INITIAL)}
              className="shrink-0 self-start rounded-full bg-text px-6 py-3 font-semibold text-ink transition-transform active:scale-[0.97]"
            >
              {consistent ? "Cause a stale read" : "Put it back"}
            </button>
          </div>

          <div className="mt-6 flex flex-col gap-3">
            {CLIENTS.map((client) => (
              <div key={client} className="sm:flex sm:items-center">
                <span className="block text-sm font-semibold sm:w-24 sm:text-base">
                  Client {client}
                </span>
                <div className="relative mt-1 h-14 flex-1 groove rounded-full sm:mt-0">
                  {ops
                    .filter((op) => op.client === client)
                    .map((op) => (
                      <Operation
                        key={op.id}
                        op={op}
                        order={placed[op.id]?.order}
                        point={placed[op.id]?.point}
                        onMove={(id, start) => setOps((prev) => moveOp(prev, id, start))}
                      />
                    ))}
                </div>
              </div>
            ))}
          </div>

          <p aria-live="polite" className="mt-6 sm:pl-24">
            <strong>{consistent ? "Consistent." : "Inconsistent."}</strong>{" "}
            {consistent
              ? "The numbers show one order that explains every result."
              : "No single order can explain what every client saw."}
          </p>
        </div>
      </section>
    </div>
  );
}
