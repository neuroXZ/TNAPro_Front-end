"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { shortNameList } from "@/lib/delete-guard"
import type { Staff } from "./columns"

/** A staff member whose delete was refused (409 STAFF_HAS_RESULTS), with the counts the backend sent. */
export interface BlockedStaff {
  staff: Staff
  asRatee: number
  asRater: number
}

interface StaffDeactivateDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  targets: BlockedStaff[]
  onConfirm: () => Promise<void>
}

/**
 * Offered when delete is refused because the staff member has results:
 * deleting would drop those results from every report, so the record is
 * deactivated instead ("Nyahaktif", Staff.inactiveAt). Explains what that does.
 */
export function StaffDeactivateDialog({ open, onOpenChange, targets, onConfirm }: StaffDeactivateDialogProps) {
  const t = useTranslations("AdminStaffPage")
  const tc = useTranslations("Common")
  const [busy, setBusy] = useState(false)
  const single = targets.length === 1 ? targets[0] : null

  const confirm = async () => {
    setBusy(true)
    try {
      await onConfirm()
    } finally {
      setBusy(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("deactivateTitle")}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>
                {single
                  ? t("deactivateDescSingle", { name: single.staff.name, asRatee: single.asRatee, asRater: single.asRater })
                  : t("deactivateDescMultiple", { count: targets.length, names: shortNameList(targets.map((b) => b.staff.name)) })}
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li>{t("deactivatePointLogin")}</li>
                <li>{t("deactivatePointLists")}</li>
                <li>{t("deactivatePointPenilai")}</li>
                <li>{t("deactivatePointLicence")}</li>
                <li>{t("deactivatePointReports")}</li>
              </ul>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>{tc("cancel")}</AlertDialogCancel>
          <Button onClick={confirm} disabled={busy}>
            {busy ? tc("saving") : t("deactivateConfirm")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
