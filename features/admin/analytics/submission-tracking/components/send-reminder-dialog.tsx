"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { IconAlertTriangle, IconBell, IconCheck, IconClock, IconAlertCircle, IconEye, IconEyeOff } from "@tabler/icons-react"
import { toast } from "sonner"
import { assessmentReminderAPI, type ReminderPreview, type ReminderSendResult } from "@/lib/api"
import { useTranslations } from "next-intl"

interface SendReminderDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  assessmentId: string
  /** Assessor rows (pending ones) currently listed on the page; the backend re-checks each one's status. */
  assessorRowIds: string[]
  /** True when the page is filtered, so the dialog says "the filtered list" rather than "everyone". */
  filtered: boolean
}

function errorMessage(error: unknown, fallback: string): string {
  const data = (error as { response?: { data?: { error?: string } } })?.response?.data
  return data?.error || (error instanceof Error ? error.message : "") || fallback
}

export function SendReminderDialog({ open, onOpenChange, assessmentId, assessorRowIds, filtered }: SendReminderDialogProps) {
  const t = useTranslations("SendReminderDialog")
  const [preview, setPreview] = useState<ReminderPreview | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<ReminderSendResult | null>(null)
  const [showSample, setShowSample] = useState(false)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setPreview(null)
    setResult(null)
    setLoadError(null)
    setShowSample(false)
    setLoading(true)
    assessmentReminderAPI.preview(assessmentId, assessorRowIds)
      .then((p) => { if (!cancelled) setPreview(p) })
      .catch((e) => { if (!cancelled) setLoadError(errorMessage(e, t("previewError"))) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
    // assessorRowIds is a fresh array on every page render; only re-preview when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, assessmentId])

  const handleSend = async () => {
    try {
      setSending(true)
      const r = await assessmentReminderAPI.send(assessmentId, assessorRowIds)
      setResult(r)
      if (r.queued === 0 && r.skippedDuplicates > 0) toast.info(t("toastAllDuplicates", { count: r.skippedDuplicates }))
      else toast.success(t("toastSent", { count: r.queued }))
    } catch (e) {
      toast.error(errorMessage(e, t("sendError")))
    } finally {
      setSending(false)
    }
  }

  const recipients = preview?.recipients ?? []
  const selfCount = recipients.filter((r) => r.self).length
  const raterCount = recipients.filter((r) => r.rateCount > 0).length
  const noPasswordCount = recipients.filter((r) => !r.hasPassword).length
  const blocked = !preview || preview.assessment.ended || !preview.template.isActive || recipients.length === 0

  const describe = (r: ReminderPreview["recipients"][number]) => {
    const parts: string[] = []
    if (r.self) parts.push(r.self === "DRAFT" ? t("itemSelfDraft") : t("itemSelfNotStarted"))
    if (r.rateCount > 0) parts.push(t("itemRate", { count: r.rateCount }))
    return parts.join(" · ")
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!sending) onOpenChange(o) }}>
      <DialogContent className="sm:max-w-[640px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconBell className="size-5" />
            {t("title")}
          </DialogTitle>
          <DialogDescription>{filtered ? t("descriptionFiltered") : t("descriptionAll")}</DialogDescription>
        </DialogHeader>

        {loading && (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        )}

        {loadError && (
          <Alert variant="destructive">
            <IconAlertTriangle className="size-4" />
            <AlertDescription>{loadError}</AlertDescription>
          </Alert>
        )}

        {preview && !result && (
          <div className="space-y-4">
            {preview.assessment.ended && (
              <Alert variant="destructive">
                <IconAlertTriangle className="size-4" />
                <AlertDescription>{t("ended")}</AlertDescription>
              </Alert>
            )}
            {!preview.template.isActive && (
              <Alert variant="destructive">
                <IconAlertTriangle className="size-4" />
                <AlertTitle>{t("templateInactiveTitle")}</AlertTitle>
                <AlertDescription>
                  {t("templateInactiveBody")}{" "}
                  <Link href="/admin/mails" className="underline">{t("openTemplates")}</Link>
                </AlertDescription>
              </Alert>
            )}

            <div className="rounded-lg border p-4 space-y-1">
              <div className="text-sm text-muted-foreground">{preview.assessment.name}</div>
              {preview.assessment.deadline && (
                <div className="text-sm">{t("deadline", { deadline: preview.assessment.deadline })}</div>
              )}
              <div className="pt-2 text-2xl font-bold">{t("recipientCount", { count: recipients.length })}</div>
              <div className="flex flex-wrap gap-2 pt-1">
                <Badge variant="secondary">{t("badgeSelf", { count: selfCount })}</Badge>
                <Badge variant="secondary">{t("badgeRaters", { count: raterCount })}</Badge>
                {noPasswordCount > 0 && <Badge variant="outline">{t("badgeNoPassword", { count: noPasswordCount })}</Badge>}
              </div>
              <p className="pt-2 text-xs text-muted-foreground">{t("combinedHint")}</p>
            </div>

            {recipients.length > 0 ? (
              <div className="max-h-56 overflow-y-auto rounded-lg border divide-y">
                {recipients.map((r, i) => (
                  <div key={`${r.email}-${i}`} className="flex flex-col gap-0.5 px-3 py-2 text-sm sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{r.name || r.email}</div>
                      <div className="text-xs text-muted-foreground truncate">{r.email}</div>
                    </div>
                    <div className="text-xs text-muted-foreground sm:text-right">
                      {describe(r)}
                      {!r.hasPassword && <span className="block text-amber-600">{t("noPassword")}</span>}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{t("nobodyPending")}</p>
            )}

            {preview.noEmail.length > 0 && (
              <Alert>
                <IconAlertTriangle className="size-4" />
                <AlertDescription>{t("noEmail", { count: preview.noEmail.length, names: preview.noEmail.join(", ") })}</AlertDescription>
              </Alert>
            )}

            {preview.sample && (
              <div className="space-y-2">
                <Button type="button" variant="outline" size="sm" className="gap-2" onClick={() => setShowSample((s) => !s)}>
                  {showSample ? <IconEyeOff className="size-4" /> : <IconEye className="size-4" />}
                  {showSample ? t("hideSample") : t("showSample")}
                </Button>
                {showSample && (
                  <div className="rounded-lg border overflow-hidden">
                    <div className="border-b bg-muted/40 px-3 py-2 text-xs">
                      <div><span className="text-muted-foreground">{t("sampleTo")}</span> {preview.sample.to}</div>
                      <div><span className="text-muted-foreground">{t("sampleSubject")}</span> {preview.sample.subject}</div>
                    </div>
                    {/* sandbox with no permissions: the email HTML is shown, never run */}
                    <iframe title={t("showSample")} sandbox="" srcDoc={preview.sample.html} className="h-[420px] w-full bg-white" />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {result && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-center">
                <div className="flex items-center justify-center gap-1 text-2xl font-bold text-green-600"><IconCheck className="size-5" />{result.sent}</div>
                <div className="text-xs text-green-600">{t("resultSent")}</div>
              </div>
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-center">
                <div className="flex items-center justify-center gap-1 text-2xl font-bold text-blue-600"><IconClock className="size-5" />{result.pending}</div>
                <div className="text-xs text-blue-600">{t("resultPending")}</div>
              </div>
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-center">
                <div className="flex items-center justify-center gap-1 text-2xl font-bold text-red-600"><IconAlertCircle className="size-5" />{result.failed}</div>
                <div className="text-xs text-red-600">{t("resultFailed")}</div>
              </div>
            </div>
            {result.skippedDuplicates > 0 && (
              <p className="text-sm text-muted-foreground">{t("resultDuplicates", { count: result.skippedDuplicates })}</p>
            )}
            {result.pending > 0 && <p className="text-sm text-muted-foreground">{t("resultPendingHint")}</p>}
            <Link href="/admin/mail-queue" className="text-sm underline">{t("openMailQueue")}</Link>
          </div>
        )}

        <DialogFooter>
          {result ? (
            <Button onClick={() => onOpenChange(false)}>{t("close")}</Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)} disabled={sending}>{t("cancel")}</Button>
              <Button onClick={handleSend} disabled={blocked || sending || loading} className="gap-2">
                <IconBell className="size-4" />
                {sending ? t("sending") : t("send", { count: recipients.length })}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
