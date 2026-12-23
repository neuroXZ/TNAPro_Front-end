"use client"

import { ColumnDef } from "@tanstack/react-table"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { IconEye, IconEdit, IconTrash, IconArrowUp, IconArrowDown, IconArrowsSort } from "@tabler/icons-react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { AppDate } from "@/components/app-date"
import { isAssessmentEnded } from "@/lib/assessment-period"

export interface Assessment {
  id: string
  name: string
  description?: string
  startDate?: string
  endDate?: string
  weightageSelf?: number
  weightageSuperior?: number
  _count?: {
    assessmentResults: number
  }
  completedStaff?: number
  totalStaff?: number
}

interface ColumnsContext {
  onEdit: (assessment: Assessment) => void
  onDelete: (assessment: Assessment) => void
}

type Translator = ReturnType<typeof useTranslations>

export const getColumns = (
  context: ColumnsContext,
  t: Translator,
  tc: Translator
): ColumnDef<Assessment>[] => [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && "indeterminate")
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label={t("selectAll")}
        onClick={(e) => e.stopPropagation()}
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label={t("selectRow")}
        onClick={(e) => e.stopPropagation()}
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: "name",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="-ml-4"
        >
          {t("colName")}
          {column.getIsSorted() === "asc" ? (
            <IconArrowUp className="ml-2 size-4" />
          ) : column.getIsSorted() === "desc" ? (
            <IconArrowDown className="ml-2 size-4" />
          ) : (
            <IconArrowsSort className="ml-2 size-4" />
          )}
        </Button>
      )
    },
  },
  {
    accessorKey: "startDate",
    header: t("colStartDate"),
    cell: ({ row }) => {
      const startDate = row.original.startDate
      return startDate ? (
        <span><AppDate value={startDate} /></span>
      ) : (
        <span className="text-muted-foreground">-</span>
      )
    },
  },
  {
    accessorKey: "endDate",
    header: t("colEndDate"),
    cell: ({ row }) => {
      const endDate = row.original.endDate
      return endDate ? (
        <span><AppDate value={endDate} /></span>
      ) : (
        <span className="text-muted-foreground">-</span>
      )
    },
  },
  
  {
    accessorKey: "_count.assessmentResults",
    header: () => <span title={t("colTotalResultsHint")}>{t("colTotalResults")}</span>,
    cell: ({ row }) => {
      const completedStaff = row.original.completedStaff || 0
      const totalStaff = row.original.totalStaff || 0
      return (
        <span className="font-medium">
          {completedStaff}/{totalStaff}
        </span>
      )
    },
  },
  {
    id: "status",
    header: t("colStatus"),
    cell: ({ row }) => {
      const startDate = row.original.startDate
      const endDate = row.original.endDate
      const now = new Date()

      if (!startDate || !endDate) {
        return <Badge variant="secondary">{t("statusNoDate")}</Badge>
      }

      const start = new Date(startDate)

      if (now < start) {
        return <Badge className="bg-yellow-600 hover:bg-yellow-700 text-white">{t("statusComingSoon")}</Badge>
      } else if (!isAssessmentEnded(endDate, now)) {
        return <Badge className="bg-green-600 hover:bg-green-700 text-white">{t("statusActive")}</Badge>
      } else {
        return <Badge className="bg-red-600 hover:bg-red-700 text-white">{t("statusEnded")}</Badge>
      }
    },
  },
  {
    id: "actions",
    header: () => <div className="text-right">{tc("actions")}</div>,
    cell: ({ row }) => {
      const assessment = row.original
      const router = useRouter()

      return (
        <div className="text-right flex items-center justify-end gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              context.onEdit(assessment)
            }}
            title={t("actionEdit")}
            aria-label={t("actionEdit")}
          >
            <IconEdit className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              router.push(`/admin/assessments/${assessment.id}`)
            }}
            title={t("actionView")}
            aria-label={t("actionView")}
          >
            <IconEye className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              context.onDelete(assessment)
            }}
            title={t("actionDelete")}
            aria-label={t("actionDelete")}
          >
            <IconTrash className="size-4" />
          </Button>
        </div>
      )
    },
  },
]
