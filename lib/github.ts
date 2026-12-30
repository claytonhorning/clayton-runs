export type BuildDay = { date: string; count: number; level: number };

const LEVELS = ["NONE", "FIRST_QUARTILE", "SECOND_QUARTILE", "THIRD_QUARTILE", "FOURTH_QUARTILE"];
const QUERY = `query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar { weeks { contributionDays { date contributionCount contributionLevel } } }
    }
  }
}`;

type Day = { date: string; contributionCount: number; contributionLevel: string };

/** The same year of days as the calendar on the GitHub profile, oldest first, starting on a Sunday. */
export async function fetchBuildDays(token: string, login: string): Promise<BuildDay[]> {
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: QUERY, variables: { login } }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
  const { data, errors } = await response.json();
  const weeks: { contributionDays: Day[] }[] | undefined =
    data?.user?.contributionsCollection?.contributionCalendar?.weeks;
  if (!weeks?.length) throw new Error(`GitHub returned no calendar: ${errors?.[0]?.message ?? "unknown reason"}`);
  return weeks
    .flatMap((week) => week.contributionDays)
    .map((day) => ({ date: day.date, count: day.contributionCount, level: Math.max(0, LEVELS.indexOf(day.contributionLevel)) }));
}
