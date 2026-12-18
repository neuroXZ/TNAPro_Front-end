import { Badge } from "@/components/ui/badge"
import { IconCircleCheck, IconClockHour4, IconCircleDashed, IconMinus } from "@tabler/icons-react"
import { useTranslations } from "next-intl"
import type { RaterStatus } from "../types"

// Same colours and icons as the Submission Tracking report, so the two pages read alike.
const STATUS_STYLE: Record<RaterStatus, { badge: string; icon: typeof IconCircleCheck }> = {
  SUBMITTED: { badge: "bg-green-100 text-green-700", icon: IconCircleCheck },
  DRAFT: { badge: "bg-amber-100 text-amber-700", icon: IconClockHour4 },
  NOT_STARTED: { badge: "bg-red-100 text-red-700", icon: IconCircleDashed },
  NONE: { badge: "bg-muted text-muted-foreground", icon: IconMinus },
}

interface RaterStatusBadgesProps {
  selfStatus: RaterStatus
  superiorStatus: RaterStatus
  /** superiorOnlyAssessment: self is never collected, so its badge is left out. */
  superiorOnly?: boolean
}

/** "Self: Submitted" / "Superior: Not started" — why a staff member is not complete yet. */
export function RaterStatusBadges({ selfStatus, superiorStatus, superiorOnly }: RaterStatusBadgesProps) {
  const t = useTranslations("AdminAssessmentDetailPage")
  const items = [
    ...(superiorOnly ? [] : [{ key: "self", label: t("raterSelf"), status: selfStatus }]),
    { key: "superior", label: t("raterSuperior"), status: superiorStatus },
  ]
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {items.map(({ key, label, status }) => {
        const { badge, icon: Icon } = STATUS_STYLE[status]
        return (
          <Badge key={key} variant="outline" className={`${badge} border-0 gap-1 whitespace-nowrap font-normal`}>
            <Icon className="size-3.5" />
            <span className="font-medium">{label}:</span> {t(`raterStatus_${status}`)}
          </Badge>
        )
      })}
    </div>
  )
}
