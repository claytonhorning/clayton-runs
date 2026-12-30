// Where each month is set. Months that aren't listed get the made-up coast.
/** @type {Record<string, { id: string, name: string }>} */
const PLACES = {
  "2027-01": { id: "bariloche", name: "Bariloche, Argentina" },
  "2027-02": { id: "lofoten", name: "Lofoten, Norway" },
  "2027-03": { id: "milford", name: "Milford Sound, New Zealand" },
};
/** The month the site starts at. Nothing before it is shown. */
export const START = "2026-12";
/** The first and last months set somewhere real. From the first on, a month that isn't over shows what is left to earn. */
export const FIRST = Object.keys(PLACES)[0];
export const LAST = Object.keys(PLACES).at(-1) ?? FIRST;
export const placeOf = (/** @type {string} */ month) => PLACES[month] ?? { id: "coast", name: "" };
