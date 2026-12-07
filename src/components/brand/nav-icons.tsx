// Line icons for the main nav, drawn in the same rounded marker style as the
// doodles. Each link keeps its text label, so the icons are hidden.
const ICONS = {
  dashboard: <path d="M5 19.5v-8M10 19.5V5M15 19.5v-10M20 19.5v-5M3 21h18" />,
  groups: (
    <>
      <path d="M9 17.5V5.2l11-2.2v12.3" />
      <circle cx="6.2" cy="17.6" r="2.9" />
      <circle cx="17.2" cy="15.4" r="2.9" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
      <path d="M3.5 10h17M8 3v4M16 3v4M8 14.5h.01M12 14.5h.01M16 14.5h.01" />
    </>
  ),
  members: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20c0-3.4 2.7-5.6 6-5.6s6 2.2 6 5.6" />
      <circle cx="17" cy="9" r="2.6" />
      <path d="M16.4 14.5c2.8 0 4.8 1.9 4.8 4.8" />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="10" r="3" />
      <path d="M6.6 18.4c1.3-2 3.2-3.1 5.4-3.1s4.1 1.1 5.4 3.1" />
    </>
  ),
};

export type NavIconName = keyof typeof ICONS;

export function NavIcon({ name, className }: { name: NavIconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.1}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {ICONS[name]}
    </svg>
  );
}
