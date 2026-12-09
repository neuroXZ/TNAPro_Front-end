import { cn } from "@/lib/utils"

// A point marker at the start of a line: i./ii./.../xxx., a./b./.../aa./bb., 1./2., or a bullet.
// Deliberately narrow so ordinary words ("Mr.", "No.") are never read as markers.
const MARKER = /^(\s*)((?:[ivxl]{1,6}|[a-z]|([a-z])\3|\d{1,2})\.|[•▪●-])\s+(.*)$/i

interface FormattedDescriptionProps {
  text: string
  className?: string
}

/**
 * Renders a competency description that may be written in points (one point per line, sub-points
 * indented with spaces, as loaded for NIISe JAP). Each point gets a hanging indent so wrapped lines
 * align with the text, not the marker. Plain one-paragraph text renders exactly as before.
 */
export function FormattedDescription({ text, className }: FormattedDescriptionProps) {
  const lines = text.replace(/\r\n/g, "\n").split("\n")
  return (
    <div className={cn("space-y-0.5", className)}>
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-2" aria-hidden />
        const m = line.match(MARKER)
        if (!m) return <p key={i}>{line.trim()}</p>
        const depth = Math.min(Math.floor(m[1].length / 3), 3)
        return (
          <div key={i} className="flex gap-1.5" style={{ paddingLeft: `${depth * 1.25}rem` }}>
            <span className="shrink-0 tabular-nums">{m[2]}</span>
            <span className="min-w-0">{m[4]}</span>
          </div>
        )
      })}
    </div>
  )
}
