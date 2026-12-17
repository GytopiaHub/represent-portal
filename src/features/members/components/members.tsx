import { listCrew } from "@/server/members/queries";
import { CrewBrowser } from "./crew-browser";

// person is who to open first, from a name on the dashboard.
export async function Members({ searchParams }: { searchParams: Promise<{ person?: string | string[] }> }) {
  const [data, { person }] = await Promise.all([listCrew(), searchParams]);
  const initial = data.people.find((p) => String(p.id) === person);
  // Keyed so following another link starts from that person.
  return <CrewBrowser key={initial?.id} {...data} initial={initial} />;
}
