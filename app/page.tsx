import { Runs } from "../components/runs.tsx";
import { getRunLog } from "../lib/runs.ts";

export default async function Home() {
  const { runs, sample } = await getRunLog();
  return <Runs runs={runs} sample={sample} />;
}
