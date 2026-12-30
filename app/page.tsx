import { Heatmaps } from "../components/heatmaps.tsx";
import { getActivity } from "../lib/activity.ts";

export default async function Home() {
  const { run, build } = await getActivity();
  return <Heatmaps maps={[{ name: "Run", days: run }, { name: "Build", days: build }]} />;
}
