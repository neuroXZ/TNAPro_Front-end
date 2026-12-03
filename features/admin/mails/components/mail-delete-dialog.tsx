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
import { Mail } from "./columns"
import { useTranslations } from "next-intl"

interface MailDeleteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  deletingMail: Mail | null
  selectedCount?: number
  onConfirm: () => Promise<void>
}

export function MailDeleteDialog({
  open,
  onOpenChange,
  deletingMail,
  selectedCount = 0,
  onConfirm,
}: MailDeleteDialogProps) {
  const t = useTranslations("AdminMailsPage")
  const tc = useTranslations("Common")
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{tc("confirmTitle")}</AlertDialogTitle>
          <AlertDialogDescription>
            {deletingMail
              ? t("deleteSingleWarning", { name: deletingMail.name })
              : t("deleteBulkWarning", { count: selectedCount })}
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
