import { useState, useEffect, useRef } from "react"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { WysiwygEditor, type WysiwygEditorHandle } from "@/components/ui/wysiwyg-editor"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { IconInfoCircle } from "@tabler/icons-react"
import { mailAPI } from "@/lib/api"
import { Mail } from "./columns"
import { useTranslations } from "next-intl"
import { mailTypeLabel } from "./columns"

interface MailFormData {
  name: string
  subject: string
  body: string
  mailType: 'ASSESSMENT_REMINDER' | 'PASSWORD_RESET' | 'WELCOME_STAFF' | 'GENERAL_ANNOUNCEMENT' | 'SELF_ASSESSMENT_SUBMITTED'
  sendTrigger: 'MANUAL' | 'RELATIVE_TO_ASSESSMENT_END' | 'RELATIVE_TO_ASSESSMENT_START'
  daysOffset?: number
  templateVariables?: Record<string, any>
  isActive?: boolean
}

// A placeholder whose key ends in .url/.link (e.g. {{app.url}},
// {{reset.link}}) is meant to be clicked, not read - inserting it as plain
// text into the body is the exact mistake that made Felcra's announcement
// link unclickable (see Mail.service.ts's variable descriptions for which
// keys these are).
const isUrlPlaceholder = (key: string): boolean => /\.(url|link)\}\}$/i.test(key)

interface MailFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editingMail: Mail | null
  onSubmit: (data: MailFormData) => Promise<void>
}

export function MailFormDialog({
  open,
  onOpenChange,
  editingMail,
  onSubmit,
}: MailFormDialogProps) {
  const t = useTranslations("AdminMailsPage")
  const tc = useTranslations("Common")
  const [isSaving, setIsSaving] = useState(false)
  const [variables, setVariables] = useState<Array<{ key: string; description: string }>>([])
  const [templateNote, setTemplateNote] = useState("")
  const [activeField, setActiveField] = useState<'subject' | 'body'>('body')
  const subjectInputRef = useRef<HTMLInputElement>(null)
  const bodyEditorRef = useRef<WysiwygEditorHandle>(null)
  const [formData, setFormData] = useState<MailFormData>({
    name: editingMail?.name || "",
    subject: editingMail?.subject || "",
    body: editingMail?.body || "",
    mailType: editingMail?.mailType || 'ASSESSMENT_REMINDER',
    sendTrigger: editingMail?.sendTrigger || 'RELATIVE_TO_ASSESSMENT_END',
    daysOffset: editingMail?.daysOffset || undefined,
    templateVariables: editingMail?.templateVariables || undefined,
    isActive: editingMail?.isActive ?? true,
  })

  // Update form when editingMail or open state changes
  useEffect(() => {
    if (editingMail) {
      setFormData({
        name: editingMail.name,
        subject: editingMail.subject || "",
        body: editingMail.body || "",
        mailType: editingMail.mailType || 'ASSESSMENT_REMINDER',
        sendTrigger: editingMail.sendTrigger || 'RELATIVE_TO_ASSESSMENT_END',
        daysOffset: editingMail.daysOffset || undefined,
        templateVariables: editingMail.templateVariables || undefined,
        isActive: editingMail.isActive,
      })
    } else {
      setFormData({
        name: "",
        subject: "",
        body: "",
        mailType: 'ASSESSMENT_REMINDER',
        sendTrigger: 'RELATIVE_TO_ASSESSMENT_END',
        daysOffset: undefined,
        templateVariables: undefined,
        isActive: true,
      })
    }
  }, [editingMail, open])

  // Refresh the available placeholder list whenever the selected mail type
  // changes — each MailType has its own variable set (see Mail.service.ts).
  useEffect(() => {
    if (!open || !formData.mailType) {
      return
    }
    let cancelled = false
    mailAPI.getTemplateVariables(formData.mailType)
      .then((response) => {
        if (!cancelled) {
          setVariables(response.variables)
          setTemplateNote(response.note || "")
        }
      })
      .catch(() => {
        if (!cancelled) {
          setVariables([])
          setTemplateNote("")
        }
      })
    return () => {
      cancelled = true
    }
  }, [formData.mailType, open])

  // The backend sends the per-type note and placeholder descriptions in one
  // fixed language; show the translated copy for the active UI language when
  // one exists (AdminMailsPage.templateNote_<TYPE> / var_<TYPE>__<key>).
  const templateNoteKey = `templateNote_${formData.mailType}`
  const templateNoteText = t.has(templateNoteKey) ? t(templateNoteKey) : templateNote
  const variableDescription = (key: string, fallback: string) => {
    const messageKey = `var_${formData.mailType}__${key.replace(/[{}\s]/g, "").replace(/\./g, "_")}`
    return t.has(messageKey) ? t(messageKey) : fallback
  }

  const handleInsertVariable = (key: string) => {
    if (activeField === 'subject' && subjectInputRef.current) {
      const input = subjectInputRef.current
      const start = input.selectionStart ?? formData.subject.length
      const end = input.selectionEnd ?? formData.subject.length
      const newSubject = formData.subject.slice(0, start) + key + formData.subject.slice(end)
      setFormData((prev) => ({ ...prev, subject: newSubject }))
      requestAnimationFrame(() => {
        input.focus()
        const cursor = start + key.length
        input.setSelectionRange(cursor, cursor)
      })
    } else if (isUrlPlaceholder(key)) {
      // Insert as an actual <a href> so recipients get a clickable link
      // instead of raw placeholder text that only some email clients
      // auto-linkify.
      bodyEditorRef.current?.insertLink(key, key)
    } else {
      bodyEditorRef.current?.insertText(key)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Helper function to strip HTML and check if content is empty
    const stripHtml = (html: string) => {
      const temp = document.createElement('div')
      temp.innerHTML = html
      return temp.textContent || temp.innerText || ''
    }
    
    // Validate required fields
    if (!formData.name.trim()) {
      alert(t("errNameRequired"))
      return
    }
    
    if (!formData.subject.trim()) {
      alert(t("errSubjectRequired"))
      return
    }
    
    // Check if body has actual content (not just HTML tags)
    const bodyText = stripHtml(formData.body).trim()
    if (!bodyText) {
      alert(t("errBodyRequired"))
      return
    }

    // Sending only ever substitutes the placeholders this mail type
    // declares (see TEMPLATE_VARIABLES in Mail.service.ts) - anything else
    // typed in (e.g. copy-pasted {{assessment.name}} into a General
    // Announcement template) is left as literal, unreplaced text in the
    // sent email. Catch that here instead of finding out from a client.
    const extractPlaceholders = (text: string): string[] => {
      const matches = text.match(/\{\{\s*[\w.]+\s*\}\}/g) || []
      return matches.map((m) => `{{${m.replace(/[{}\s]/g, '')}}}`)
    }
    const supportedKeys = new Set(variables.map((v) => v.key))
    const usedPlaceholders = new Set([
      ...extractPlaceholders(formData.subject),
      ...extractPlaceholders(bodyText),
    ])
    const unsupported = Array.from(usedPlaceholders).filter((p) => !supportedKeys.has(p))
    if (unsupported.length > 0) {
      alert(
        t("errUnsupportedPlaceholders", {
          mailType: mailTypeLabel(formData.mailType, t),
          placeholders: unsupported.join(", "),
          supported: variables.map((v) => v.key).join(", ") || t("noneSupported"),
        })
      )
      return
    }

    // A URL-type placeholder (ends in .url/.link) that isn't inside an
    // href= attribute anywhere in the body will render as plain text in
    // the sent email - only some email clients auto-linkify a bare-looking
    // URL, which is exactly the bug a Felcra staff member hit. The
    // placeholder picker now inserts these as real links automatically,
    // but this still catches a manually-typed/pasted body that bypassed it.
    const usedUrlPlaceholders = Array.from(usedPlaceholders).filter(isUrlPlaceholder)
    const notClickable = usedUrlPlaceholders.filter((p) => {
      const bareKey = p.replace(/[{}]/g, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const hrefPattern = new RegExp(`href\\s*=\\s*["']\\s*\\{\\{\\s*${bareKey}\\s*\\}\\}`, 'i')
      return !hrefPattern.test(formData.body)
    })
    if (notClickable.length > 0) {
      const proceed = confirm(t("confirmNotClickable", { placeholders: notClickable.join(", ") }))
      if (!proceed) return
    }

    setIsSaving(true)

    try {
      // Ensure we send proper data structure with fallbacks
      const submitData = {
        ...formData,
        subject: formData.subject || 'Untitled',
        body: formData.body || '<p></p>',
        mailType: formData.mailType || 'SYSTEM_NOTIFICATION',
        sendTrigger: formData.sendTrigger || 'MANUAL',
        isActive: formData.isActive ?? true
      }

      console.log('Submitting mail data:', submitData)
      await onSubmit(submitData)
      onOpenChange(false)
    } catch (error) {
      console.error('Form submission error:', error)
      alert(t("saveFailedAlert"))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[525px] max-h-[85vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>
              {editingMail ? t("formEditTitle") : t("formAddTitle")}
            </DialogTitle>
            <DialogDescription>
              {editingMail ? t("formEditDesc") : t("formAddDesc")}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">{t("fieldName")}</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder={t("namePlaceholder")}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="subject">{t("fieldSubject")}</Label>
              <Input
                id="subject"
                ref={subjectInputRef}
                value={formData.subject}
                onChange={(e) =>
                  setFormData({ ...formData, subject: e.target.value })
                }
                onFocus={() => setActiveField('subject')}
                placeholder={t("subjectPlaceholder")}
                required
              />
            </div>

            {templateNote && (
              <Alert>
                <IconInfoCircle className="size-4" />
                <AlertDescription>{templateNoteText}</AlertDescription>
              </Alert>
            )}

            {variables.length > 0 && (
              <div className="grid gap-2">
                <Label>{t("placeholdersTitle")}</Label>
                <div className="rounded-md border divide-y">
                  {variables.map((variable) => (
                    <div
                      key={variable.key}
                      className="flex items-start gap-3 p-2.5"
                    >
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 shrink-0 font-mono text-xs"
                        onClick={() => handleInsertVariable(variable.key)}
                      >
                        {variable.key}
                      </Button>
                      <p className="text-xs text-muted-foreground pt-1">
                        {variableDescription(variable.key, variable.description)}
                      </p>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  {activeField === "subject" ? t("placeholdersHintSubject") : t("placeholdersHintBody")}
                </p>
              </div>
            )}

            <div className="grid gap-2">
              <Label htmlFor="body">{t("fieldBody")}</Label>
              <WysiwygEditor
                ref={bodyEditorRef}
                value={formData.body || ""}
                onChange={(value) =>
                  setFormData({ ...formData, body: value || "" })
                }
                onFocus={() => setActiveField('body')}
                placeholder={t("bodyPlaceholder")}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">


              <div className="grid gap-2">
                <Label htmlFor="sendTrigger">{t("fieldSendTrigger")}</Label>
                <Select
                  value={formData.sendTrigger}
                  onValueChange={(value) =>
                    setFormData({ ...formData, sendTrigger: value as any })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={t("selectSendTrigger")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MANUAL">{t("trigger_MANUAL")}</SelectItem>
                    <SelectItem value="RELATIVE_TO_ASSESSMENT_END">{t("trigger_RELATIVE_TO_ASSESSMENT_END")}</SelectItem>
                    <SelectItem value="RELATIVE_TO_ASSESSMENT_START">{t("trigger_RELATIVE_TO_ASSESSMENT_START")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="mailType">{t("fieldMailType")}</Label>
                <Select
                  value={formData.mailType}
                  onValueChange={(value) =>
                    setFormData({ ...formData, mailType: value as any })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={t("selectMailType")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ASSESSMENT_REMINDER">{t("mailType_ASSESSMENT_REMINDER")}</SelectItem>
                    <SelectItem value="PASSWORD_RESET">{t("mailType_PASSWORD_RESET")}</SelectItem>
                    <SelectItem value="WELCOME_STAFF">{t("mailType_WELCOME_STAFF")}</SelectItem>
                    <SelectItem value="GENERAL_ANNOUNCEMENT">{t("mailType_GENERAL_ANNOUNCEMENT")}</SelectItem>
                    <SelectItem value="SELF_ASSESSMENT_SUBMITTED">{t("mailType_SELF_ASSESSMENT_SUBMITTED")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2 w-full">
                <Label htmlFor="daysOffset">{t("fieldDaysOffset")}</Label>
                <Input
                  id="daysOffset"
                  type="number"
                  min={0}
                  value={formData.daysOffset || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, daysOffset: e.target.value ? Number(e.target.value) : undefined })
                  }
                  placeholder={t("daysOffsetPlaceholder")}
                />
              </div>
              <div className="flex items-center space-x-2 pt-5">
                <Switch
                  id="isActive"
                  checked={formData.isActive}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, isActive: checked })
                  }
                />
                <Label htmlFor="isActive">{t("fieldActive")}</Label>
              </div>
            </div>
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
              {isSaving ? tc("saving") : editingMail ? tc("update") : tc("create")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export type { MailFormData }
