"use client"

import { useEffect, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { IconInfoCircle } from "@tabler/icons-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { FormattedDescription } from "./formatted-description"

interface CompetencyInfoProps {
  name?: string | null
  /** Competency.description — may be long and in points; newlines are kept. */
  description?: string | null
  className?: string
}

const OPEN_DELAY = 250
const CLOSE_DELAY = 200

/**
 * ⓘ beside a competency name that shows its description in a popup, so long,
 * multi-point descriptions never fill the assessment table.
 *
 * Mouse: opens on hover; a click pins it open until a click outside / Esc.
 * Touch and keyboard: tap / Enter toggles it (no hover on mobile).
 * Renders nothing when there is no description.
 */
export function CompetencyInfo({ name, description, className }: CompetencyInfoProps) {
  const t = useTranslations("CompetencyDictionary")
  const [open, setOpen] = useState(false)
  const [pinned, setPinned] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearTimer = () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }
  useEffect(() => clearTimer, [])

  const text = description?.trim()
  if (!text) return null

  const hoverOpen = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || pinned) return
    clearTimer()
    timer.current = setTimeout(() => setOpen(true), OPEN_DELAY)
  }
  const hoverClose = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || pinned) return
    clearTimer()
    timer.current = setTimeout(() => setOpen(false), CLOSE_DELAY)
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        clearTimer()
        setOpen(next)
        if (!next) setPinned(false)
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={t("viewDescription", { name: name ?? "" })}
          className={cn(
            "inline-flex size-5 shrink-0 items-center justify-center rounded-full align-middle text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            open && "text-primary",
            className,
          )}
          onPointerEnter={hoverOpen}
          onPointerLeave={hoverClose}
          onClick={(e) => {
            // Radix toggles on click; a click while hover-opened should pin, not close.
            if (open && !pinned) {
              e.preventDefault()
              clearTimer()
              setPinned(true)
              return
            }
            setPinned(!open)
          }}
        >
          <IconInfoCircle className="size-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        side="bottom"
        collisionPadding={12}
        className="w-[min(28rem,calc(100vw-2rem))] p-0"
        onPointerEnter={(e) => { if (e.pointerType === "mouse") clearTimer() }}
        onPointerLeave={hoverClose}
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {name && (
          <div className="border-b px-4 py-2.5 text-sm font-semibold leading-snug">{name}</div>
        )}
        <FormattedDescription
          text={text}
          className="max-h-[min(60vh,28rem)] overflow-y-auto px-4 py-3 text-sm leading-relaxed text-muted-foreground"
        />
      </PopoverContent>
    </Popover>
  )
}
