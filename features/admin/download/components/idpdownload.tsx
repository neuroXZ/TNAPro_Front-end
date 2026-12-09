"use client"

import { useState } from "react"
import axios from "axios"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import { staffAPI, assessmentAPI, idpAPI, unitAPI, competencyAPI } from "@/lib/api"
import { toast } from "sonner"
import { IconCheck, IconSelector } from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import { IconFileText, IconDownload, IconUserCheck, IconTarget, IconTrendingUp, IconInfoCircle } from "@tabler/icons-react"
import { format } from "date-fns"
import { useEffect } from "react"
import { useTranslations } from "next-intl"
import { usePositionGred } from "@/lib/position-gred"
import { useFormatDate } from "@/lib/date-format"

interface Staff {
  id: string
  name: string
  staffOrgId: string
  gred?: string | null
  unitId?: string
  unit?: {
    id: string
    name: string
  }
  position?: {
    id: string
    name: string
  }
}

interface Assessment {
  id: string
  name: string
  startDate: string
  endDate: string
}

interface Unit {
  id: string
  name: string
}

interface Cluster {
  id: string
  name: string
}

interface CompetencyAnalysis {
  competencyId: string
  competencyName: string
  trainingName?: string
  requiredLevel: number
  selfScore: number
  superiorScore: number
  totalScore: number
  gap: number
  clusterId?: string
  clusterName?: string
  developmentStrategies: {
    training: boolean
    coaching: boolean
    selfLearning: boolean
    workExperience: boolean
  }
}

interface IdpResult {
  staffId: string
  staffName: string
  staffOrgId: string
  positionName: string
  competencyAnalysis: CompetencyAnalysis[]
  generatedAt: string
}

interface StaffIdpResults {
  [staffId: string]: IdpResult
}

export default function AdminIdpDownloadPage() {
  const t = useTranslations("AdminIdpDownload")
  const positionGred = usePositionGred()
  const fmtDate = useFormatDate()
  const [staffList, setStaffList] = useState<Staff[]>([])
  const [filteredStaffList, setFilteredStaffList] = useState<Staff[]>([])
  const [unitList, setUnitList] = useState<Unit[]>([])
  const [clusterList, setClusterList] = useState<Cluster[]>([])
  const [assessments, setAssessments] = useState<Assessment[]>([])
  const [selectedUnit, setSelectedUnit] = useState<string>("all")
  const [selectedAssessment, setSelectedAssessment] = useState<string>("")
  const [competenciesData, setCompetenciesData] = useState<any[]>([])
  const [staffIdpResults, setStaffIdpResults] = useState<StaffIdpResults>({})
  const [isLoading, setIsLoading] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatingStaffId, setGeneratingStaffId] = useState<string>("")  // Track which staff is being generated

  useEffect(() => {
    fetchInitialData()
  }, [])

  useEffect(() => {
    // Filter staff based on selected unit
    if (selectedUnit === "all") {
      setFilteredStaffList(staffList)
    } else {
      const filtered = staffList.filter(staff => 
        staff.unitId === selectedUnit
      )
      setFilteredStaffList(filtered)
    }
  }, [selectedUnit, staffList])

  const fetchInitialData = async () => {
    try {
      setIsLoading(true)
      const [staffData, assessmentsData, unitsData, competenciesData] = await Promise.all([
        staffAPI.getAllWithInactive(),
        assessmentAPI.getAll(),
        unitAPI.getAll(),
        competencyAPI.getAll(),
      ])
      
      // Extract unique clusters from competency data
      const clusters: Cluster[] = []
      const seenClusterIds = new Set<string>()
      
      competenciesData.forEach((competency: any) => {
        // Try different possible cluster reference paths
        const cluster = competency.cluster || 
                       (competency.clusterId && { id: competency.clusterId, name: competency.clusterName }) ||
                       null
                       
        if (cluster && !seenClusterIds.has(cluster.id)) {
          clusters.push({
            id: cluster.id,
            name: cluster.name
          })
          seenClusterIds.add(cluster.id)
        }
      })
      

      
      setStaffList(staffData)
      setFilteredStaffList(staffData)
      setUnitList(unitsData)
      setClusterList(clusters)
      setCompetenciesData(competenciesData)
      setAssessments(assessmentsData)
    } catch (error) {
      console.error("Failed to fetch data:", error)
      toast.error(t("loadError"))
    } finally {
      setIsLoading(false)
    }
  }

  const handleGenerateIdp = async (staffId: string) => {
    try {
      setGeneratingStaffId(staffId)
      
      const payload: any = {
        staffId: staffId
      }
      
      if (selectedAssessment && selectedAssessment !== "latest") {
        payload.assessmentId = selectedAssessment
      }

      console.log("Generating IDP with payload:", payload)
      const result = await idpAPI.generate(payload)
      console.log("IDP Result:", result)
      
      // Backend returns { message, data } structure
      let idpData
      if (result.data) {
        idpData = result.data
      } else {
        // Fallback if backend returns data directly
        idpData = result
      }
      
      // Store the result for this specific staff
      setStaffIdpResults(prev => ({
        ...prev,
        [staffId]: idpData
      }))
      
      toast.success(t("generatedFor", { name: idpData.staffName }))
    } catch (error: unknown) {
      console.error("Failed to generate IDP - Full error:", error)
      if (axios.isAxiosError(error)) {
        console.error("Error response:", error.response)
      }
      
      // Better error message extraction
      let errorMessage = t("generateFailed")
      
      if (axios.isAxiosError(error)) {
        const data = error.response?.data
        if (data) {
          if (typeof data === "string") {
            errorMessage = data
          } else {
            const anyData = data as { error?: string; message?: string }
            errorMessage = anyData.error || anyData.message || JSON.stringify(data)
          }
        } else if (error.message) {
          errorMessage = error.message
        }
      } else if (error instanceof Error) {
        errorMessage = error.message || errorMessage
      }
      
      // User-friendly error messages
      const staff = staffList.find(s => s.id === staffId)
      if (errorMessage.includes("assessment score missing")) {
        toast.error(
          t("errIncomplete", { name: staff?.name || t("thisStaff") }),
          { duration: 5000 }
        )
      } else if (errorMessage.includes("No assessment results found")) {
        toast.error(
          t("errNoResults", { name: staff?.name || t("thisStaff") }),
          { duration: 5000 }
        )
      } else if (errorMessage.includes("No competencies defined")) {
        toast.error(
          t("errNoCompetencies", { name: staff?.name || t("thisStaff") }),
          { duration: 5000 }
        )
      } else {
        toast.error(`${staff?.name}: ${errorMessage}`, { duration: 5000 })
      }
    } finally {
      setGeneratingStaffId("")
    }
  }

  const handleGenerateAllIdp = async () => {
    const staffToGenerate = filteredStaffList
    if (staffToGenerate.length === 0) {
      toast.error(t("noStaffToGenerate"))
      return
    }

    setIsGenerating(true)
    toast.info(t("startingAll", { count: staffToGenerate.length }))
    
    for (const staff of staffToGenerate) {
      await handleGenerateIdp(staff.id)
      // Small delay to prevent overwhelming the server
      await new Promise(resolve => setTimeout(resolve, 500))
    }
    
    setIsGenerating(false)
    toast.success(t("completedAll"))
  }



  const handleExportCSV = async (staffId: string) => {
    const idpResult = staffIdpResults[staffId]
    if (!idpResult) return

    try {
      toast.info(t("generatingCsv"))
      
      const response = await idpAPI.exportCsv({
        staffId: staffId,
        assessmentId: selectedAssessment || undefined
      })

      // response.data is already a Blob when using responseType: 'blob'
      const url = window.URL.createObjectURL(response.data)
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `IDP_${idpResult.staffName.replace(/\s+/g, '_')}_${format(new Date(), 'yyyyMMdd')}.csv`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)

      toast.success(t("csvSuccess"))
    } catch (error) {
      console.error("CSV Export Error:", error)
      toast.error(t("csvError"))
    }
  }

  const handleExportPDF = async (staffId: string) => {
    const idpResult = staffIdpResults[staffId]
    if (!idpResult) return

    try {
      toast.info(t("generatingPdf"))
      
      const response = await idpAPI.exportPdf({
        staffId: staffId,
        assessmentId: selectedAssessment || undefined
      })

      // response.data is already a Blob when using responseType: 'blob'
      const url = window.URL.createObjectURL(response.data)
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `IDP_${idpResult.staffName.replace(/\s+/g, '_')}_${format(new Date(), 'yyyyMMdd')}.pdf`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)

      toast.success(t("pdfSuccess"))
    } catch (error) {
      console.error("PDF Export Error:", error)
      toast.error(t("pdfError"))
    }
  }



  if (isLoading) {
    return (
      <div className="space-y-4">
        <div>
          <h1 className="text-3xl font-bold">{t("title")}</h1>
          <p className="text-muted-foreground mt-1">
            {t("loadingDescription")}
          </p>
        </div>
        <Card>
          <CardContent className="py-8">
            <div className="text-center text-muted-foreground">{t("loading")}</div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>{t("title")}</CardTitle>
          <CardDescription>
            {t("description")}
          </CardDescription>        
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="unit">{t("filterUnit")}</Label>
              <Select value={selectedUnit} onValueChange={setSelectedUnit}>
                <SelectTrigger id="unit" className="w-full">
                  <SelectValue placeholder={t("allUnits")} className="truncate" />
                </SelectTrigger>
                <SelectContent className="max-w-[300px]">
                  <SelectItem value="all">{t("allUnits")}</SelectItem>
                  {unitList.map((unit) => (
                    <SelectItem key={unit.id} value={unit.id} className="max-w-[280px]">
                      <span className="truncate block">{unit.name}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="assessment">{t("assessmentLabel")}</Label>
              <Select value={selectedAssessment || "latest"} onValueChange={(v) => setSelectedAssessment(v === "latest" ? "" : v)}>
                <SelectTrigger id="assessment" className="w-full">
                  <SelectValue placeholder={t("useLatestPlaceholder")} className="truncate" />
                </SelectTrigger>
                <SelectContent className="max-w-[400px]">
                  <SelectItem value="latest">{t("useLatest")}</SelectItem>
                  {assessments.map((assessment) => (
                    <SelectItem key={assessment.id} value={assessment.id} className="max-w-[380px]">
                      <span className="truncate block">
                        {assessment.name} ({fmtDate(assessment.startDate)})
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-transparent">{t("actionLabel")}</Label>
              <Button 
                onClick={handleGenerateAllIdp} 
                disabled={isGenerating || filteredStaffList.length === 0}
                className="w-full"
              >
                {isGenerating ? (
                  <>{t("generatingAll")}</>
                ) : (
                  <>
                    <IconFileText className="size-4 mr-2" />
                    {t("generateAll", { count: filteredStaffList.length })}
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Staff List with IDP Generation */}
      <Card>
        <CardHeader>
          <CardTitle>{t("staffListTitle")}</CardTitle>
          <CardDescription>
            {t("staffListDescription")}
            {selectedUnit !== "all" && (
              <span className="block mt-1 text-sm font-medium">
                {t("filteredBy", { unit: unitList.find(u => u.id === selectedUnit)?.name ?? "" })}
              </span>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {filteredStaffList.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                {selectedUnit !== "all" ? t("noStaffForUnit") : t("noStaff")}
              </div>
            ) : (
              filteredStaffList.map((staff) => {
                const hasIdpResult = staffIdpResults[staff.id]
                const isGeneratingThis = generatingStaffId === staff.id
                
                return (
                  <div key={staff.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <IconUserCheck className="h-5 w-5 text-blue-600" />
                        <div>
                          <h3 className="font-medium">{staff.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {staff.staffOrgId} • {positionGred(staff.position?.name, staff.gred, t("noPosition"))}
                            {staff.unit && (
                              <span className="ml-2">• {staff.unit.name}</span>
                            )}
                          </p>
                        </div>
                      </div>
                      {hasIdpResult && (
                        <div className="mt-2 text-xs text-green-600 bg-green-50 px-2 py-1 rounded">
                          <IconCheck className="inline h-3 w-3 mr-1" />
                          {t("generatedOn", { when: fmtDate(hasIdpResult.generatedAt, "dd MMM yyyy, HH:mm") })}
                        </div>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {hasIdpResult ? (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleExportCSV(staff.id)}
                          >
                            <IconDownload className="h-4 w-4 mr-1" />
                            CSV
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleExportPDF(staff.id)}
                          >
                            <IconDownload className="h-4 w-4 mr-1" />
                            PDF
                          </Button>
                        </>
                      ) : (
                        <Button
                          onClick={() => handleGenerateIdp(staff.id)}
                          disabled={isGeneratingThis || isGenerating}
                          size="sm"
                        >
                          {isGeneratingThis ? (
                            <>{t("generating")}</>
                          ) : (
                            <>
                              <IconFileText className="h-4 w-4 mr-1" />
                              {t("generateOne")}
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
