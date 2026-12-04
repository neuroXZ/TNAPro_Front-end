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
import { useTranslations } from "next-intl"

interface SubmitConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Number of competencies being submitted. */
  count: number
  /** Staff being rated (superior assessment); omit for a self assessment. */
  subordinateName?: string
  onConfirm: () => void
}

// Last check before an assessment is submitted: a submitted result can no longer be edited.
export function SubmitConfirmDialog({ open, onOpenChange, count, subordinateName, onConfirm }: SubmitConfirmDialogProps) {
  const t = useTranslations("StaffAssessmentFormPage")
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("confirmSubmitTitle")}</AlertDialogTitle>
          <AlertDialogDescription>
            {subordinateName
              ? t("confirmSubmitSuperiorDesc", { count, name: subordinateName })
              : t("confirmSubmitSelfDesc", { count })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("confirmSubmitCancel")}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>{t("confirmSubmitAction")}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
