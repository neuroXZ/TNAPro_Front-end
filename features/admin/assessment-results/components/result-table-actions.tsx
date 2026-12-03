import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { IconPlus, IconTrash, IconEdit } from "@tabler/icons-react"
import { useTranslations } from "next-intl"

interface ResultTableActionsProps {
  selectedCount: number
  onAdd: () => void
  onBulkDelete: () => void
  onBulkStatusChange: (status: string) => void
}

export function ResultTableActions({
  selectedCount,
  onAdd,
  onBulkDelete,
  onBulkStatusChange,
}: ResultTableActionsProps) {
  const t = useTranslations("AdminAssessmentResultsPage")
  return (
    <div className="flex flex-wrap items-center gap-2">
      {selectedCount > 0 && (
        <>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <IconEdit className="mr-2 size-4" />
                {t("changeStatusButton", { count: selectedCount })}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onBulkStatusChange("DRAFT")}>
                {t("setDraft")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onBulkStatusChange("SUBMITTED")}>
                {t("setSubmitted")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="destructive" size="sm" onClick={onBulkDelete}>
            <IconTrash className="mr-2 size-4" />
            {t("deleteCountButton", { count: selectedCount })}
          </Button>
        </>
      )}
      <Button onClick={onAdd}>
        <IconPlus className="mr-2 size-4" />
        {t("addButton")}
      </Button>
    </div>
  )
}
