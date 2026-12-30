"use client";

import { useRef, useState } from "react";
import { drawCar } from "@/lib/car";

const STEP = Math.PI / 12;
const KEYS = { ArrowLeft: -STEP, ArrowDown: -STEP, ArrowRight: STEP, ArrowUp: STEP };

export function RaceCar() {
  const [yaw, setYaw] = useState(-2.5);
  const from = useRef(null);
  const { polygons, shadow } = drawCar(yaw);
  const degrees = Math.round((((yaw * 180) / Math.PI) % 360) + 360) % 360;

  return (
    <div
      className="race-car"
      role="slider"
      tabIndex={0}
      aria-label="Turn the car"
      aria-valuemin={0}
      aria-valuemax={360}
      aria-valuenow={degrees}
      aria-valuetext={`${degrees} degrees`}
      onKeyDown={(e) => {
        if (!KEYS[e.key]) return;
        e.preventDefault();
        setYaw(yaw + KEYS[e.key]);
      }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        from.current = { x: e.clientX, yaw };
      }}
      onPointerMove={(e) => {
        if (from.current) setYaw(from.current.yaw + (e.clientX - from.current.x) * 0.01);
      }}
      onPointerUp={() => (from.current = null)}
      onPointerCancel={() => (from.current = null)}
    >
      <svg viewBox="-430 -210 860 470" aria-hidden="true">
        <g className="race-car-shadow">
          {shadow.map((points, i) => <polygon key={i} points={points} />)}
        </g>
        {polygons.map(([points, fill], i) => (
          <polygon key={i} points={points} fill={fill} stroke={fill} strokeLinejoin="round" />
        ))}
      </svg>
      <p>Drag the car to turn it.</p>
    </div>
  );
}
