import { Table as TanStackTable, flexRender } from "@tanstack/react-table"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Assessment } from "./columns"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"

interface AssessmentDataTableProps {
  table: TanStackTable<Assessment>
  columnsLength: number
}

export function AssessmentDataTable({ table, columnsLength }: AssessmentDataTableProps) {
  const t = useTranslations("AdminAssessmentsPage")
  const router = useRouter()

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id}>
                  {header.isPlaceholder
                    ? null
                    : flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows?.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                data-state={row.getIsSelected() && "selected"}
                className="cursor-pointer"
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell 
                    key={cell.id}
                    onClick={(e) => {
                      // Don't navigate if clicking on action buttons or checkbox
                      if (cell.column.id === 'actions' || cell.column.id === 'select') {
                        e.stopPropagation()
                        return
                      }
                      router.push(`/admin/assessments/${row.original.id}`)
                    }}
                  >
                    {flexRender(
                      cell.column.columnDef.cell,
                      cell.getContext()
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell
                colSpan={columnsLength}
                className="h-24 text-center"
              >
                {t("empty")}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )
}
