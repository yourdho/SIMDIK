import { Metadata } from "next"
import "@/app/globals.css"
import { Providers } from "@/components/Providers"

import { getSchoolProfile } from "./dashboard/settings/actions"

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getSchoolProfile()
  const schoolName = profile?.name || "Sistem Informasi Sekolah"
  const logoUrl = profile?.logo || "/logo.png"

  return {
    title: {
      default: schoolName,
      template: `%s : ${schoolName}`,
    },
    description: `Sistem Informasi Manajemen Pendidikan ${schoolName}`,
    manifest: '/manifest.json', // Still keep this as a URL, or let Next.js handle it
    icons: {
      apple: logoUrl,
      icon: logoUrl,
    },
    appleWebApp: {
      capable: true,
      statusBarStyle: 'default',
      title: schoolName,
    },
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const profile = await getSchoolProfile()
  const schoolName = profile?.name || "Sistem Informasi Sekolah"
  const logoUrl = profile?.logo || "/logo.png"

  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <Providers schoolLogo={logoUrl} schoolName={schoolName}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
