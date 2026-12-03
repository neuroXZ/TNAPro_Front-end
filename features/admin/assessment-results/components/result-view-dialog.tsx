"use client"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { useTranslations } from "next-intl"
import { assessorTypeLabel, resultStatusLabel } from "./columns"
import { AppDate } from "@/components/app-date"

interface Level {
  id: string
  name: string
  value: number
}

interface ResultViewDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  result: {
    assessment?: { name: string }
    position?: { name: string }
    competency?: { name: string }
    assessor?: {
      staff?: { name: string }
      assessor?: { name: string }
      type: string
    }
    score: number
    status: string
    remark?: string
    createdAt: string
    updatedAt: string
  } | null
  levels: Level[]
}

export function ResultViewDialog({
  open,
  onOpenChange,
  result,
  levels,
}: ResultViewDialogProps) {
  const t = useTranslations("AdminAssessmentResultsPage")
  const tc = useTranslations("Common")
  if (!result) return null

  // Highest admin-defined Level value — the score's scale is whatever levels
  // are currently configured, not a fixed number (see Level module).
  const maxLevel = levels.length > 0 ? Math.max(...levels.map((l) => l.value ?? 0)) : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-[500px] md:max-w-[600px] lg:max-w-[700px]">
        <DialogHeader>
          <DialogTitle>{t("viewTitle")}</DialogTitle>
          <DialogDescription>
            {t("viewDescription")}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <div className="text-sm font-medium text-muted-foreground">{t("colAssessment")}</div>
            <div className="text-sm">{result.assessment?.name || "-"}</div>
          </div>
          <div className="grid gap-2">
            <div className="text-sm font-medium text-muted-foreground">{t("colPosition")}</div>
            <div className="text-sm">{result.position?.name || "-"}</div>
          </div>
          <div className="grid gap-2">
            <div className="text-sm font-medium text-muted-foreground">{t("colCompetency")}</div>
            <div className="text-sm">{result.competency?.name || "-"}</div>
          </div>
          <div className="grid gap-2">
            <div className="text-sm font-medium text-muted-foreground">{t("fieldAssessor")}</div>
            <div className="text-sm">
              {result.assessor?.assessor?.name || result.assessor?.staff?.name || "-"}
              {result.assessor?.type && (
                <span className="ml-2 text-muted-foreground">
                  ({assessorTypeLabel(result.assessor.type, t)})
                </span>
              )}
            </div>
          </div>
          <div className="grid gap-2">
            <div className="text-sm font-medium text-muted-foreground">{t("colScore")}</div>
            <div className="text-2xl font-bold">
              {result.status === 'SUBMITTED' ? (result.score?.toFixed(2) || "0.00") : t("notApplicable")}
              {maxLevel !== null && ` / ${maxLevel.toFixed(2)}`}
            </div>
          </div>
          <div className="grid gap-2">
            <div className="text-sm font-medium text-muted-foreground">{t("statusLabel")}</div>
            <div>
              <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ${
                result.status === 'SUBMITTED' 
                  ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                  : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300'
              }`}>
                {resultStatusLabel(result.status, t)}
              </span>
            </div>
          </div>
          {result.remark && (
            <div className="grid gap-2">
              <div className="text-sm font-medium text-muted-foreground">{t("fieldRemark")}</div>
              <div className="text-sm whitespace-pre-wrap rounded-md border bg-muted/50 p-3">
                {result.remark}
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <div className="text-sm font-medium text-muted-foreground">{t("fieldCreatedAt")}</div>
              <div className="text-sm">
                <AppDate value={result.createdAt} />
              </div>
            </div>
            <div className="grid gap-2">
              <div className="text-sm font-medium text-muted-foreground">{t("fieldUpdatedAt")}</div>
              <div className="text-sm">
                <AppDate value={result.updatedAt} />
              </div>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>{tc("close")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
