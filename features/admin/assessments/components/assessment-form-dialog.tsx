"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { useFeatureFlags } from "@/hooks/use-feature-flags"
import { useTranslations } from "next-intl"

interface Assessment {
  id: string
  name: string
  description?: string
  startDate?: string
  endDate?: string
  weightageSelf?: number
  weightageSuperior?: number
}

interface AssessmentFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  assessment?: Assessment | null
  onSubmit: (data: any) => Promise<void>
}

export function AssessmentFormDialog({
  open,
  onOpenChange,
  assessment,
  onSubmit,
}: AssessmentFormDialogProps) {
  const { flags: featureFlags } = useFeatureFlags()
  const t = useTranslations("AdminAssessmentsPage")
  const tc = useTranslations("Common")
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    startDate: "",
    endDate: "",
    weightageSelf: "",
    weightageSuperior: "",
  })
  const [isSaving, setIsSaving] = useState(false)

  // Auto-calculate weightages to total 100%
  const handleWeightageChange = (field: "weightageSelf" | "weightageSuperior", value: string) => {
    const numValue = parseFloat(value) || 0
    
    if (field === "weightageSelf") {
      // Auto-calculate superior
      const superior = Math.max(0, 100 - numValue)
      setFormData({
        ...formData,
        weightageSelf: value,
        weightageSuperior: superior.toString(),
      })
    } else if (field === "weightageSuperior") {
      // Auto-calculate self
      const self = Math.max(0, 100 - numValue)
      setFormData({
        ...formData,
        weightageSuperior: value,
        weightageSelf: self.toString(),
      })
    }
  }

  useEffect(() => {
    if (open && assessment) {
      // Check if values are already in percentage format (>1) or decimal format (0-1)
      const selfValue = assessment.weightageSelf
        ? (assessment.weightageSelf > 1 ? assessment.weightageSelf : assessment.weightageSelf * 100).toString()
        : ""
      const superiorValue = assessment.weightageSuperior
        ? (assessment.weightageSuperior > 1 ? assessment.weightageSuperior : assessment.weightageSuperior * 100).toString()
        : ""

      setFormData({
        name: assessment.name || "",
        description: assessment.description || "",
        startDate: assessment.startDate?.split("T")[0] || "",
        endDate: assessment.endDate?.split("T")[0] || "",
        weightageSelf: featureFlags.superiorOnlyAssessment ? "0" : selfValue,
        weightageSuperior: featureFlags.superiorOnlyAssessment ? "100" : superiorValue,
      })
    } else if (open) {
      setFormData({
        name: "",
        description: "",
        startDate: "",
        endDate: "",
        weightageSelf: featureFlags.superiorOnlyAssessment ? "0" : "",
        weightageSuperior: featureFlags.superiorOnlyAssessment ? "100" : "",
      })
    }
  }, [open, assessment, featureFlags.superiorOnlyAssessment])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    try {
      await onSubmit({
        name: formData.name,
        description: formData.description,
        startDate: formData.startDate ? new Date(formData.startDate).toISOString() : null,
        endDate: formData.endDate ? new Date(formData.endDate).toISOString() : null,
        weightageSelf: formData.weightageSelf ? parseFloat(formData.weightageSelf) / 100 : null,
        weightageSuperior: formData.weightageSuperior ? parseFloat(formData.weightageSuperior) / 100 : null,
      })
      onOpenChange(false)
    } catch (error) {
      console.error(error)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>
              {assessment ? t("formEditTitle") : t("formAddTitle")}
            </DialogTitle>
            <DialogDescription>
              {assessment ? t("formEditDesc") : t("formAddDesc")}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">{t("fieldName")}</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder={t("namePlaceholder")}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="description">{tc("description")}</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder={t("descriptionPlaceholder")}
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="startDate">{t("fieldStartDate")}</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="endDate">{t("fieldEndDate")}</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                />
              </div>
            </div>
            {featureFlags.superiorOnlyAssessment ? (
              <div className="space-y-2">
                <Label>{t("weightageTitle")}</Label>
                <p className="text-xs text-muted-foreground">
                  {t("weightageSuperiorOnly")}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <Label>{t("weightageTitle")}</Label>
                <p className="text-xs text-muted-foreground">
                  {t("weightageHint")}
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="weightageSelf">{t("weightageSelf")}</Label>
                    <Input
                      id="weightageSelf"
                      type="number"
                      step="1"
                      min="0"
                      max="100"
                      value={formData.weightageSelf}
                      onChange={(e) => handleWeightageChange("weightageSelf", e.target.value)}
                      placeholder="30"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="weightageSuperior">{t("weightageSuperior")}</Label>
                    <Input
                      id="weightageSuperior"
                      type="number"
                      step="1"
                      min="0"
                      max="100"
                      value={formData.weightageSuperior}
                      onChange={(e) => handleWeightageChange("weightageSuperior", e.target.value)}
                      placeholder="70"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSaving}
            >
              {tc("cancel")}
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? tc("saving") : assessment ? tc("update") : tc("create")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
