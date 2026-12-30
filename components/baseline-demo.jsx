"use client";

import { useState } from "react";
import { seasons } from "@/data/f1-baseline";

const PICKS = [
  ["My model’s favourite", "model"],
  ["Whoever starts first", "pole"],
];
const count = (hits) => [...hits].filter((hit) => hit === "1").length;

function verdict({ year, model, pole }) {
  const [m, p] = [count(model), count(pole)];
  const result =
    m === p ? "It’s a tie." : m > p ? "My model did better." : "Whoever starts first did better.";
  return `In ${year}, my model picked ${m} of ${model.length} winners. Picking whoever starts first got ${p}. ${result}`;
}

export function BaselineDemo() {
  const [index, setIndex] = useState(seasons.length - 1);
  const season = seasons[index];

  return (
    <div className="season-demo">
      <label className="season-pick">
        <span>Season: <strong>{season.year}</strong></span>
        <input
          type="range"
          min={0}
          max={seasons.length - 1}
          value={index}
          aria-valuetext={String(season.year)}
          onChange={(e) => setIndex(Number(e.target.value))}
        />
      </label>
      <p className="mt-3">Each bead is a race. Solid means that pick won it. This is version 1.1.0.</p>
      <div aria-hidden="true">
        {PICKS.map(([name, key]) => (
          <div key={key} className="bead-row">
            <p>
              {name}: <strong>{count(season[key])}</strong>
            </p>
            <div className="beads">
              {[...season[key]].map((hit, i) => (
                <span key={i} className="bead" data-miss={hit === "0" || undefined} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <p aria-live="polite" className="mt-8 min-h-[6.5rem] max-w-[60ch] text-lg leading-snug sm:min-h-[4rem] sm:text-xl">
        {verdict(season)}
      </p>
    </div>
  );
}
