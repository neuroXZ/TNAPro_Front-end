"use client"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { IconTarget, IconBuilding } from "@tabler/icons-react"
import { Skeleton } from "@/components/ui/skeleton"
import { CompetencyDictionaryView } from "@/features/competency-dictionary/competency-dictionary-view"
import { useCompetencyDictionary } from "@/features/competency-dictionary/use-competency-dictionary"
import { useTranslations } from "next-intl"
import { FormattedDescription } from "@/features/competency-dictionary/formatted-description"

interface PositionCompetency {
  id: string
  positionId: string
  competencyId: string
  level?: number  // RCL (Required Competency Level)
  // Not included by /positioncompetency/effective (it returns competency +
  // unit only), so it can be missing here.
  position?: {
    id: string
    name: string
  }
  competency: {
    id: string
    name: string
    code: string
    description?: string
    cluster: {
      id: string
      name: string
      color?: string
    }
    _count?: { levelIndicators: number }
  }
}

interface CompetencyDetailDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  competency: PositionCompetency | null
}

export function CompetencyDetailDialog({
  open,
  onOpenChange,
  competency
}: CompetencyDetailDialogProps) {
  const t = useTranslations("StaffCompetenciesPage")
  if (!competency) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconTarget className="size-5 text-primary" />
            {competency.competency.name}
          </DialogTitle>
          <DialogDescription>
            {t("detailDescription")}
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-sm">
                {competency.competency.code}
              </Badge>
              <Badge 
                variant="outline" 
                className="text-sm"
                style={{ 
                  borderColor: competency.competency.cluster?.color,
                  color: competency.competency.cluster?.color 
                }}
              >
                <div 
                  className="size-2 rounded-full mr-1"
                  style={{ backgroundColor: competency.competency.cluster?.color }}
                />
                {competency.competency.cluster?.name}
              </Badge>
            </div>
            
            {competency.competency.description && (
              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-2">{t("detailDescriptionLabel")}</h4>
                <FormattedDescription text={competency.competency.description} className="text-sm leading-relaxed max-h-[50vh] overflow-y-auto" />
              </div>
            )}
          </div>

          <Separator />

          {/* Required Level */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-muted-foreground">{t("detailRclLabel")}</h4>
              <div className="flex items-center gap-2">
                <div className="text-2xl font-bold text-primary">
                  {competency.level !== undefined && competency.level !== null ? competency.level : t("notApplicable")}
                </div>
                <div className="text-sm text-muted-foreground">
                  {t("detailOutOf", { max: 5 })}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-medium text-muted-foreground">{t("detailPositionRequirement")}</h4>
              <div className="flex items-center gap-2">
                <IconBuilding className="size-4 text-muted-foreground" />
                <span className="text-sm">{competency.position?.name ?? "-"}</span>
              </div>
            </div>
          </div>

          <Separator />

          {/* Competency dictionary (per-level indicators) when the competency
              has one; otherwise the generic level guide below. */}
          {(competency.competency._count?.levelIndicators ?? 0) > 0 ? (
            <DictionaryLevels competencyId={competency.competency.id} requiredLevel={competency.level} />
          ) : (
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-muted-foreground">{t("detailLevelGuide")}</h4>
              <div className="grid gap-2">
                {[1, 2, 3, 4, 5].map((level) => (
                  <div key={level} className="flex items-center justify-between text-xs p-2 rounded bg-muted/30">
                    <span>{t("detailLevel", { level })}</span>
                    <span className="text-muted-foreground">{t(`detailLevel${level}`)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function DictionaryLevels({ competencyId, requiredLevel }: { competencyId: string; requiredLevel?: number }) {
  const { competency, levels, isLoading, error } = useCompetencyDictionary(competencyId)
  if (error) return null
  if (isLoading || !competency) return <Skeleton className="h-64 w-full" />
  return (
    <CompetencyDictionaryView
      competency={competency}
      levels={levels}
      requiredLevel={requiredLevel}
      hideHeader
      hideDefinition
    />
  )
}
