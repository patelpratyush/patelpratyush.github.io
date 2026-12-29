"use client";

import { useState } from "react";
import { loose } from "@/lib/cord";
import { currentCheck, firstCheck } from "@/lib/ping-check";

const A = [85, 60];
const B = [435, 60];
const SAYS = {
  cut: "The network is cut.",
  connected: "The network is connected.",
  error: "Error: ping didn’t run.",
};

function grade(verdict, { cut, installed }) {
  if (verdict === "error") return "It admits it doesn’t know.";
  if ((verdict === "cut") !== cut) return "Wrong. Look at the cord.";
  return installed ? "Right." : "Right, but only by luck.";
}

export function PingDemo() {
  const [world, setWorld] = useState({ cut: false, installed: false });
  const { cut, installed } = world;
  const d = cut ? loose(A, B) + loose(B, A) : `M${A.join(" ")}L${B.join(" ")}`;
  const checks = [
    ["My first check", firstCheck(world)],
    ["The check now", currentCheck(world)],
  ];

  return (
    <div className="ping-demo">
      <div>
        <p>The cord is the network. Cut it, or install ping, and see what each check says.</p>
        <div className="cluster mt-8">
          <svg viewBox="0 0 520 130" aria-hidden="true">
            <path d={d} className="cluster-shadow" />
            <path d={d} className="cluster-edge" />
            <path d={d} className="cluster-cord" />
          </svg>
          {[["Node 1", "16.35%"], ["Node 2", "83.65%"]].map(([name, left]) => (
            <div key={name} className="node" style={{ left, top: "46%" }}>
              <p className="node-name">{name}</p>
            </div>
          ))}
          <button
            type="button"
            className="cut-button"
            style={{ left: "50%", top: "46%" }}
            aria-label={cut ? "Tie the cord" : "Cut the cord"}
            onClick={() => setWorld({ ...world, cut: !cut })}
          >
            {cut ? "Tie" : "Cut"}
          </button>
        </div>
        <label className="permission mt-4">
          <input
            type="checkbox"
            checked={installed}
            onChange={() => setWorld({ ...world, installed: !installed })}
          />
          ping is installed
        </label>
      </div>
      <div className="ping-checks" aria-live="polite">
        {checks.map(([name, verdict]) => (
          <div key={name}>
            <p>{name} says</p>
            <p className="ping-verdict">{SAYS[verdict]}</p>
            <p>{grade(verdict, world)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
