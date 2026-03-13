import { Metadata } from "next"
import "@/app/globals.css"
import { Providers } from "@/components/Providers"

import { getSchoolProfile } from "./dashboard/settings/actions"

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getSchoolProfile()
  const schoolName = profile?.name || "Sistem Informasi Sekolah"

  return {
    title: {
      default: schoolName,
      template: `%s : ${schoolName}`,
    },
    description: `Sistem Informasi Manajemen Pendidikan ${schoolName}`,
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const profile = await getSchoolProfile()
  const logoUrl = profile?.logo || "/logo.jpg"

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href={logoUrl} />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#6366f1" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content={profile?.name || "Sistem Informasi Sekolah"} />
        <link rel="apple-touch-icon" href={logoUrl} />
      </head>
      <body suppressHydrationWarning>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
