"use client"

import { useState, useEffect, useMemo } from "react"
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  ColumnFiltersState,
  SortingState,
  VisibilityState,
} from "@tanstack/react-table"
import { assessmentAPI, assessmentResultAPI, staffAPI, assessorAPI } from "@/lib/api"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { IconSearch } from "@tabler/icons-react"
import { toast } from "sonner"
import { Assessment, getColumns } from "@/features/admin/assessments/components/columns"
import { DataTablePagination } from "@/components/data-table-pagination"
import { AssessmentTableSkeleton } from "@/features/admin/assessments/components/assessment-table-skeleton"
import { AssessmentDataTable } from "@/features/admin/assessments/components/assessment-data-table"
import { AssessmentTableActions } from "@/features/admin/assessments/components/assessment-table-actions"
import { AssessmentFormDialog } from "@/features/admin/assessments/components/assessment-form-dialog"
import { AssessmentDeleteDialog } from "@/features/admin/assessments/components/assessment-delete-dialog"
import { useLocale, useTranslations } from "next-intl"

export default function AssessmentsPage() {
  const t = useTranslations('AdminAssessmentsPage')
  const tc = useTranslations('Common')
  const locale = useLocale()
  const [assessments, setAssessments] = useState<Assessment[]>([])
  const [assessmentResults, setAssessmentResults] = useState<any[]>([])
  const [staff, setStaff] = useState<any[]>([])
  const [assessors, setAssessors] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  
  // Dialog states
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedAssessment, setSelectedAssessment] = useState<Assessment | null>(null)
  
  // TanStack Table states
  const [sorting, setSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  const [rowSelection, setRowSelection] = useState({})
  const [globalFilter, setGlobalFilter] = useState("")

  useEffect(() => {
    fetchAssessments()
  }, [])

  const fetchAssessments = async () => {
    try {
      setIsLoading(true)
      const [assessmentsData, resultsData, staffData, assessorsData] = await Promise.all([
        assessmentAPI.getAll(),
        assessmentResultAPI.getAll(),
        staffAPI.getAll(),
        assessorAPI.getAll(),
      ])
      
      // Add completion count to assessments
      const assessmentsWithCount = assessmentsData.map((assessment: any) => {
        // Get all results for this assessment
        const assessmentResultsForThis = resultsData.filter(
          (result: any) => result.assessmentId === assessment.id
        )
        
        // Build matrix to find unique staff who completed
        const staffMatrix: { [staffId: string]: boolean } = {}
        
        assessmentResultsForThis.forEach((result: any) => {
          const assessor = assessorsData.find((a: any) => a.id === result.assessorId)
          if (assessor && assessor.staffId) {
            staffMatrix[assessor.staffId] = true
          }
        })
        
        const completedCount = Object.keys(staffMatrix).length
        const totalStaff = staffData.length
        
        return {
          ...assessment,
          _count: {
            assessmentResults: resultsData.filter(
              (result: any) => result.assessmentId === assessment.id
            ).length,
          },
          completedStaff: completedCount,
          totalStaff: totalStaff,
        }
      })
      
      setAssessments(assessmentsWithCount)
      setAssessmentResults(resultsData)
      setStaff(staffData)
      setAssessors(assessorsData)
      setRowSelection({})
    } catch (error: unknown) {
      toast.error(t('fetchError'))
      console.error(error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleEdit = (assessment: Assessment) => {
    setSelectedAssessment(assessment)
    setIsFormDialogOpen(true)
  }

  const handleDelete = (assessment: Assessment) => {
    setSelectedAssessment(assessment)
    setIsDeleteDialogOpen(true)
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const columns = useMemo(() => getColumns({ onEdit: handleEdit, onDelete: handleDelete }, t, tc), [locale])

  const table = useReactTable({
    data: assessments,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: "includesString",
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
      globalFilter,
    },
  })

  const handleAdd = () => {
    setSelectedAssessment(null)
    setIsFormDialogOpen(true)
  }

  const handleFormSubmit = async (data: any) => {
    try {
      if (selectedAssessment) {
        await assessmentAPI.update(selectedAssessment.id, data)
        toast.success(t('updateSuccess'))
      } else {
        await assessmentAPI.create(data)
        toast.success(t('createSuccess'))
      }
      await fetchAssessments()
    } catch (error) {
      toast.error(t('saveError'))
      console.error(error)
    }
  }

  const handleBulkDelete = () => {
    const selectedRows = table.getFilteredSelectedRowModel().rows
    if (selectedRows.length > 0) {
      setIsDeleteDialogOpen(true)
    }
  }

  const handleDeleteConfirm = async () => {
    try {
      if (selectedAssessment) {
        // Single delete
        await assessmentAPI.delete(selectedAssessment.id)
        toast.success(t('deleteSuccess'))
      } else {
        // Bulk delete
        const selectedRows = table.getFilteredSelectedRowModel().rows
        await Promise.all(
          selectedRows.map((row) => assessmentAPI.delete(row.original.id))
        )
        toast.success(t('deletedMultiple', { count: selectedRows.length }))
      }
      await fetchAssessments()
      setSelectedAssessment(null)
    } catch (error) {
      toast.error(t('deleteError'))
      console.error(error)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-primary">{t('title')}</h1>
          <p className="text-muted-foreground">
            {t('description')}
          </p>
        </div>
        <AssessmentTableActions
          selectedCount={table.getFilteredSelectedRowModel().rows.length}
          onAdd={handleAdd}
          onBulkDelete={handleBulkDelete}
        />
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>{t('cardTitle')}</CardTitle>
              <CardDescription>
                {t('cardDescription')}
              </CardDescription>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <div className="relative">
                <IconSearch className="absolute left-2 top-2.5 size-4 text-muted-foreground" />
                <Input
                  placeholder={t('searchPlaceholder')}
                  value={globalFilter ?? ""}
                  onChange={(e) => setGlobalFilter(e.target.value)}
                  className="pl-8 w-full sm:w-[250px]"
                />
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <AssessmentTableSkeleton />
          ) : (
            <>
              <AssessmentDataTable 
                table={table} 
                columnsLength={columns.length}
              />
              {assessments.length > 0 && <DataTablePagination table={table} />}
            </>
          )}
        </CardContent>
      </Card>

      <AssessmentFormDialog
        open={isFormDialogOpen}
        onOpenChange={setIsFormDialogOpen}
        assessment={selectedAssessment}
        onSubmit={handleFormSubmit}
      />

      <AssessmentDeleteDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        assessmentName={
          selectedAssessment
            ? selectedAssessment.name
            : table.getFilteredSelectedRowModel().rows.length === 1
            ? table.getFilteredSelectedRowModel().rows[0].original.name
            : `${table.getFilteredSelectedRowModel().rows.length} assessments`
        }
        onConfirm={handleDeleteConfirm}
      />
    </div>
  )
}
