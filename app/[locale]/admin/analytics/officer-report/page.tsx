"use client";

import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { IconAlertTriangle, IconDownload, IconFileSpreadsheet, IconInfoCircle, IconLoader2 } from "@tabler/icons-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useSettings } from "@/hooks/use-settings";
import { assessmentAPI, officerReportAPI, type OfficerReportSummary } from "@/lib/api";
import { useRouter } from "@/navigation";

interface Assessment {
  id: string;
  name: string;
  createdAt?: string;
}

const fileNameOf = (disposition: unknown) =>
  (typeof disposition === "string" && /filename="([^"]+)"/.exec(disposition)?.[1]) || "Laporan_Keputusan_TNA.xlsx";

/**
 * Results per officer in the client's own Excel layout. Only for clients with
 * Setting.officerReportEnabled: anyone else who types the address is sent to
 * the dashboard without seeing the page. The API refuses them as well (403).
 */
export default function OfficerReportPage() {
  const { settings, isLoading } = useSettings();
  const router = useRouter();
  const enabled = settings.officerReportEnabled;

  useEffect(() => {
    if (!isLoading && !enabled) router.replace("/admin/dashboard");
  }, [isLoading, enabled, router]);

  return enabled ? <OfficerReport /> : <Skeleton className="h-56 w-full" />;
}

function OfficerReport() {
  const t = useTranslations("AdminOfficerReportPage");
  const [assessments, setAssessments] = useState<Assessment[] | null>(null);
  const [assessmentId, setAssessmentId] = useState("");
  // Kept with the cycle it belongs to, so a slow answer for another cycle is never shown.
  const [loaded, setLoaded] = useState<{ assessmentId: string; summary?: OfficerReportSummary; error?: string } | null>(null);
  const [listError, setListError] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    assessmentAPI
      .getAll()
      .then((data: Assessment[]) => {
        const latestFirst = [...(data ?? [])].sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
        setAssessments(latestFirst);
        if (latestFirst.length > 0) setAssessmentId(latestFirst[0].id);
      })
      .catch(() => {
        setAssessments([]);
        setListError(true);
      });
  }, []);

  useEffect(() => {
    if (!assessmentId) return;
    let cancelled = false;
    officerReportAPI
      .getSummary(assessmentId)
      .then((summary) => {
        if (!cancelled) setLoaded({ assessmentId, summary });
      })
      .catch((err) => {
        const disabled = isAxiosError(err) && err.response?.status === 403;
        if (!cancelled) setLoaded({ assessmentId, error: disabled ? "disabled" : "summaryError" });
      });
    return () => {
      cancelled = true;
    };
  }, [assessmentId]);

  const current = loaded?.assessmentId === assessmentId ? loaded : null;
  const summary = current?.summary;
  const error = listError ? "loadError" : current?.error;
  const percent = summary && summary.expected > 0 ? Math.round((summary.submitted / summary.expected) * 100) : 0;

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const response = await officerReportAPI.exportXlsx(assessmentId);
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileNameOf(response.headers["content-disposition"]);
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success(t("success"));
    } catch (err) {
      console.error("Officer report export error:", err);
      toast.error(t("exportError"));
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="flex items-center gap-2 text-3xl font-bold tracking-tight">
          <IconFileSpreadsheet className="h-8 w-8 shrink-0" />
          {t("title")}
        </h1>
        <p className="text-muted-foreground">{t("description")}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("cycleTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          {assessments === null ? (
            <Skeleton className="h-10 w-full md:w-[420px]" />
          ) : (
            <Select value={assessmentId} onValueChange={setAssessmentId} disabled={isExporting || assessments.length === 0}>
              <SelectTrigger className="w-full md:w-[420px]" aria-label={t("cycleTitle")}>
                <SelectValue placeholder={t("cyclePlaceholder")} />
              </SelectTrigger>
              <SelectContent>
                {assessments.map((a) => (
                  <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </CardContent>
      </Card>

      {error && (
        <Alert variant="destructive">
          <IconAlertTriangle className="h-4 w-4" />
          <AlertDescription>{t(error)}</AlertDescription>
        </Alert>
      )}

      {!error && assessmentId && !summary && <Skeleton className="h-56 w-full" />}

      {summary && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t("readyTitle")}</CardTitle>
            <CardDescription>{t("rule")}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <p className="font-medium">
                {t("readyLine", { submitted: summary.submitted, expected: summary.expected })} ({percent}%)
              </p>
              <Progress value={percent} className="h-2.5" />
            </div>

            {summary.submitted === 0 && <p className="text-sm text-muted-foreground">{t("none")}</p>}
            {summary.missingInfo > 0 && (
              <Alert>
                <IconInfoCircle className="h-4 w-4" />
                <AlertDescription>{t("missingInfo", { count: summary.missingInfo })}</AlertDescription>
              </Alert>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button onClick={handleExport} disabled={isExporting || summary.submitted === 0} className="gap-2 self-start">
                {isExporting ? <IconLoader2 className="h-4 w-4 animate-spin" /> : <IconDownload className="h-4 w-4" />}
                {isExporting ? t("preparing") : t("download")}
              </Button>
              <p className="text-xs text-muted-foreground">{t("privacy")}</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
