"use client";

import { useState } from "react";
import axios from "axios";
import { useFeatureFlags } from "@/hooks/use-feature-flags";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  staffAPI,
  assessmentAPI,
  idpAPI,
  unitAPI,
  competencyAPI,
  developmentStrategyAPI,
  type DevelopmentStrategy,
} from "@/lib/api";
import { toast } from "sonner";
import { IconCheck, IconSelector } from "@tabler/icons-react";
import { cn } from "@/lib/utils";
import {
  IconFileText,
  IconDownload,
  IconUserCheck,
  IconTarget,
  IconTrendingUp,
} from "@tabler/icons-react";
import { format } from "date-fns";
import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { usePositionGred } from "@/lib/position-gred";
import { AppDate } from "@/components/app-date"

interface Staff {
  id: string;
  name: string;
  staffOrgId: string;
  gred?: string | null;
  unitId?: string;
  unit?: {
    id: string;
    name: string;
  };
  position?: {
    id: string;
    name: string;
  };
}

interface Assessment {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
}

interface Unit {
  id: string;
  name: string;
}

interface Cluster {
  id: string;
  name: string;
}

interface DevelopmentStrategySummary {
  id: string;
  name: string;
  color: string;
  isTrainingLinked: boolean;
}

interface CompetencyAnalysis {
  competencyId: string;
  competencyName: string;
  trainingNames?: string[];
  requiredLevel: number;
  selfScore: number;
  superiorScore: number;
  totalScore: number;
  gap: number;
  gapRatioPercent?: string;
  clusterId?: string;
  clusterName?: string;
  developmentStrategies: DevelopmentStrategySummary[];
  requiresTraining: boolean;
}

interface IdpResult {
  staffId: string;
  staffName: string;
  positionName: string;
  gred?: string | null;
  competencyAnalysis: CompetencyAnalysis[];
  generatedAt: string;
}

export default function AdminIdpPage() {
  const t = useTranslations('AdminIdpPage');
  const positionGred = usePositionGred();
  const { flags: featureFlags } = useFeatureFlags();
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [filteredStaffList, setFilteredStaffList] = useState<Staff[]>([]);
  const [unitList, setUnitList] = useState<Unit[]>([]);
  const [clusterList, setClusterList] = useState<Cluster[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [selectedStaff, setSelectedStaff] = useState<string>("");
  const [selectedUnit, setSelectedUnit] = useState<string>("all");
  const [selectedAssessment, setSelectedAssessment] = useState<string>("");
  const [selectedResultCluster, setSelectedResultCluster] =
    useState<string>("all");
  const [competenciesData, setCompetenciesData] = useState<any[]>([]);
  const [strategies, setStrategies] = useState<DevelopmentStrategy[]>([]);
  const [idpResult, setIdpResult] = useState<IdpResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isTrainingPopupOpen, setIsTrainingPopupOpen] = useState(false);
  const [openStaffCombobox, setOpenStaffCombobox] = useState(false);

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    // Filter staff based on selected unit
    if (selectedUnit === "all") {
      setFilteredStaffList(staffList);
    } else {
      const filtered = staffList.filter(
        (staff) => staff.unitId === selectedUnit,
      );
      setFilteredStaffList(filtered);
    }

    // Reset selected staff if not in filtered list
    if (selectedStaff && selectedUnit !== "all") {
      const isSelectedStaffInFiltered = filteredStaffList.some(
        (staff) => staff.id === selectedStaff,
      );
      if (!isSelectedStaffInFiltered) {
        setSelectedStaff("");
      }
    }
  }, [selectedUnit, staffList]);

  const fetchInitialData = async () => {
    try {
      setIsLoading(true);
      const [staffData, assessmentsData, unitsData, competenciesData, strategiesData] =
        await Promise.all([
          staffAPI.getAllWithInactive(),
          assessmentAPI.getAll(),
          unitAPI.getAll(),
          competencyAPI.getAll(),
          developmentStrategyAPI.getAll(),
        ]);

      // Extract unique clusters from competency data
      const clusters: Cluster[] = [];
      const seenClusterIds = new Set<string>();

      competenciesData.forEach((competency: any) => {
        // Try different possible cluster reference paths
        const cluster =
          competency.cluster ||
          (competency.clusterId && {
            id: competency.clusterId,
            name: competency.clusterName,
          }) ||
          null;

        if (cluster && !seenClusterIds.has(cluster.id)) {
          clusters.push({
            id: cluster.id,
            name: cluster.name,
          });
          seenClusterIds.add(cluster.id);
        }
      });

      setStaffList(staffData);
      setFilteredStaffList(staffData);
      setUnitList(unitsData);
      setClusterList(clusters);
      setCompetenciesData(competenciesData);
      setAssessments(assessmentsData);
      setStrategies(strategiesData);
    } catch (error) {
      console.error("Failed to fetch data:", error);
      toast.error(t('loadDataError'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateIdp = async () => {
    if (!selectedStaff) {
      toast.error(t('selectStaffError'));
      return;
    }

    try {
      setIsGenerating(true);

      const payload: any = {
        staffId: selectedStaff,
      };

      if (selectedAssessment && selectedAssessment !== "latest") {
        payload.assessmentId = selectedAssessment;
      }

      console.log("Generating IDP with payload:", payload);
      const result = await idpAPI.generate(payload);
      console.log("IDP Result:", result);

      // Backend returns { message, data } structure
      if (result.data) {
        setIdpResult(result.data);
        toast.success(t('generateSuccess'));
      } else {
        // Fallback if backend returns data directly
        setIdpResult(result);
        toast.success(t('generateSuccess'));
      }
    } catch (error: unknown) {
      console.error("Failed to generate IDP - Full error:", error);
      if (axios.isAxiosError(error)) {
        console.error("Error response:", error.response);
      }

      // Better error message extraction
      let errorMessage = t('generateError');

      if (axios.isAxiosError(error)) {
        const data = error.response?.data;
        if (data) {
          if (typeof data === "string") {
            errorMessage = data;
          } else {
            const anyData = data as { error?: string; message?: string };
            errorMessage = anyData.error || anyData.message || JSON.stringify(data);
          }
        } else if (error.message) {
          errorMessage = error.message;
        }
      } else if (error instanceof Error) {
        errorMessage = error.message || errorMessage;
      }

      // User-friendly error messages
      if (errorMessage.includes("assessment score missing")) {
        const staff = staffList.find((s) => s.id === selectedStaff);
        toast.error(
          t('assessmentIncompleteError', { name: staff?.name || t('thisStaffFallback') }),
          { duration: 5000 },
        );
      } else if (errorMessage.includes("No assessment results found")) {
        toast.error(
          t('noAssessmentResultsError'),
          { duration: 5000 },
        );
      } else if (errorMessage.includes("No competencies defined")) {
        toast.error(
          t('noCompetenciesDefinedError'),
          { duration: 5000 },
        );
      } else {
        toast.error(errorMessage, { duration: 5000 });
      }
    } finally {
      setIsGenerating(false);
    }
  };

  // Color for a given gap: the color of the highest-threshold strategy it
  // crosses (strategies are sorted ascending by minGap from the API), so
  // this always agrees with the badges/legend driven by the same config.
  const NO_GAP_COLOR = "#16A34A";
  const getGapColor = (gap: number) => {
    const applicable = strategies.filter((s) => gap >= s.minGap);
    if (applicable.length === 0) return NO_GAP_COLOR;
    return applicable[applicable.length - 1].color;
  };

  const handleExportCSV = async () => {
    if (!idpResult || !selectedStaff) return;

    try {
      toast.info(t('exportingCsv'));

      const response = await idpAPI.exportCsv({
        staffId: selectedStaff,
        assessmentId: selectedAssessment || undefined,
      });

      // response.data is already a Blob when using responseType: 'blob'
      const url = window.URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `IDP_${idpResult.staffName.replace(/\s+/g, "_")}_${format(new Date(), "yyyyMMdd")}.csv`,
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success(t('exportCsvSuccess'));
    } catch (error) {
      console.error("CSV Export Error:", error);
      toast.error(t('exportCsvError'));
    }
  };

  const handleExportPDF = async () => {
    if (!idpResult || !selectedStaff) return;

    try {
      toast.info(t('exportingPdf'));

      const response = await idpAPI.exportPdf({
        staffId: selectedStaff,
        assessmentId: selectedAssessment || undefined,
      });

      // response.data is already a Blob when using responseType: 'blob'
      const url = window.URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `IDP_${idpResult.staffName.replace(/\s+/g, "_")}_${format(new Date(), "yyyyMMdd")}.pdf`,
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success(t('exportPdfSuccess'));
    } catch (error) {
      console.error("PDF Export Error:", error);
      toast.error(t('exportPdfError'));
    }
  };

  const getFilteredCompetencies = () => {
    if (!idpResult) return [];

    if (selectedResultCluster === "all") {
      return idpResult.competencyAnalysis;
    }

    return idpResult.competencyAnalysis.filter((comp) => {
      // Find the competency data to get cluster info
      const competencyData = competenciesData.find(
        (c) => c.id === comp.competencyId,
      );

      // Try different possible cluster reference paths
      let clusterId = null;
      if (competencyData) {
        clusterId =
          competencyData.clusterId ||
          competencyData.cluster?.id ||
          competencyData.clusterID ||
          competencyData.cluster_id;
      }

      return clusterId === selectedResultCluster;
    });
  };

  const filteredCompetencies = getFilteredCompetencies();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div>
          <h1 className="text-3xl font-bold">
            {t('title')}
          </h1>
          <p className="text-muted-foreground mt-1">
            {t('description')}
          </p>
        </div>
        <Card>
          <CardContent className="py-8">
            <div className="text-center text-muted-foreground">{t('loading')}</div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-bold text-primary">
          {t('title')}
        </h1>
        <p className="text-muted-foreground mt-1">
          {t('description')}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('generateCardTitle')}</CardTitle>
          <CardDescription>
            {t('generateCardDesc')}
            {selectedUnit && selectedUnit !== "all" && (
              <span className="block mt-1 text-primary font-medium">
                {t('showingStaffFromUnit', { count: filteredStaffList.length })}
              </span>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="unit">{t('filterByUnit')}</Label>
              <Select value={selectedUnit} onValueChange={setSelectedUnit}>
                <SelectTrigger id="unit" className="w-full">
                  <SelectValue placeholder={t('allUnits')} className="truncate" />
                </SelectTrigger>
                <SelectContent className="max-w-[300px]">
                  <SelectItem value="all">{t('allUnits')}</SelectItem>
                  {unitList.map((unit) => (
                    <SelectItem
                      key={unit.id}
                      value={unit.id}
                      className="max-w-[280px]"
                    >
                      <span className="truncate block">{unit.name}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="staff">{t('staffMemberLabel')}</Label>
              <Popover
                open={openStaffCombobox}
                onOpenChange={setOpenStaffCombobox}
              >
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={openStaffCombobox}
                    className="w-full justify-between font-normal"
                  >
                    {selectedStaff ? (
                      <span className="truncate">
                        {(() => {
                          const staff = filteredStaffList.find(
                            (s) => s.id === selectedStaff,
                          );
                          return staff
                            ? `${staff.name} (${staff.staffOrgId}) - ${positionGred(staff.position?.name, staff.gred, t('noPosition'))}`
                            : t('selectStaffMember');
                        })()}
                      </span>
                    ) : (
                      t('selectStaffMember')
                    )}
                    <IconSelector className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[450px] p-0">
                  <Command>
                    <CommandInput placeholder={t('searchStaff')} />
                    <CommandList>
                      <CommandEmpty>{t('noStaffFound')}</CommandEmpty>
                      <CommandGroup>
                        {filteredStaffList.map((staff) => (
                          <CommandItem
                            key={staff.id}
                            value={`${staff.name} ${staff.staffOrgId} ${positionGred(staff.position?.name, staff.gred)}`}
                            onSelect={() => {
                              setSelectedStaff(staff.id);
                              setOpenStaffCombobox(false);
                            }}
                          >
                            <IconCheck
                              className={cn(
                                "mr-2 h-4 w-4",
                                selectedStaff === staff.id
                                  ? "opacity-100"
                                  : "opacity-0",
                              )}
                            />
                            <span className="truncate">
                              {staff.name} ({staff.staffOrgId}) -{" "}
                              {positionGred(staff.position?.name, staff.gred, t('noPosition'))}
                            </span>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label htmlFor="assessment">{t('assessmentLabel')}</Label>
              <Select
                value={selectedAssessment || "latest"}
                onValueChange={(v) =>
                  setSelectedAssessment(v === "latest" ? "" : v)
                }
              >
                <SelectTrigger id="assessment" className="w-full">
                  <SelectValue
                    placeholder={t('useLatest')}
                    className="truncate"
                  />
                </SelectTrigger>
                <SelectContent className="max-w-[400px]">
                  <SelectItem value="latest">{t('useLatest')}</SelectItem>
                  {assessments.map((assessment) => (
                    <SelectItem
                      key={assessment.id}
                      value={assessment.id}
                      className="max-w-[380px]"
                    >
                      <span className="truncate block">
                        {assessment.name} (
                        <AppDate value={assessment.startDate} pattern="dd MMM yyyy" />)
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex justify-end mt-4">
            <Button
              onClick={handleGenerateIdp}
              disabled={isGenerating || !selectedStaff}
            >
              {isGenerating ? (
                <>{t('generating')}</>
              ) : (
                <>
                  <IconFileText className="size-4 mr-2" />
                  {t('generateButton')}
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {idpResult && (
        <>
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <IconUserCheck className="size-5" />
                    {idpResult.staffName}
                  </CardTitle>
                  <CardDescription className="mt-1">
                    {positionGred(idpResult.positionName, idpResult.gred)}
                  </CardDescription>
                </div>
                <Badge variant="outline">
                  {t('generatedLabel')}{" "}
                  <AppDate value={idpResult.generatedAt} pattern="dd MMM yyyy HH:mm" />
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">
                      {t('totalCompetencies')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {idpResult.competencyAnalysis.length}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">
                      {t('needsTraining')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-red-600">
                      {
                        filteredCompetencies.filter((c) => c.requiresTraining)
                          .length
                      }
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">
                      {t('averageGap')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {filteredCompetencies.length > 0
                        ? (
                            filteredCompetencies.reduce(
                              (sum, c) => sum + c.gap,
                              0,
                            ) / filteredCompetencies.length
                          ).toFixed(1)
                        : "0.0"}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{t('competencyGapAnalysis')}</CardTitle>
                <div className="flex items-center gap-2">
                  <Select
                    value={selectedResultCluster}
                    onValueChange={setSelectedResultCluster}
                  >
                    <SelectTrigger className="w-[200px]">
                      <SelectValue placeholder={t('filterByCluster')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t('allClusters')}</SelectItem>
                      {clusterList.map((cluster) => (
                        <SelectItem key={cluster.id} value={cluster.id}>
                          {cluster.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Dialog
                    open={isTrainingPopupOpen}
                    onOpenChange={setIsTrainingPopupOpen}
                  >
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm">
                        <IconTarget className="size-4 mr-2" />
                        {t('recommendedTraining')}
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl">
                      <DialogHeader>
                        <DialogTitle>{t('recommendedTrainingTitle')}</DialogTitle>
                        <DialogDescription>
                          {t('recommendedTrainingDesc', { staffName: idpResult?.staffName })}
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div className="border rounded-lg overflow-hidden">
                          <div className="overflow-x-auto  scroll-auto max-h-[500px]">
                            <table className="w-full">
                              <thead className="bg-muted">
                                <tr>
                                  <th className="px-4 py-3 text-left text-sm font-medium">
                                    {t('colCompetencyRec')}
                                  </th>
                                  <th className="px-3 py-3 text-center text-sm font-medium">
                                    {t('colGapRec')}
                                  </th>
                                  <th className="px-3 py-3 text-left text-sm font-medium">
                                    {t('colTrainingProgram')}
                                  </th>
                                  <th className="px-3 py-3 text-center text-sm font-medium">
                                    {t('colPriority')}
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {filteredCompetencies
                                  .filter((comp) => comp.requiresTraining)
                                  .sort((a, b) => b.gap - a.gap)
                                  .map((comp, index) => (
                                    <tr
                                      key={comp.competencyId}
                                      className="border-t hover:bg-muted/50"
                                    >
                                      <td className="px-4 py-3 text-sm font-medium">
                                        {comp.competencyName}
                                      </td>
                                      <td
                                        className="px-3 py-3 text-sm text-center font-medium"
                                        style={{ color: getGapColor(comp.gap) }}
                                      >
                                        {comp.gap.toFixed(1)}
                                      </td>
                                      <td className="px-3 py-3 text-sm">
                                        {comp.trainingNames?.length ? (
                                          comp.trainingNames.join(", ")
                                        ) : (
                                          <span className="text-muted-foreground italic">
                                            {t('noTrainingLinked')}
                                          </span>
                                        )}
                                      </td>
                                      <td className="px-3 py-3 text-center">
                                        <Badge
                                          variant={
                                            comp.gap >= 2
                                              ? "destructive"
                                              : comp.gap >= 1.5
                                                ? "default"
                                                : "default"
                                          }
                                        >
                                          {comp.gap >= 2
                                            ? t('priorityHigh')
                                            : comp.gap >= 1.5
                                              ? t('priorityMedium')
                                              : t('priorityLow')}
                                        </Badge>
                                      </td>
                                    </tr>
                                  ))}
                                {filteredCompetencies.filter(
                                  (comp) => comp.requiresTraining,
                                ).length === 0 && (
                                  <tr>
                                    <td
                                      colSpan={4}
                                      className="px-4 py-8 text-center text-muted-foreground"
                                    >
                                      {t('noTrainingRec')}
                                    </td>
                                  </tr>
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                  <Button variant="outline" size="sm" onClick={handleExportCSV}>
                    <IconDownload className="size-4 mr-2" />
                    {t('exportCsv')}
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleExportPDF}>
                    <IconDownload className="size-4 mr-2" />
                    {t('exportPdf')}
                  </Button>
                </div>
              </div>
              {selectedResultCluster !== "all" && (
                <div className="text-sm text-muted-foreground">
                  {t('showingFiltered', { count: filteredCompetencies.length, total: idpResult.competencyAnalysis.length })}
                </div>
              )}
            </CardHeader>
            <CardContent>
              <div className="border rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-muted">
                      <tr>
                        <th
                          rowSpan={2}
                          className="px-4 py-3 text-left text-sm font-medium border-r align-middle"
                        >
                          {t('colCompetency')}
                        </th>
                        <th
                          rowSpan={2}
                          className="px-3 py-3 text-center text-sm font-medium border-r align-middle"
                        >
                          {t('colRcl')}
                        </th>
                        <th
                          colSpan={featureFlags.gapRatio ? 4 : 3}
                          className="px-3 py-2 text-center text-sm font-medium border-r border-b"
                        >
                          {t('colAssessmentResult')}
                        </th>
                        <th
                          colSpan={strategies.length}
                          className="px-3 py-2 text-center text-sm font-medium"
                        >
                          {t('colDevelopmentStrategy')}
                        </th>
                      </tr>
                      <tr>
                        <th className="px-3 py-2 text-center text-sm font-medium">
                          {t('colSelf')}
                        </th>
                        <th className="px-3 py-2 text-center text-sm font-medium">
                          {t('colSuperior')}
                        </th>
                        <th className="px-3 py-2 text-center text-sm font-medium border-r">
                          {t('colGap')}
                        </th>
                        {featureFlags.gapRatio && (
                          <th className="px-3 py-2 text-center text-sm font-medium border-r">
                            {t('colGapRatio')}
                          </th>
                        )}
                        {strategies.map((s) => (
                          <th
                            key={s.id}
                            className="px-3 py-2 text-center text-sm font-medium"
                          >
                            {s.name}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCompetencies.map((comp, index) => {
                        // Find competency cluster info for debugging
                        const competencyData = competenciesData.find(
                          (c) => c.id === comp.competencyId,
                        );

                        // Try different possible cluster reference paths
                        let clusterId = null;
                        if (competencyData) {
                          clusterId =
                            competencyData.clusterId ||
                            competencyData.cluster?.id ||
                            competencyData.clusterID ||
                            competencyData.cluster_id;
                        }

                        const clusterInfo = clusterList.find(
                          (cl) => cl.id === clusterId,
                        );

                        return (
                          <tr
                            key={comp.competencyId}
                            className="border-t hover:bg-muted/50"
                          >
                            <td className="px-4 py-3 text-sm font-medium border-r">
                              {comp.competencyName}
                            </td>
                            <td className="px-3 py-3 text-sm text-center border-r">
                              {comp.requiredLevel}
                            </td>
                            <td className="px-3 py-3 text-sm text-center">
                              {comp.selfScore !== undefined
                                ? comp.selfScore
                                : "N/A"}
                            </td>
                            <td className="px-3 py-3 text-sm text-center">
                              {comp.superiorScore !== undefined
                                ? comp.superiorScore
                                : "N/A"}
                            </td>
                            <td
                              className="px-3 py-3 text-sm text-center border-r font-medium"
                              style={{ color: getGapColor(comp.gap) }}
                            >
                              {comp.gap.toFixed(1)}
                            </td>
                            {featureFlags.gapRatio && (
                              <td className="px-3 py-3 text-sm text-center border-r text-muted-foreground">
                                {comp.gapRatioPercent || 'N/A'}
                              </td>
                            )}
                            {strategies.map((s) => {
                              const active = comp.developmentStrategies.some(
                                (ds) => ds.id === s.id,
                              );
                              return (
                                <td key={s.id} className="px-3 py-3 text-center">
                                  {active && (
                                    <span
                                      className="text-lg"
                                      style={{ color: s.color }}
                                    >
                                      ✓
                                    </span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                      {filteredCompetencies.length === 0 && (
                        <tr>
                          <td
                            colSpan={(featureFlags.gapRatio ? 6 : 5) + strategies.length}
                            className="px-4 py-8 text-center text-muted-foreground"
                          >
                            {t('noCompetenciesFound')}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-muted/50">
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <IconTrendingUp className="size-4" />
                {t('legendTitle')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-2 md:grid-cols-2">
                {strategies.map((s) => (
                  <div key={s.id} className="flex items-center gap-2 text-sm">
                    <Badge style={{ backgroundColor: s.color }}>{s.name}</Badge>
                    <span className="text-muted-foreground">
                      {t('legendItemTemplate', { minGap: s.minGap })}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
