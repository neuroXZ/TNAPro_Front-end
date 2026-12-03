"use client"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { AssessmentResult } from "./columns"
import { useTranslations } from "next-intl"

interface ResultDeleteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  deletingResult: AssessmentResult | null
  selectedCount: number
  onConfirm: () => void
}

export function ResultDeleteDialog({
  open,
  onOpenChange,
  deletingResult,
  selectedCount,
  onConfirm,
}: ResultDeleteDialogProps) {
  const t = useTranslations("AdminAssessmentResultsPage")
  const tc = useTranslations("Common")
  const getResultName = () => {
    if (deletingResult) {
      const unknown = tc("unknown")
      return `${deletingResult.assessment?.name || unknown} - ${deletingResult.position?.name || unknown} - ${deletingResult.competency?.name || unknown}`
    }
    return t("deleteCount", { count: selectedCount })
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{tc("confirmTitle")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t.rich("deleteWarning", {
              name: () => <span className="font-semibold">{getResultName()}</span>,
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{tc("cancel")}</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {tc("delete")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
