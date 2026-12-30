"use client";

import Link from "next/link";
import { useState } from "react";
import { RaceCar } from "./race-car";
import { drivers, SIMS } from "@/data/f1-abu-dhabi";

const ROW = 40;
const DRIVER_ROW = 56;
const PITCH = 0.6; // the same for every strand, so a bundle's thickness is its count

// Places nobody on this list reached, in the runs or for real, are left out.
const OUT = drivers[0].landings.length - 1;
const LAST = Math.max(
  ...drivers.map((d) => Math.max(d.finish ?? 0, d.landings.slice(0, OUT).findLastIndex(Boolean) + 1))
);
const rows = (landings) => [...landings.slice(0, LAST), landings[OUT]];

const ordinal = (n) => n + (["th", "st", "nd", "rd"][n > 3 && n < 21 ? 0 : n % 10] ?? "th");

// One curve per simulated race, from the end of the cord to where it finished.
function fibres(landings, from) {
  return landings.flatMap((count, row) =>
    Array.from({ length: count }, (_, i) => {
      const to = ((row + 0.5) * ROW + (i - (count - 1) / 2) * PITCH).toFixed(1);
      const start = (from + ((i + 0.5) / count - 0.5) * 8).toFixed(1);
      return `M118 ${start}C330 ${start} 330 ${to} 600 ${to}`;
    })
  );
}

// Seen from above, parked where the driver really finished.
function Car({ row }) {
  return (
    <svg className="car" viewBox="0 0 100 40" style={{ transform: `translateY(${row * ROW}px)` }}>
      <path d="M22 6V34M73 6V34" className="car-axle" />
      <path d="M12 1h18v9H12zM12 30h18v9H12zM66 2h14v8H66zM66 30h14v8H66z" className="car-tyre" />
      <path d="M2 8h7v24H2zM90 4h6v32h-6z" className="car-body" />
      <path d="M9 17L28 11H52L62 16L92 18V22L62 24L52 29H28L9 23Z" className="car-body" />
      <path d="M42 16H54L59 20L54 24H42Z" className="car-tyre" />
      <circle cx="48" cy="20" r="3.5" className="car-body" />
    </svg>
  );
}

export function RaceStrands() {
  const [picked, setPicked] = useState(0);
  const driver = drivers[picked];
  const y = DRIVER_ROW * (picked + 0.5);
  const landings = rows(driver.landings);
  const strands = fibres(landings, y);
  const real = driver.finish === null ? LAST : driver.finish - 1;

  return (
    <section>
      <div className="wrap pb-20 pt-10 sm:pb-28">
        <div className="with-car">
          <div>
          <h3 className="project-title">F1 Insight Hub</h3>
          <p className="mt-4 max-w-[34ch] text-xl font-medium leading-snug sm:text-2xl">
            An F1 stats site that also tries to predict races.
          </p>
          <p className="mt-5 max-w-[62ch] leading-relaxed">
            This is my model’s prediction for the last race of 2026, in Abu Dhabi. Each strand is
            one simulated race. Pick a driver to see where they finished in {SIMS} of them. The
            small car is parked where they really finished.
          </p>
          </div>
          <RaceCar />
        </div>

        <div className="race">
          <fieldset className="min-w-0">
            <legend className="sr-only">Driver</legend>
            <div className="driver-list">
              {drivers.map((option, i) => (
                <label key={option.name} className="driver">
                  <input
                    type="radio"
                    name="driver"
                    checked={i === picked}
                    onChange={() => setPicked(i)}
                  />
                  {option.name}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="fray" aria-hidden="true">
            <svg viewBox={`0 0 600 ${ROW * (LAST + 1)}`} preserveAspectRatio="none">
              <path d={strands.join("")} className="fibre-shadow" />
              <path d={strands.join("")} className="fibre" />
              <path d={strands.filter((_, i) => i % 4 === 0).join("")} className="fibre fibre-dark" />
              <path d={`M0 ${y}H120`} className="trunk-edge" />
              <path d={`M0 ${y}H120`} className="trunk" />
            </svg>
            <div className="relative">
              {landings.map((_, i) => (
                <p key={i} className="landing" data-real={i === real || undefined}>
                  {i === LAST ? "Out" : i + 1}
                </p>
              ))}
              <Car row={real} />
            </div>
          </div>
        </div>

        <p aria-live="polite" className="mt-8 min-h-[5.5rem] max-w-[60ch] text-lg leading-snug sm:min-h-[3.5rem] sm:text-xl">
          <strong className="font-bold">
            {driver.name} won {Math.round(driver.win * 100)}% of the simulations.
          </strong>{" "}
          In the real race, {driver.name} started {ordinal(driver.grid)} and{" "}
          {driver.finish === null ? "didn’t finish" : `finished ${ordinal(driver.finish)}`}.
        </p>

        <div className="mt-8 max-w-[66ch] space-y-4 leading-relaxed">
          <p>
            It’s right about the winner a bit more than half the time. In 2026 it lost to a much
            simpler rule: pick whoever starts first.
          </p>
          <p className="flex flex-wrap gap-x-6 gap-y-2 font-semibold">
            <Link className="link" href="/projects/f1-insight-hub">The simple rule that beat my model</Link>
            <a className="link" href="https://f1-insight-hub.vercel.app">Open F1 Insight Hub</a>
            <a className="link" href="https://github.com/patelpratyush/F1-Insight-Hub">F1 Insight Hub’s code</a>
          </p>
        </div>
      </div>
    </section>
  );
}
