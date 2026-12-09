"use client"

import { ColumnDef } from "@tanstack/react-table"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { IconEdit, IconTrash, IconArrowUp, IconArrowDown, IconArrowsSort } from "@tabler/icons-react"
import { useTranslations } from "next-intl"
import { CompetencyInfo } from "@/features/competency-dictionary/competency-info"

export interface Competency {
  id: string
  name: string
  code?: string
  description?: string
  clusterId?: string
  cluster?: {
    id: string
    name: string
  }
  _count?: { levelIndicators: number }
}

interface ColumnActions {
  onEdit: (competency: Competency) => void
  onDelete: (competency: Competency) => void
}

export const getColumns = (
  actions: ColumnActions,
  t: ReturnType<typeof useTranslations>,
  tc: ReturnType<typeof useTranslations>,
  td: ReturnType<typeof useTranslations>
): ColumnDef<Competency>[] => {
  return [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && "indeterminate")
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label={t('selectAll')}
        onClick={(e) => e.stopPropagation()}
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label={t('selectRow')}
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
          {t('nameLabel')}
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
    cell: ({ row }) => {
      const indicatorCount = row.original._count?.levelIndicators ?? 0
      return (
        <div>
          <div>{row.original.name}</div>
          {(row.original.code || indicatorCount > 0) && (
            <div className="text-xs text-muted-foreground">
              {row.original.code && <span className="font-mono">{row.original.code}</span>}
              {row.original.code && indicatorCount > 0 && " · "}
              {indicatorCount > 0 && td('indicatorCount', { count: indicatorCount })}
            </div>
          )}
        </div>
      )
    },
  },
  {
    accessorKey: "cluster.name",
    header: t('clusterLabel'),
    cell: ({ row }) => {
      const clusterName = row.original.cluster?.name
      return clusterName ? (
        <span>{clusterName}</span>
      ) : (
        <span className="text-muted-foreground">-</span>
      )
    },
  },
  {
    accessorKey: "description",
    header: tc('description'),
    cell: ({ row }) => {
      const description = row.original.description
      if (!description) return <span className="text-muted-foreground">-</span>
      const words = description.trim().split(/\s+/)
      const truncated = words.slice(0, 5).join(" ")
      return (
        <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
          {truncated}{words.length > 5 ? "..." : ""}
          {words.length > 5 && (
            <CompetencyInfo name={row.original.name} description={description} />
          )}
        </span>
      )
    },
  },
  {
    id: "actions",
    header: () => <div className="text-right">{tc('actions')}</div>,
    cell: ({ row }) => {
      const competency = row.original

      return (
        <div className="text-right">
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              actions.onEdit(competency)
            }}
          >
            <IconEdit className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              actions.onDelete(competency)
            }}
          >
            <IconTrash className="size-4" />
          </Button>
        </div>
      )
    },
  },
]
}
