"use client"

import { ColumnDef } from "@tanstack/react-table"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { IconEdit, IconTrash, IconArrowUp, IconArrowDown, IconArrowsSort } from "@tabler/icons-react"
import { useTranslations } from "next-intl"

export interface Mail {
  id: string
  name: string
  subject?: string
  body?: string
  mailType?: 'ASSESSMENT_REMINDER' | 'PASSWORD_RESET' | 'WELCOME_STAFF' | 'GENERAL_ANNOUNCEMENT' | 'SELF_ASSESSMENT_SUBMITTED'
  sendTrigger?: 'MANUAL' | 'RELATIVE_TO_ASSESSMENT_END' | 'RELATIVE_TO_ASSESSMENT_START'
  daysOffset?: number
  templateVariables?: Record<string, any>
  isActive: boolean
  createdAt: string
  updatedAt: string
}

interface ColumnActions {
  onEdit: (mail: Mail) => void
  onDelete: (mail: Mail) => void
}


type Translator = ReturnType<typeof useTranslations>

/** Localised label for a mail type enum value (AdminMailsPage namespace). */
export function mailTypeLabel(mailType: string | undefined | null, t: Translator): string {
  if (!mailType) return "-"
  const key = `mailType_${mailType}`
  return t.has(key) ? t(key) : mailType.replace(/_/g, " ")
}

/** Localised label for a send-trigger enum value (AdminMailsPage namespace). */
export function sendTriggerLabel(trigger: string | undefined | null, t: Translator): string {
  if (!trigger) return "-"
  const key = `trigger_${trigger}`
  return t.has(key) ? t(key) : trigger.replace(/_/g, " ")
}

export const getColumns = (
  actions: ColumnActions,
  t: Translator,
  tc: Translator
): ColumnDef<Mail>[] => [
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
    accessorKey: "mailType",
    header: t("colType"),
    cell: ({ row }) => {
      const mailType = row.original.mailType
      if (!mailType) return <span className="text-muted-foreground">-</span>
      return (
        <Badge variant="outline" className="text-xs">
          {mailTypeLabel(mailType, t)}
        </Badge>
      )
    },
  },
  {
    accessorKey: "sendTrigger",
    header: t("colTrigger"),
    cell: ({ row }) => {
      const trigger = row.original.sendTrigger
      if (!trigger) return <span className="text-muted-foreground">-</span>
      return (
        <Badge className="text-xs bg-yellow-300 text-black ">
          {sendTriggerLabel(trigger, t)}
        </Badge>
      )
    },
  },
  {
    accessorKey: "subject",
    header: t("colSubject"),
    cell: ({ row }) => {
      const subject = row.original.subject
      if (!subject) return <span className="text-muted-foreground">-</span>
      const words = subject.split(" ")
      const truncated = words.slice(0, 5).join(" ")
      return (
        <span className="text-sm">
          {truncated}{words.length > 5 ? "..." : ""}
        </span>
      )
    },
  },
  // {
  //   accessorKey: "body",
  //   header: "Body",
  //   cell: ({ row }) => {
  //     const body = row.original.body
  //     if (!body) return <span className="text-muted-foreground">-</span>
      
  //     // Strip HTML tags for preview
  //     const textContent = body.replace(/<[^>]*>/g, '')
  //     const words = textContent.split(" ")
  //     const truncated = words.slice(0, 5).join(" ")
  //     return (
  //       <span className="text-sm text-muted-foreground">
  //         {truncated}{words.length > 5 ? "..." : ""}
  //       </span>
  //     )
  //   },
  // },
  {
    accessorKey: "isActive",
    header: t("colStatus"),
    cell: ({ row }) => {
      const isActive = row.original.isActive
      return (
        <Badge 
          variant="outline" 
          className={isActive ? "border-green-500 text-green-700 bg-green-50" : "border-red-500 text-red-700 bg-red-50"}
        >
          {isActive ? t("statusActive") : t("statusInactive")}
        </Badge>
      )
    },
  },
  {
    id: "actions",
    header: () => <div className="text-right">{tc("actions")}</div>,
    cell: ({ row }) => {
      const mail = row.original

      return (
        <div className="text-right">
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              actions.onEdit(mail)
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
              actions.onDelete(mail)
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
