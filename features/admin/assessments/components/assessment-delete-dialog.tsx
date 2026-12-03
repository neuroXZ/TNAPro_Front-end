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

interface AssessmentDeleteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  assessmentName?: string
  onConfirm: () => Promise<void>
}

export function AssessmentDeleteDialog({
  open,
  onOpenChange,
  assessmentName,
  onConfirm,
}: AssessmentDeleteDialogProps) {
  const t = useTranslations("AdminAssessmentsPage")
  const tc = useTranslations("Common")
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{tc("confirmTitle")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("deleteWarning", { name: assessmentName ?? "" })}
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
