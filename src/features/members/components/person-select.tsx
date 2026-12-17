import { Select } from "@/components/ui/select";
import type { CrewRow } from "@/server/members/queries";

// Picks someone on the crew list. People with the same name as likelyName come
// first, because they're usually the one wanted.
export function PersonSelect({
  "aria-label": label,
  people,
  likelyName,
  value,
  onChange,
}: {
  "aria-label": string;
  people: CrewRow[];
  likelyName: string;
  value: number | null;
  onChange: (id: number | null) => void;
}) {
  const likely = (p: CrewRow) => Number(p.name.toLowerCase() === likelyName.toLowerCase());
  const items = [...people]
    .sort((a, b) => likely(b) - likely(a) || a.name.localeCompare(b.name, "en"))
    .map((p) => ({ value: String(p.id), label: p.instagram ? `${p.name} (@${p.instagram})` : p.name }));
  return (
    <Select
      aria-label={label}
      value={value === null ? "" : String(value)}
      onValueChange={(v) => onChange(v === "" ? null : Number(v))}
      items={[{ value: "", label: "Choose a person" }, ...items]}
      className="h-11 w-full max-w-80 rounded-xl border-2 border-border bg-white px-3 *:first:truncate"
    />
  );
}
