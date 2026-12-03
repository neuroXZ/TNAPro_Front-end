"use client"

import { ColumnDef } from "@tanstack/react-table"
import { Button } from "@/components/ui/button"
import { IconArrowUp, IconArrowDown, IconArrowsSort, IconEye, IconEdit, IconTrash } from "@tabler/icons-react"
import { useTranslations } from "next-intl"

export interface AssessmentResult {
  id: string
  assessmentId: string
  positionId: string
  competencyId: string
  assessorId: string
  score: number
  status: string
  remark?: string
  createdAt: string
  updatedAt: string
  assessment?: {
    id: string
    name: string
  }
  position?: {
    id: string
    name: string
  }
  competency?: {
    id: string
    name: string
  }
  assessor?: {
    id: string
    staff?: {
      name: string
    }
    assessor?: {
      name: string
    }
    type: string
  }
}

interface ColumnsContext {
  onEdit: (result: AssessmentResult) => void
  onView: (result: AssessmentResult) => void
  onDelete: (result: AssessmentResult) => void
  assessors: any[]
}


type Translator = ReturnType<typeof useTranslations>

/** Localised label for an assessor type (SELF / SUPERIOR / PEER, any case). */
export function assessorTypeLabel(type: string | undefined | null, t: Translator): string {
  switch ((type || "").toUpperCase()) {
    case "SELF": return t("typeSelf")
    case "SUPERIOR": return t("typeSuperior")
    case "PEER": return t("typePeer")
    default: return type || "-"
  }
}

/** Localised label for a result status (DRAFT / SUBMITTED). */
export function resultStatusLabel(status: string | undefined | null, t: Translator): string {
  return (status || "DRAFT").toUpperCase() === "SUBMITTED" ? t("statusSubmitted") : t("statusDraft")
}

export const getColumns = (
  context: ColumnsContext,
  t: Translator,
  tc: Translator
): ColumnDef<AssessmentResult>[] => [
  {
    id: "select",
    header: ({ table }) => (
      <input
        type="checkbox"
        checked={table.getIsAllPageRowsSelected()}
        onChange={(e) => table.toggleAllPageRowsSelected(!!e.target.checked)}
        aria-label={t("selectAll")}
      />
    ),
    cell: ({ row }) => (
      <input
        type="checkbox"
        checked={row.getIsSelected()}
        onChange={(e) => row.toggleSelected(!!e.target.checked)}
        aria-label={t("selectRow")}
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: "assessment.name",
    header: ({ column }) => {
      const isSorted = column.getIsSorted()
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="-ml-4 h-8"
        >
          {t("colAssessment")}
          {isSorted === "asc" ? (
            <IconArrowUp className="ml-2 size-4" />
          ) : isSorted === "desc" ? (
            <IconArrowDown className="ml-2 size-4" />
          ) : (
            <IconArrowsSort className="ml-2 size-4" />
          )}
        </Button>
      )
    },
    cell: ({ row }) => row.original.assessment?.name || "-",
  },
  {
    accessorKey: "position.name",
    header: ({ column }) => {
      const isSorted = column.getIsSorted()
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="-ml-4 h-8"
        >
          {t("colPosition")}
          {isSorted === "asc" ? (
            <IconArrowUp className="ml-2 size-4" />
          ) : isSorted === "desc" ? (
            <IconArrowDown className="ml-2 size-4" />
          ) : (
            <IconArrowsSort className="ml-2 size-4" />
          )}
        </Button>
      )
    },
    cell: ({ row }) => row.original.position?.name || "-",
  },
  {
    accessorKey: "competency.name",
    header: ({ column }) => {
      const isSorted = column.getIsSorted()
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="-ml-4 h-8"
        >
          {t("colCompetency")}
          {isSorted === "asc" ? (
            <IconArrowUp className="ml-2 size-4" />
          ) : isSorted === "desc" ? (
            <IconArrowDown className="ml-2 size-4" />
          ) : (
            <IconArrowsSort className="ml-2 size-4" />
          )}
        </Button>
      )
    },
    cell: ({ row }) => row.original.competency?.name || "-",
  },
  {
    accessorKey: "assessor.type",
    header: t("assessorTypeLabel"),
    cell: ({ row }) => {
      const type = row.original.assessor?.type
      return (
        <span>
          {assessorTypeLabel(type, t)}
        </span>
      )
    },
  },
  {
    id: "assessorName",
    header: t("assessorNameLabel"),
    cell: ({ row }) => {
      const assessorId = row.original.assessorId
      const assessor = context.assessors.find((a: any) => a.id === assessorId)
      const assessorName = assessor?.assessor?.name || assessor?.staff?.name
      return (
        <span>
          {assessorName || "-"}
        </span>
      )
    },
  },
  {
    accessorKey: "score",
    header: ({ column }) => {
      const isSorted = column.getIsSorted()
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="-ml-4 h-8"
        >
          {t("colScore")}
          {isSorted === "asc" ? (
            <IconArrowUp className="ml-2 size-4" />
          ) : isSorted === "desc" ? (
            <IconArrowDown className="ml-2 size-4" />
          ) : (
            <IconArrowsSort className="ml-2 size-4" />
          )}
        </Button>
      )
    },
    cell: ({ row }) => {
      const score = row.original.score
      const status = row.original.status
      return (
        <span className="font-medium">
          {status === 'SUBMITTED' ? (score?.toFixed(2) || "0.00") : t("notApplicable")}
        </span>
      )
    },
  },
  {
    accessorKey: "status",
    header: ({ column }) => {
      const isSorted = column.getIsSorted()
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="-ml-4 h-8"
        >
          {t("statusLabel")}
          {isSorted === "asc" ? (
            <IconArrowUp className="ml-2 size-4" />
          ) : isSorted === "desc" ? (
            <IconArrowDown className="ml-2 size-4" />
          ) : (
            <IconArrowsSort className="ml-2 size-4" />
          )}
        </Button>
      )
    },
    cell: ({ row }) => {
      const status = row.original.status
      return (
        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
          status === 'SUBMITTED' 
            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
            : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300'
        }`}>
          {resultStatusLabel(status, t)}
        </span>
      )
    },
  },
  {
    id: "actions",
    header: tc("actions"),
    cell: ({ row }) => {
      const result = row.original
      return (
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              context.onView(result)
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
              context.onEdit(result)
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
              context.onDelete(result)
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
