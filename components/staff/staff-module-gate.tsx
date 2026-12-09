"use client"

import type { ReactNode } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { IconLock } from "@tabler/icons-react"
import { useTranslations } from "next-intl"
import { useSettings, type AppSettings } from "@/hooks/use-settings"

type HideFlag = "hideTrainingFromStaff" | "hideCompetenciesFromStaff"

/**
 * Renders the staff page only when the admin has not hidden that module
 * (Admin > Settings > Display Preferences). Typing the URL directly then shows
 * a short notice instead of the page. Same idea as the My IDP lock.
 */
export function StaffModuleGate({ flag, children }: { flag: HideFlag; children: ReactNode }) {
  const t = useTranslations("Common")
  const { settings, isLoading } = useSettings()

  if (isLoading) return null
  if ((settings as AppSettings)[flag]) {
    return (
      <div className="space-y-4">
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <IconLock className="size-10 text-muted-foreground" />
            <div>
              <p className="font-medium">{t("moduleDisabledTitle")}</p>
              <p className="text-sm text-muted-foreground mt-1">{t("moduleDisabledDesc")}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }
  return <>{children}</>
}
