"use client"

import { Select as SelectPrimitive } from "@base-ui/react/select"
import { cn } from "cn"

type SelectProps<Value extends string> = {
  value: Value
  onValueChange: (value: Value) => void
  items: ReadonlyArray<{ value: Value; label: string }>
  "aria-label": string
  align?: "start" | "center" | "end"
  /** Styles the closed control. The open list looks the same everywhere. */
  className?: string
}

// Stands in for the native select, whose open list is drawn by the browser or
// OS and ignores the app's fonts (SRS 5.1).
function Select<Value extends string>({
  value,
  onValueChange,
  items,
  "aria-label": label,
  align = "start",
  className,
}: SelectProps<Value>) {
  return (
    <SelectPrimitive.Root
      items={items}
      value={value}
      onValueChange={(next) => {
        if (next !== null) onValueChange(next)
      }}
    >
      <SelectPrimitive.Trigger
        data-slot="select"
        aria-label={label}
        className={cn(
          "inline-flex h-10 min-w-0 cursor-pointer items-center justify-between gap-2 rounded-4xl bg-card pr-3.5 pl-4 text-sm font-extrabold whitespace-nowrap text-card-foreground transition-colors outline-none select-none hover:bg-secondary focus-visible:ring-[3px] focus-visible:ring-ring data-popup-open:bg-secondary",
          className
        )}
      >
        <SelectPrimitive.Value />
        <SelectPrimitive.Icon className="shrink-0 transition-transform data-popup-open:rotate-180 motion-reduce:transition-none">
          <svg viewBox="0 0 16 16" className="size-3.5" {...stroke}>
            <path d="m3 6 5 5 5-5" />
          </svg>
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        {/* Above the settings sheet, which is z-50. */}
        <SelectPrimitive.Positioner
          align={align}
          sideOffset={8}
          collisionPadding={8}
          alignItemWithTrigger={false}
          className="z-60 outline-none select-none"
        >
          <SelectPrimitive.Popup className="surface min-w-[max(var(--anchor-width),11.5rem)] origin-(--transform-origin) overflow-hidden rounded-2xl bg-popover text-popover-foreground shadow-[0_5px_0_var(--card-shadow),0_14px_30px_rgb(11_34_59/0.3)] transition-[scale,opacity] duration-100 outline-none data-ending-style:scale-[0.98] data-ending-style:opacity-0 data-starting-style:scale-[0.98] data-starting-style:opacity-0 motion-reduce:transition-none">
            <SelectPrimitive.List className="max-h-[min(18rem,var(--available-height))] scroll-py-1.5 overflow-y-auto overscroll-contain p-1.5 outline-none [scrollbar-color:#9fb3dc_transparent] [scrollbar-width:thin]">
              {items.map((item) => (
                <SelectPrimitive.Item
                  key={item.value}
                  value={item.value}
                  className="flex min-h-10 cursor-pointer items-center justify-between gap-4 rounded-xl px-3 text-sm font-bold whitespace-nowrap outline-none not-data-[selected]:data-highlighted:bg-secondary data-[selected]:bg-accent data-[selected]:font-extrabold data-[selected]:text-accent-foreground data-[selected]:data-highlighted:inset-ring-2 data-[selected]:data-highlighted:inset-ring-ink"
                >
                  <SelectPrimitive.ItemText>{item.label}</SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator className="shrink-0">
                    <svg viewBox="0 0 16 16" className="size-4" {...stroke}>
                      <path d="m2.5 8.5 4 4 7-9" />
                    </svg>
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.List>
          </SelectPrimitive.Popup>
        </SelectPrimitive.Positioner>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  )
}

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const

export { Select }
