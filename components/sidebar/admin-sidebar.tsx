"use client"

import * as React from "react"
import {
  IconUsers,
  IconDashboard,
  IconTarget,
  IconSchool,
  IconClipboardList,
  IconChartBar,
  IconBuilding,
  IconCertificate,
  IconHistory,
} from "@tabler/icons-react"
import Image from "next/image"
import { NavMain } from "@/components/nav/nav-main"
import { NavUser } from "@/components/nav/nav-admin"
import { useAuth } from "@/providers/auth-provider"
import { settingAPI } from "@/lib/api"
import { useTranslations } from "next-intl"
import { useFeatureFlags } from "@/hooks/use-feature-flags"
import { useSettings } from "@/hooks/use-settings"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

export function AdminSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user } = useAuth()
  const t = useTranslations('AdminSidebar')
  const [logoPath, setLogoPath] = React.useState<string | null>(null)
  const { flags: featureFlags } = useFeatureFlags()
  const { settings: appSettings } = useSettings()

  const navMainItems = [
    {
      title: t('dashboard'),
      url: "/admin/dashboard",
      icon: IconDashboard,
    },
    {
      title: t('organization'),
      url: "#",
      icon: IconBuilding,
      items: [
        { title: t('unitTypes'), url: "/admin/unittype" },
        { title: t('units'), url: "/admin/units" },
        { title: t('grades'), url: "/admin/grades" },
        { title: t('positionCategories'), url: "/admin/position-category" },
        { title: t('positions'), url: "/admin/positions" },
        ...(featureFlags.zonNegeri ? [
          { title: t('zones'), url: "/admin/zon" },
          { title: t('negeri'), url: "/admin/negeri" },
        ] : []),
        ...(featureFlags.modulFungsi ? [
          { title: t('modulFungsi'), url: "/admin/modul" },
        ] : []),
      ],
    },
    {
      title: t('staffDevelopment'),
      url: "#",
      icon: IconUsers,
      items: [
        { title: t('staffManagement'), url: "/admin/staff" },
        { title: t('assessors'), url: "/admin/assessors" },
        { title: t('organizationChart'), url: "/admin/assessors/organization-chart" },
      ],
    },
    {
      title: t('competency'),
      url: "#",
      icon: IconTarget,
      items: [
        { title: t('levels'), url: "/admin/levels" },
        { title: t('clusters'), url: "/admin/clusters" },
        { title: t('competencies'), url: "/admin/competencies" },
        { title: t('competencyMapping'), url: "/admin/position-competencies" },
        { title: t('mappingTemplate'), url: "/admin/mapping-template" },
      ],
    },
    {
      title: t('training'),
      url: "#",
      icon: IconSchool,
      items: [
        { title: t('trainingPrograms'), url: "/admin/trainings" },
        { title: t('trainingMapping'), url: "/admin/training-competencies" },
      ],
    },
    {
      title: t('assessment'),
      url: "#",
      icon: IconClipboardList,
      items: [
        { title: t('assessments'), url: "/admin/assessments" },
      ],
    },
    {
      title: t('reportsAnalytics'),
      url: "#",
      icon: IconChartBar,
      items: [
        { title: t('executiveSummary'), url: "/admin/analytics/executive-summary" },
        { title: t('idp'), url: "/admin/idp" },
        { title: t('reportAnalytics'), url: "/admin/analytics" },
        { title: t('competencyGapByGrade'), url: "/admin/analytics/competency-gap-by-grade" },
        { title: t('trainingDemand'), url: "/admin/analytics/training-demand" },
        { title: t('comparisons'), url: "/admin/analytics/comparisons" },
        ...(appSettings.officerReportEnabled ? [{ title: t('officerReport'), url: "/admin/analytics/officer-report" }] : []),
      ],
    },
    {
      title: t('system'),
      url: "#",
      icon: IconHistory,
      items: [
        { title: t('auditLog'), url: "/admin/audit-log" },
        { title: t('mailQueue'), url: "/admin/mail-queue" },
        { title: t('masterImport'), url: "/admin/download?tab=dataManagement" },
      ],
    },
  ]

  // Fetch logo from settings on component mount
  React.useEffect(() => {
    const fetchLogo = async () => {
      try {
        const settings = await settingAPI.getAll();
        if (settings && settings.length > 0 && settings[0].logoPath) {
          setLogoPath(settings[0].logoPath);
        }
      } catch (error) {
        console.warn('Failed to fetch logo, using default');
      }
    };

    fetchLogo();
  }, []);

  const userData = {
    name: user?.name || "Admin User",
    email: user?.email || "admin@tnapro.com",
    avatar: user?.image || '/male-avatar.svg',
  }

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          {logoPath ? (
            <div className="h-12 w-auto max-w-[180px] shrink-0 mx-auto">
              <Image
                src={logoPath}
                alt="Company Logo"
                width={180}
                height={48}
                className="h-full w-auto object-contain"
              />
            </div>
          ) : (
            <IconCertificate />
          )}
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navMainItems} />
        
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={userData} />
      </SidebarFooter>
    </Sidebar>
  )
}
