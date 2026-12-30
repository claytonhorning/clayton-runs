// What finishes a month: days with a contribution for the cabin, and miles run for the mountains.
// Change USUAL for every month, or add a month to GOALS to give it its own.
const USUAL = { days: 20, miles: 40 };

/** @type {Record<string, { days?: number, miles?: number }>} */
const GOALS = {
  "2027-01": { days: 20, miles: 40 },
  "2027-02": { days: 20, miles: 40 },
  "2027-03": { days: 20, miles: 40 },
};

export const goalOf = (/** @type {string} */ month) => ({ ...USUAL, ...GOALS[month] });

/**
 * How much of the mountains stands after each run: 0 before the first, up to 1 when the goal is met.
 * Runs after that aren't listed.
 */
export function levelsOf(/** @type {number[]} */ runs, /** @type {number} */ goal) {
  const levels = [0];
  let miles = 0;
  for (const run of runs) {
    if (levels.at(-1) === 1) break;
    miles += run;
    // The lowest part is hidden behind the trees, so even a short first run starts above it.
    levels.push(miles >= goal - 0.05 ? 1 : 0.14 + (0.86 * miles) / goal);
  }
  return levels;
}
