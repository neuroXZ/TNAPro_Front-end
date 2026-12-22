"use client"

import { useEffect, useState } from "react"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { competencyAPI, type CompetencyUsage } from "@/lib/api"
import { Competency } from "./columns"
import { useTranslations } from "next-intl"

interface CompetencyDeleteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  // The competencies about to be deleted: one for a row action, the
  // selection for a bulk delete.
  competencies: Competency[]
  // withMappings = true: delete through ?withMappings=true (the admin has
  // seen the mappings that go with it). false = plain delete, used only when
  // the usage lookup failed.
  onConfirm: (ids: string[], withMappings: boolean) => Promise<void>
}

const isUsed = (u: CompetencyUsage) => u.positions.length > 0 || u.trainings.length > 0
const isBlocked = (u: CompetencyUsage) => u.assessmentResults > 0

/**
 * Delete confirmation that first shows what uses the competency, so the
 * admin doesn't have to open every position to find its mappings. Mapped
 * positions/trainings are removed together with the competency; recorded
 * assessment results still block (those competencies are skipped).
 */
export function CompetencyDeleteDialog({
  open,
  onOpenChange,
  competencies,
  onConfirm,
}: CompetencyDeleteDialogProps) {
  const t = useTranslations('AdminCompetenciesPage')
  const tc = useTranslations('Common')

  const [usage, setUsage] = useState<CompetencyUsage[] | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const ids = competencies.map((c) => c.id)
  const idsKey = ids.join(",")

  useEffect(() => {
    if (!open || ids.length === 0) return
    let cancelled = false
    setUsage(null)
    setLoadFailed(false)
    competencyAPI
      .getUsage(ids)
      .then((rows) => { if (!cancelled) setUsage(rows) })
      .catch((error) => {
        console.error(error)
        if (!cancelled) setLoadFailed(true)
      })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, idsKey])

  const single = competencies.length === 1 ? competencies[0] : null
  const isLoading = open && !usage && !loadFailed

  const deletable = (usage ?? []).filter((u) => !isBlocked(u))
  const blocked = (usage ?? []).filter(isBlocked)
  const used = (usage ?? []).filter(isUsed)
  const mappingTotal = deletable.reduce((sum, u) => sum + u.positions.length + u.trainings.length, 0)

  const handleConfirm = async () => {
    setIsDeleting(true)
    try {
      if (loadFailed) await onConfirm(ids, false)
      else await onConfirm(deletable.map((u) => u.competencyId), true)
    } finally {
      setIsDeleting(false)
    }
  }

  const canConfirm = !isLoading && !isDeleting && (loadFailed || deletable.length > 0)

  const confirmLabel = loadFailed
    ? tc('delete')
    : single
      ? (mappingTotal > 0 ? t('deleteWithMappings', { count: mappingTotal }) : tc('delete'))
      : t('deleteCountButton', { count: deletable.length })

  const description = () => {
    if (single) {
      if (usage && usage[0] && isBlocked(usage[0])) return t('deleteBlockedSingle', { name: single.name })
      if (usage && usage[0] && isUsed(usage[0])) {
        return t('deleteUsedSingle', {
          name: single.name,
          positions: usage[0].positions.length,
          trainings: usage[0].trainings.length,
        })
      }
      return tc('deleteSingleWarning', { name: single.name })
    }
    return tc('deleteBulkWarning', { count: competencies.length, entity: t('entityNamePlural') })
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => { if (!isDeleting) onOpenChange(next) }}>
      <AlertDialogContent className="sm:max-w-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle>{tc('confirmTitle')}</AlertDialogTitle>
          <AlertDialogDescription>{description()}</AlertDialogDescription>
        </AlertDialogHeader>

        {isLoading && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner className="size-4" />
            {t('usageLoading')}
          </div>
        )}

        {loadFailed && (
          <Alert variant="destructive">
            <AlertDescription>{t('usageLoadError')}</AlertDescription>
          </Alert>
        )}

        {usage && (
          <div className="space-y-3">
            {blocked.length > 0 && (
              <Alert variant="destructive">
                <AlertDescription>
                  <ul className="list-disc space-y-1 pl-4">
                    {blocked.map((u) => (
                      <li key={u.competencyId}>
                        {t('deleteBlockedLine', {
                          name: u.name ?? '-',
                          count: u.assessmentResults,
                          cycles: u.assessments.join(', '),
                        })}
                      </li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            {used.length > 0 && (
              <div className="max-h-72 overflow-y-auto rounded-md border">
                {used.map((u) => (
                  <div key={u.competencyId} className="border-b last:border-b-0">
                    {!single && (
                      <div className="bg-muted/50 px-3 py-1.5 text-sm font-medium">
                        {u.name ?? '-'}
                        {isBlocked(u) && (
                          <span className="ml-2 text-xs font-normal text-destructive">{t('usageSkipped')}</span>
                        )}
                      </div>
                    )}
                    {u.positions.length > 0 && (
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-left text-xs text-muted-foreground">
                            <th className="px-3 py-1.5 font-medium">{t('usagePosition')}</th>
                            <th className="px-3 py-1.5 font-medium">{t('usageUnit')}</th>
                            <th className="px-3 py-1.5 text-right font-medium">{t('usageLevel')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {u.positions.map((p) => (
                            <tr key={p.id} className="border-t">
                              <td className="px-3 py-1.5">{p.positionName ?? '-'}</td>
                              <td className="px-3 py-1.5 text-muted-foreground">{p.unitName ?? t('usageAllUnits')}</td>
                              <td className="px-3 py-1.5 text-right tabular-nums">{p.level ?? '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                    {u.trainings.length > 0 && (
                      <div className="border-t px-3 py-1.5 text-sm">
                        <span className="text-xs text-muted-foreground">{t('usageTrainings')}: </span>
                        {u.trainings.map((tr) => tr.trainingName ?? '-').join(', ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {!single && (
              <p className="text-sm text-muted-foreground">
                {t('deleteBulkSummary', { deletable: deletable.length, mappings: mappingTotal, blocked: blocked.length })}
              </p>
            )}
          </div>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>{tc('cancel')}</AlertDialogCancel>
          <Button variant="destructive" onClick={handleConfirm} disabled={!canConfirm}>
            {isDeleting && <Spinner className="size-4" />}
            {confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
