"use client"

import { useState, useEffect, useRef, useMemo } from "react"
import { useRouter } from "next/navigation"
import axios from "axios"
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  ColumnFiltersState,
  SortingState,
  VisibilityState,
  flexRender,
} from "@tanstack/react-table"
import { staffAPI, importAPI, positionAPI, unitAPI } from "@/lib/api"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { IconSearch, IconFilter } from "@tabler/icons-react"
import { toast } from "sonner"
import { deleteEach, shortNameList, apiErrorBody } from "@/lib/delete-guard"
import { useSaveSuperiors, assessorErrorMessage } from "@/features/admin/assessors/use-save-superiors"
import { Staff, getColumns, GRED_COLUMN_ID } from "@/features/admin/staff/components/columns"
import { useFeatureFlags } from "@/hooks/use-feature-flags"
import { DataTablePagination } from "@/components/data-table-pagination"
import { StaffFormDialog, type StaffFormData } from "@/features/admin/staff/components/staff-form-dialog"
import { StaffDeleteDialog } from "@/features/admin/staff/components/staff-delete-dialog"
import { StaffDeactivateDialog, type BlockedStaff } from "@/features/admin/staff/components/staff-deactivate-dialog"
import { StaffTableSkeleton } from "@/features/admin/staff/components/staff-table-skeleton"
import { StaffDataTable } from "@/features/admin/staff/components/staff-data-table"
import { StaffTableActions } from "@/features/admin/staff/components/staff-table-actions"
import { StaffViewDialog } from "@/features/admin/staff/components/staff-view-dialog"
import { StaffImportDialog } from "@/features/admin/staff/components/staff-import-dialog"
import { StaffNotifyDialog } from "@/features/admin/staff/components/staff-notify-dialog"
import { useTranslations, useLocale } from "next-intl"

function formatPositionLabel(position: { name: string; grade?: { name: string | null } | null }) {
  return position.grade?.name ? `${position.name} — ${position.grade.name}` : position.name
}

export default function StaffManagementPage() {
  const t = useTranslations('AdminStaffPage')
  const tc = useTranslations('Common')
  const tp = useTranslations('AssessorPicker')
  const saveSuperiors = useSaveSuperiors()
  const locale = useLocale()
  const router = useRouter()
  const [staff, setStaff] = useState<Staff[]>([])
  const [positions, setPositions] = useState<Array<{ id: string; name: string; grade?: { name: string | null } | null }>>([])
  const [units, setUnits] = useState<Array<{ id: string; name: string }>>([])
  const [selectedPositionId, setSelectedPositionId] = useState<string>("all")
  const [selectedUnitId, setSelectedUnitId] = useState<string>("all")
  // Deactivated staff (Nyahaktif) are listed too, but hidden unless asked for.
  const [statusFilter, setStatusFilter] = useState<"active" | "inactive" | "all">("active")
  const [deactivateTargets, setDeactivateTargets] = useState<BlockedStaff[]>([])
  const [positionPopoverOpen, setPositionPopoverOpen] = useState(false)
  const [unitPopoverOpen, setUnitPopoverOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false)
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false)
  const [isNotifyDialogOpen, setIsNotifyDialogOpen] = useState(false)
  const [editingStaff, setEditingStaff] = useState<Staff | null>(null)
  const [deletingStaff, setDeletingStaff] = useState<Staff | null>(null)
  const [viewingStaff, setViewingStaff] = useState<Staff | null>(null)
  
  // TanStack Table states
  const [sorting, setSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  const [rowSelection, setRowSelection] = useState({})
  const [globalFilter, setGlobalFilter] = useState("")
  const { flags: featureFlags } = useFeatureFlags()

  // Kept as a stable column (see GRED_COLUMN_ID in columns.tsx) and toggled
  // here so a client without FEATURE_STAFF_GRED never sees the column.
  useEffect(() => {
    setColumnVisibility((prev) => ({ ...prev, [GRED_COLUMN_ID]: featureFlags.staffGred }))
  }, [featureFlags.staffGred])

  // Filter staff based on selected position and unit
  const filteredStaff = useMemo(() => {
    let filtered = staff

    if (statusFilter === "active") filtered = filtered.filter(s => !s.inactiveAt)
    else if (statusFilter === "inactive") filtered = filtered.filter(s => !!s.inactiveAt)

    if (selectedPositionId && selectedPositionId !== "all") {
      filtered = filtered.filter(s => s.positionId === selectedPositionId)
    }

    if (selectedUnitId && selectedUnitId !== "all") {
      filtered = filtered.filter(s => s.unitId === selectedUnitId)
    }

    return filtered
  }, [staff, selectedPositionId, selectedUnitId, statusFilter])

  useEffect(() => {
    fetchStaff()
    fetchPositions()
    fetchUnits()
  }, [])

  // ==================== DATA FETCHING ====================
  const fetchStaff = async () => {
    try {
      setIsLoading(true)
      const data = await staffAPI.getAllWithInactive()
      setStaff(data)
      setRowSelection({})
    } catch (error: unknown) {
      toast.error(t('fetchError'))
      console.error(error)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchPositions = async () => {
    try {
      const data = await positionAPI.getAll()
      setPositions(data)
    } catch (error: unknown) {
      console.error("Failed to fetch positions:", error)
    }
  }

  const fetchUnits = async () => {
    try {
      const data = await unitAPI.getAll()
      setUnits(data)
    } catch (error: unknown) {
      console.error("Failed to fetch units:", error)
    }
  }

  // ==================== FORM HANDLERS ====================
  function handleOpenDialog(staff?: Staff) {
    setEditingStaff(staff || null)
    setIsDialogOpen(true)
  }

  const handleRowClick = (staff: Staff) => {
    router.push(`/admin/staff/${staff.id}`)
  }

  const handleFormSubmit = async (formData: StaffFormData) => {
    try {
      const submitData = {
        name: formData.name,
        email: formData.email,
        staffOrgId: formData.staffOrgId,
        gender: formData.gender || undefined,
        image: formData.image || undefined,
        password: formData.password,
        positionId: formData.positionId || undefined,
        unitId: formData.unitId || undefined,
        // null clears the reporting line on edit
        supervisorId: formData.supervisorId || (editingStaff ? null : undefined),
        gred: formData.gred || undefined,
      }

      // Remove password if empty (for edit)
      if (!submitData.password) {
        delete submitData.password
      }

      let staffId: string | undefined
      if (editingStaff) {
        await staffAPI.update(editingStaff.id, submitData)
        staffId = editingStaff.id
        toast.success(t('updateSuccess'))
      } else {
        const created = await staffAPI.create(submitData)
        staffId = created?.id
        toast.success(t('createSuccess'))
      }

      // Penilai are separate Assessor rows, saved after the staff record.
      // A failure here doesn't undo the staff save; the admin is told.
      if (staffId && formData.superiorsChanged) {
        try {
          await saveSuperiors(staffId, formData.superiorIds ?? [], { quiet: !editingStaff })
        } catch (err) {
          console.error(err)
          toast.error(assessorErrorMessage(err, tp))
        }
      }

      setEditingStaff(null)
      setIsDialogOpen(false)
      fetchStaff()
    } catch (error: unknown) {
      console.error('Staff form submission error:', error)

      const getErrorMessage = (err: unknown) => {
        if (axios.isAxiosError(err)) {
          const data = err.response?.data as { message?: string; error?: string } | undefined
          return data?.message || data?.error || err.message || ""
        }
        if (err instanceof Error) return err.message || ""
        return ""
      }

      const errorMessage = getErrorMessage(error) || t('saveError')
      toast.error(errorMessage)
    }
  }

  // ==================== DELETE HANDLERS ====================
  const handleOpenDeleteDialog = (staff: Staff) => {
    setDeletingStaff(staff)
    setIsDeleteDialogOpen(true)
  }

  const handleReactivate = async (target: Staff) => {
    try {
      await staffAPI.reactivate(target.id)
      toast.success(t('reactivateSuccess', { name: target.name }), { duration: 8000 })
      fetchStaff()
    } catch (error) {
      console.error(error)
      // Deactivating freed their licence seat; 409 LICENSE_FULL when none is free now.
      const body = apiErrorBody(error)
      if (body.error === 'LICENSE_FULL') toast.error(t('reactivateLicenseFull', { limit: body.details?.limit ?? 0 }), { duration: 12000 })
      else toast.error(t('reactivateError'))
    }
  }

  // Define columns after handler functions are declared
  const columns = useMemo(
    () =>
      getColumns(
        {
          onEdit: handleOpenDialog,
          onDelete: handleOpenDeleteDialog,
          onReactivate: handleReactivate,
        },
        t,
        tc
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale]
  )

  // ==================== TABLE INITIALIZATION ====================
  // Initialize table after columns are defined
  const table = useReactTable({
    data: filteredStaff,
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

  const handleBulkDelete = () => {
    const selectedRows = table.getFilteredSelectedRowModel().rows
    if (selectedRows.length === 0) {
      toast.error(t('deleteSelectError'))
      return
    }
    setDeletingStaff(null)
    setIsDeleteDialogOpen(true)
  }

  // The backend refuses (409 STAFF_HAS_RESULTS) to delete anyone with
  // assessment results, as the rated staff or as an assessor: deleting would
  // drop those results from every report.
  const handleDeleteConfirm = async () => {
    const targets = deletingStaff ? [deletingStaff] : table.getFilteredSelectedRowModel().rows.map((row) => row.original)
    const { deleted, failed } = await deleteEach(targets, (s) => staffAPI.delete(s.id))
    const blocked = failed.filter((f) => f.body.error === 'STAFF_HAS_RESULTS')
    const otherFailures = failed.filter((f) => f.body.error !== 'STAFF_HAS_RESULTS')

    if (deleted.length > 0) {
      toast.success(deleted.length === 1 && targets.length === 1 ? t('deleteSuccess') : t('deletedMultiple', { count: deleted.length }))
    }
    // Staff with results can't be deleted: offer to deactivate them instead
    // (already-inactive ones need nothing more).
    const toOffer = blocked.filter((f) => !f.item.inactiveAt)
    if (toOffer.length > 0) {
      setDeactivateTargets(toOffer.map((f) => ({
        staff: f.item,
        asRatee: f.body.details?.asRatee ?? 0,
        asRater: f.body.details?.asRater ?? 0,
      })))
    } else if (blocked.length > 0) {
      toast.error(t('deleteBlockedHasResultsMultiple', { count: blocked.length, names: shortNameList(blocked.map((f) => f.item.name)) }), { duration: 15000 })
    }
    if (otherFailures.length > 0) {
      toast.error(t('deleteError'))
      console.error(otherFailures)
    }

    setIsDeleteDialogOpen(false)
    setDeletingStaff(null)
    if (!deletingStaff) setRowSelection({})
    if (deleted.length > 0) fetchStaff()
  }

  const handleDeactivateConfirm = async () => {
    let done = 0
    const failedNames: string[] = []
    for (const target of deactivateTargets) {
      try {
        await staffAPI.deactivate(target.staff.id)
        done++
      } catch (error) {
        console.error(error)
        failedNames.push(target.staff.name)
      }
    }
    if (done > 0) {
      toast.success(deactivateTargets.length === 1 && done === 1
        ? t('deactivateSuccessSingle', { name: deactivateTargets[0].staff.name })
        : t('deactivateSuccessMultiple', { count: done }))
    }
    if (failedNames.length > 0) toast.error(t('deactivateError', { names: shortNameList(failedNames) }))
    setDeactivateTargets([])
    setRowSelection({})
    fetchStaff()
  }

  const handleDownloadTemplate = async () => {
    try {
      const blob = await importAPI.downloadTemplate('staff')
      
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'staff_import_template.csv'
      document.body.appendChild(link)
      link.click()
      
      setTimeout(() => {
        document.body.removeChild(link)
        window.URL.revokeObjectURL(url)
      }, 100)
      
      toast.success(t('templateDownloaded'))
    } catch (error) {
      console.error('Download error:', error)
      toast.error(t('templateDownloadError'))
    }
  }

  const handleImport = () => {
    setIsImportDialogOpen(true)
  }

  const handleSendEmailNotification = () => {
    const selectedRows = table.getFilteredSelectedRowModel().rows
    if (selectedRows.length === 0) {
      toast.error(t('notifySelectError'))
      return
    }
    setIsNotifyDialogOpen(true)
  }

  // ==================== RENDER ====================
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-primary">{t('title')}</h1>
          <p className="text-muted-foreground">
            {t('description')}
          </p>
        </div>
        <StaffTableActions
          selectedCount={table.getFilteredSelectedRowModel().rows.length}
          onAdd={() => handleOpenDialog()}
          onBulkDelete={handleBulkDelete}
          onSendEmailNotification={handleSendEmailNotification}
          onDownloadTemplate={handleDownloadTemplate}
          onImport={handleImport}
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
              <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}>
                <SelectTrigger className="w-full sm:w-[150px]" aria-label={t('statusFilterLabel')}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">{t('statusActive')}</SelectItem>
                  <SelectItem value="inactive">{t('statusInactive')}</SelectItem>
                  <SelectItem value="all">{t('statusAll')}</SelectItem>
                </SelectContent>
              </Select>
              <Popover open={positionPopoverOpen} onOpenChange={setPositionPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={positionPopoverOpen}
                    className="w-full sm:w-auto sm:min-w-[180px] sm:max-w-[300px] justify-between"
                  >
                    <span className="truncate">
                      {selectedPositionId === "all"
                        ? t('filterByPosition')
                        : (() => {
                            const p = positions.find((p) => p.id === selectedPositionId)
                            return p ? formatPositionLabel(p) : t('filterByPosition')
                          })()
                      }
                    </span>
                    <IconFilter className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[180px] p-0">
                  <Command>
                    <CommandInput placeholder={t('searchPositions')} />
                    <CommandList className="max-h-[200px] overflow-y-auto">
                      <CommandEmpty>{t('noPositionFound')}</CommandEmpty>
                      <CommandGroup>
                        <CommandItem
                          key="all"
                          value="all"
                          onSelect={() => {
                            setSelectedPositionId("all")
                            setPositionPopoverOpen(false)
                          }}
                        >
                          {t('allPositions')}
                        </CommandItem>
                        {positions.map((position) => (
                          <CommandItem
                            key={position.id}
                            value={formatPositionLabel(position)}
                            onSelect={() => {
                              setSelectedPositionId(position.id)
                              setPositionPopoverOpen(false)
                            }}
                          >
                            {formatPositionLabel(position)}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
              <Popover open={unitPopoverOpen} onOpenChange={setUnitPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={unitPopoverOpen}
                    className="w-full sm:w-auto sm:min-w-[180px] sm:max-w-[300px] justify-between"
                  >
                    <span className="truncate">
                      {selectedUnitId === "all"
                        ? t('filterByUnit')
                        : units.find((u) => u.id === selectedUnitId)?.name || t('filterByUnit')
                      }
                    </span>
                    <IconFilter className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[180px] p-0">
                  <Command>
                    <CommandInput placeholder={t('searchUnits')} />
                    <CommandList className="max-h-[200px] overflow-y-auto">
                      <CommandEmpty>{t('noUnitFound')}</CommandEmpty>
                      <CommandGroup>
                        <CommandItem
                          key="all"
                          value="all"
                          onSelect={() => {
                            setSelectedUnitId("all")
                            setUnitPopoverOpen(false)
                          }}
                        >
                          {t('allUnits')}
                        </CommandItem>
                        {units.map((unit) => (
                          <CommandItem
                            key={unit.id}
                            value={unit.name}
                            onSelect={() => {
                              setSelectedUnitId(unit.id)
                              setUnitPopoverOpen(false)
                            }}
                          >
                            {unit.name}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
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
            <StaffTableSkeleton />
          ) : (
            <>
              <StaffDataTable 
                table={table} 
                columnsLength={columns.length}
                onRowClick={handleRowClick}
              />
              {filteredStaff.length > 0 && <DataTablePagination table={table} />}
            </>
          )}
        </CardContent>
      </Card>

      <StaffFormDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        editingStaff={editingStaff}
        onSubmit={handleFormSubmit}
      />

      <StaffDeleteDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        deletingStaff={deletingStaff}
        selectedCount={table.getFilteredSelectedRowModel().rows.length}
        onConfirm={handleDeleteConfirm}
      />

      <StaffDeactivateDialog
        open={deactivateTargets.length > 0}
        onOpenChange={(open) => { if (!open) setDeactivateTargets([]) }}
        targets={deactivateTargets}
        onConfirm={handleDeactivateConfirm}
      />

      <StaffViewDialog
        open={isViewDialogOpen}
        onOpenChange={setIsViewDialogOpen}
        staff={viewingStaff}
      />

      <StaffImportDialog
        open={isImportDialogOpen}
        onOpenChange={setIsImportDialogOpen}
        onImportSuccess={fetchStaff}
      />

      <StaffNotifyDialog
        open={isNotifyDialogOpen}
        onOpenChange={setIsNotifyDialogOpen}
        staffIds={table.getFilteredSelectedRowModel().rows.map((row) => row.original.id)}
      />
    </div>
  )
}
