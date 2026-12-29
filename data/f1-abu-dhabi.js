// Real output of F1 Insight Hub's model (v1.1.0) for the 2026 Abu Dhabi Grand Prix.
// 10,000 runs, seed 202623, ratings from earlier races only, dry race assumed.
// landings: finishes 1 to 22, then retirements, over the first 200 runs.
export const SIMS = 200;

// The six drivers the model gave the best chance of winning.
export const drivers = [
  { name: "Antonelli", grid: 2, finish: 3, win: 0.313, landings: [62, 31, 31, 11, 9, 7, 6, 3, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 39] },
  { name: "Verstappen", grid: 4, finish: 1, win: 0.215, landings: [50, 36, 25, 24, 16, 10, 9, 3, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 26] },
  { name: "Russell", grid: 3, finish: 4, win: 0.175, landings: [29, 42, 33, 27, 19, 12, 11, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 24] },
  { name: "Hadjar", grid: 1, finish: 8, win: 0.086, landings: [17, 32, 12, 39, 22, 23, 14, 6, 6, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 28] },
  { name: "Norris", grid: 7, finish: 5, win: 0.079, landings: [16, 16, 33, 22, 24, 19, 20, 8, 2, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 37] },
  { name: "Piastri", grid: 5, finish: 2, win: 0.06, landings: [10, 16, 23, 25, 24, 29, 22, 11, 3, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 35] },
];
