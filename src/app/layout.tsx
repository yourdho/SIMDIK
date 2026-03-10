import { Metadata } from "next"
import "@/app/globals.css"
import { Providers } from "@/components/Providers"

import { getSchoolProfile } from "./dashboard/settings/actions"

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getSchoolProfile()
  const schoolName = profile?.name || "SIMDIK Al-Hawari"
  
  return {
    title: {
      default: schoolName,
      template: `%s : ${schoolName}`,
    },
    description: `Sistem Informasi Manajemen Pendidikan ${schoolName}`,
  }
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/logo.jpg" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#6366f1" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="App Al-Hawari" />
        <link rel="apple-touch-icon" href="/logo.jpg" />
      </head>
      <body suppressHydrationWarning>
        <Providers>
            {children}
        </Providers>
      </body>
    </html>
  );
}
