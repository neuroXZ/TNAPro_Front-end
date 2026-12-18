import { useState } from "react"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Accordion } from "@/components/ui/accordion"
import { IconCheck, IconSearch, IconChartBar, IconClock } from "@tabler/icons-react"
import { useTranslations } from "next-intl"
import { useFeatureFlags } from "@/hooks/use-feature-flags"
import type { StaffMemberWithResults, StaffCompetencyMatrix, Position } from "../types"
import { calculateAverages, isStaffComplete } from "../utils"
import { StaffAccordionItem } from "./StaffAccordionItem"
import { AverageTable } from "./AverageTable"

interface StaffListProps {
  allStaff: StaffMemberWithResults[]
  matrix: StaffCompetencyMatrix
  positions: Position[]
  assessmentId: string
  onDataUpdate?: () => void
  gapRatioFloorNegative?: boolean
}

export function StaffList({ allStaff, matrix, positions, assessmentId, onDataUpdate, gapRatioFloorNegative }: StaffListProps) {
  const t = useTranslations('AdminAssessmentDetailPage')
  const { flags: featureFlags } = useFeatureFlags()
  const superiorOnly = featureFlags.superiorOnlyAssessment
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedPosition, setSelectedPosition] = useState<string>("all")

  // Calculate averages for completed staff
  const averages = calculateAverages(matrix, gapRatioFloorNegative, superiorOnly)

  // Filter staff based on search and position
  const filteredStaff = allStaff.filter((staffMember) => {
    const matchesSearch =
      staffMember.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      staffMember.orgId?.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesPosition =
      selectedPosition === "all" || staffMember.positionId === selectedPosition
    return matchesSearch && matchesPosition
  })

  // One rule for every tab (isStaffComplete), so Complete + In Progress/Incomplete = All Staff.
  // Before, this tab counted only staff with no result at all, so someone whose self form
  // was in but whose superior hadn't rated sat in neither tab (Waqaf An-Nur, 2026-12-18).
  const completeStaff = filteredStaff.filter((s) => isStaffComplete(matrix[s.id], superiorOnly))
  const pendingStaff = filteredStaff.filter((s) => !isStaffComplete(matrix[s.id], superiorOnly))
  const completedCount = completeStaff.length
  const incompleteCount = pendingStaff.length
  const pendingCount = (type: "selfStatus" | "superiorStatus", status: string) =>
    pendingStaff.filter((s) => s[type] === status).length

  // Get unique positions for filter
  const uniquePositions = Array.from(
    new Set(
      allStaff
        .filter((s) => s.positionId)
        .map((s) => ({ id: s.positionId!, name: s.positionName }))
        .map((p) => JSON.stringify(p))
    )
  ).map((p) => JSON.parse(p))

  return (
    <Tabs defaultValue="all" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <TabsList className="h-auto flex-wrap justify-start">
          <TabsTrigger value="all">{t('allStaffTab', { count: filteredStaff.length })}</TabsTrigger>
          <TabsTrigger value="completed" className="gap-2">
            <IconCheck className="size-3" />
            {t('completeTab', { count: completedCount })}
          </TabsTrigger>
          <TabsTrigger value="pending" className="gap-2">
            <IconClock className="size-3" />
            {t('inProgressIncompleteTab', { count: incompleteCount })}
          </TabsTrigger>
          <TabsTrigger value="average" className="gap-2">
            <IconChartBar className="size-3" />
            {t('averageStatisticsTab')}
          </TabsTrigger>
        </TabsList>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <IconSearch className="absolute left-2 top-2.5 size-4 text-muted-foreground" />
            <Input
              placeholder={t('searchStaffPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 w-[200px]"
            />
          </div>
          <Select value={selectedPosition} onValueChange={setSelectedPosition}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder={t('filterByPositionPlaceholder')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('allPositionsOption')}</SelectItem>
              {uniquePositions.map((position) => (
                <SelectItem key={position.id} value={position.id}>
                  {position.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <TabsContent value="all" className="space-y-2">
        {filteredStaff.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">{t('noStaffFound')}</div>
        ) : (
          <Accordion type="single" collapsible className="w-full space-y-2">
            {filteredStaff.map((staffMember) => (
              <StaffAccordionItem
                key={staffMember.id}
                staffMember={staffMember}
                staffData={matrix[staffMember.id]}
                assessmentId={assessmentId}
                onDataUpdate={onDataUpdate}
              />
            ))}
          </Accordion>
        )}
      </TabsContent>

      <TabsContent value="completed" className="space-y-2">
        {(() => {
          return completeStaff.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {t('noCompletedAssessmentsYet')}
            </div>
          ) : (
            <Accordion type="single" collapsible className="w-full space-y-2">
              {completeStaff.map((staffMember) => (
                <StaffAccordionItem
                  key={staffMember.id}
                  staffMember={staffMember}
                  staffData={matrix[staffMember.id]}
                  assessmentId={assessmentId}
                  onDataUpdate={onDataUpdate}
                />
              ))}
            </Accordion>
          )
        })()}
      </TabsContent>

      <TabsContent value="pending" className="space-y-4">
        {incompleteCount === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            {t('allStaffCompletedMsg')}
          </div>
        ) : (
          <>
            <div className="rounded-lg border bg-muted/50 p-4 text-sm">
              <p className="font-medium">{t('pendingSummaryTitle', { count: incompleteCount })}</p>
              <ul className="mt-1 space-y-0.5 text-muted-foreground">
                {!superiorOnly && (
                  <li>
                    {t('pendingSummarySelf', {
                      draft: pendingCount('selfStatus', 'DRAFT'),
                      notStarted: pendingCount('selfStatus', 'NOT_STARTED'),
                    })}
                  </li>
                )}
                <li>
                  {t('pendingSummarySuperior', {
                    draft: pendingCount('superiorStatus', 'DRAFT'),
                    notStarted: pendingCount('superiorStatus', 'NOT_STARTED'),
                  })}
                </li>
                {pendingCount('superiorStatus', 'NONE') > 0 && (
                  <li>{t('pendingSummaryNoSuperior', { count: pendingCount('superiorStatus', 'NONE') })}</li>
                )}
              </ul>
              <p className="mt-2 text-xs text-muted-foreground">{t('pendingSummaryHint')}</p>
            </div>
            <Accordion type="single" collapsible className="w-full space-y-2">
              {pendingStaff.map((staffMember) => (
                <StaffAccordionItem
                  key={staffMember.id}
                  staffMember={staffMember}
                  staffData={matrix[staffMember.id]}
                  assessmentId={assessmentId}
                  onDataUpdate={onDataUpdate}
                />
              ))}
            </Accordion>
          </>
        )}
      </TabsContent>

      <TabsContent value="average" className="space-y-4">
        <div className="rounded-lg border bg-muted/50 p-4 mb-4">
          <div className="flex items-center gap-2 mb-2">
            <IconChartBar className="size-5 text-primary" />
            <h3 className="font-semibold">{t('avgStatsCardTitle')}</h3>
          </div>
          <p className="text-sm text-muted-foreground">
            {completedCount === 1
              ? t('avgStatsDescSingle', { count: completedCount })
              : t('avgStatsDescMultiple', { count: completedCount })}
          </p>
        </div>
        <AverageTable averages={averages} />
      </TabsContent>
    </Tabs>
  )
}
