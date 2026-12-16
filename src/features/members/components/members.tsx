import { listCrew } from "@/server/members/queries";
import { CrewBrowser } from "./crew-browser";

export async function Members() {
  const data = await listCrew();
  return <CrewBrowser {...data} />;
}
