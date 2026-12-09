import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Staff } from "./columns"
import { useTranslations } from "next-intl"
import { usePositionGred } from "@/lib/position-gred"

interface StaffViewDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  staff: Staff | null
}

export function StaffViewDialog({
  open,
  onOpenChange,
  staff,
}: StaffViewDialogProps) {
  const t = useTranslations('AdminStaffPage')
  const tc = useTranslations('Common')
  const positionGred = usePositionGred()

  if (!staff) return null

  const getAvatarImage = () => {
    if (staff.image) return staff.image
    if (staff.gender?.toLowerCase() === 'female') return '/female-avatar.svg'
    return '/male-avatar.svg'
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{t('detailsTitle')}</DialogTitle>
          <DialogDescription>
            {tc('viewDetailedInfo', { name: staff.name })}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="flex justify-center">
            <img
              src={getAvatarImage()}
              alt={staff.name}
              className="size-24 rounded-full object-cover border-2 border-border"
            />
          </div>
          <div className="grid gap-2">
            <Label className="text-muted-foreground">{t('fieldStaffId')}</Label>
            <p className="text-sm font-medium">{staff.staffOrgId}</p>
          </div>
          <div className="grid gap-2">
            <Label className="text-muted-foreground">{t('fieldFullName')}</Label>
            <p className="text-sm font-medium">{staff.name}</p>
          </div>
          <div className="grid gap-2">
            <Label className="text-muted-foreground">{t('fieldEmail')}</Label>
            <p className="text-sm font-medium">{staff.email || "-"}</p>
          </div>
          <div className="grid gap-2">
            <Label className="text-muted-foreground">{t('fieldGender')}</Label>
            <p className="text-sm font-medium capitalize">{staff.gender || "-"}</p>
          </div>
          <div className="grid gap-2">
            <Label className="text-muted-foreground">{t('fieldPosition')}</Label>
            <p className="text-sm font-medium">
              {positionGred(staff.position?.name, staff.gred, "-")}
            </p>
          </div>
          <div className="grid gap-2">
            <Label className="text-muted-foreground">{t('fieldUnit')}</Label>
            <p className="text-sm font-medium">{staff.unit?.name || "-"}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
