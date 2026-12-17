"use client"

import { Menu } from "@base-ui/react/menu"
import { cn } from "cn"

export type MenuAction = { label: string; onSelect: () => void; danger?: boolean }

// A three-dot button with a short list of actions, styled like Select's list.
export function ActionMenu({
  "aria-label": label,
  actions,
  disabled,
}: {
  "aria-label": string
  actions: ReadonlyArray<MenuAction>
  disabled?: boolean
}) {
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={label}
        disabled={disabled}
        className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-input bg-white text-foreground transition-colors outline-none hover:bg-secondary focus-visible:ring-[3px] focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 data-popup-open:bg-secondary"
      >
        <svg viewBox="0 0 16 16" className="size-4.5" fill="currentColor" aria-hidden="true">
          <circle cx="2.5" cy="8" r="1.6" />
          <circle cx="8" cy="8" r="1.6" />
          <circle cx="13.5" cy="8" r="1.6" />
        </svg>
      </Menu.Trigger>
      <Menu.Portal>
        {/* Above the person sheet, which is z-50. */}
        <Menu.Positioner align="end" sideOffset={8} collisionPadding={8} className="z-60 outline-none">
          <Menu.Popup className="surface min-w-52 origin-(--transform-origin) rounded-2xl bg-popover p-1.5 text-popover-foreground shadow-[0_5px_0_var(--card-shadow),0_14px_30px_rgb(11_34_59/0.3)] transition-[scale,opacity] duration-100 outline-none data-ending-style:scale-[0.98] data-ending-style:opacity-0 data-starting-style:scale-[0.98] data-starting-style:opacity-0 motion-reduce:transition-none">
            {actions.map((a) => (
              <Menu.Item
                key={a.label}
                onClick={a.onSelect}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center rounded-xl px-3 text-sm font-bold whitespace-nowrap outline-none select-none data-highlighted:bg-secondary",
                  a.danger && "text-destructive",
                )}
              >
                {a.label}
              </Menu.Item>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
