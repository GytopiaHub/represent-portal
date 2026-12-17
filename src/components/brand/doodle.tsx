import { cn } from "@/lib/utils";

// Marker doodles from the channel logo and banner. Decorative only, so they
// are hidden from screen readers and coloured by the parent's text colour.
const PATHS = {
  heart: {
    viewBox: "0 0 24 24",
    width: 2.2,
    d: "M12 20.5c-1.5-1.2-8.6-5.6-8.6-10.6 0-2.8 2-4.6 4.4-4.6 1.9 0 3.4 1.2 4.2 2.9.8-1.7 2.3-2.9 4.2-2.9 2.4 0 4.4 1.8 4.4 4.6 0 5-7.1 9.4-8.6 10.6z",
  },
  rays: { viewBox: "0 0 60 50", width: 4.5, d: "M6 40l9 3M10 24l9 7M24 10l4 12M42 6l-3 13M56 14l-9 9" },
  squiggle: {
    viewBox: "0 0 120 24",
    width: 4.5,
    d: "M3 18C10 4 16 4 21 14s10 10 16 0 11-10 17 0 10 10 16 0 11-10 17 0 10 10 16 0 9-9 14-3",
  },
  crown: { viewBox: "0 0 32 24", width: 2.4, d: "M4 20 2.5 6.5 10 12 16 3l6 9 7.5-5.5L28 20Z" },
} as const;

export function Doodle({ kind, className }: { kind: keyof typeof PATHS; className?: string }) {
  const p = PATHS[kind];
  return (
    <svg
      viewBox={p.viewBox}
      aria-hidden="true"
      focusable="false"
      className={cn("pointer-events-none fill-none stroke-current", className)}
      strokeWidth={p.width}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={p.d} />
    </svg>
  );
}

// The rays and two hearts from the banner, sized to sit beside a figure.
export function DoodleCluster({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn("relative block h-14 w-28 shrink-0 text-accent", className)}>
      <Doodle kind="rays" className="absolute top-0 right-0 h-11.5 w-13.5" />
      <Doodle kind="heart" className="absolute top-1 right-16.5 size-5.5 -rotate-12" />
      <Doodle kind="heart" className="absolute top-8 right-21 size-4 rotate-10" />
    </span>
  );
}
