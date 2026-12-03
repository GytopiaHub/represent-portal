import { listMembers } from "@/server/members/queries";
import { MembersTabs } from "./members-tabs";

export async function Members() {
  const data = await listMembers();
  return <MembersTabs {...data} />;
}
