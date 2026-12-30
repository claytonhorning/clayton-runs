export type BuildDay = { date: string; count: number; level: number };

const LEVELS = ["NONE", "FIRST_QUARTILE", "SECOND_QUARTILE", "THIRD_QUARTILE", "FOURTH_QUARTILE"];

type Calendar = {
  contributionCalendar: {
    weeks: { contributionDays: { date: string; contributionCount: number; contributionLevel: string }[] }[];
  };
};

async function query<T>(token: string, login: string, fields: string): Promise<T> {
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: `query($login: String!) { user(login: $login) { ${fields} } }`, variables: { login } }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
  const { data, errors } = await response.json();
  if (errors?.length || !data?.user) throw new Error(`GitHub could not answer: ${errors?.[0]?.message ?? "no such user"}`);
  return data.user;
}

/** Every day with contributions, for all years on the GitHub profile. */
export async function fetchBuildDays(token: string, login: string): Promise<BuildDay[]> {
  const { contributionsCollection } = await query<{ contributionsCollection: { contributionYears: number[] } }>(
    token, login, "contributionsCollection { contributionYears }",
  );
  const years = contributionsCollection.contributionYears.map(
    (year) => `y${year}: contributionsCollection(from: "${year}-01-01T00:00:00Z", to: "${year}-12-31T23:59:59Z") {
      contributionCalendar { weeks { contributionDays { date contributionCount contributionLevel } } }
    }`,
  );
  if (!years.length) return [];
  const calendars = await query<Record<string, Calendar>>(token, login, years.join("\n"));
  return Object.values(calendars)
    .flatMap((year) => year.contributionCalendar.weeks)
    .flatMap((week) => week.contributionDays)
    .filter((day) => day.contributionCount > 0)
    .map((day) => ({ date: day.date, count: day.contributionCount, level: Math.max(1, LEVELS.indexOf(day.contributionLevel)) }));
}
