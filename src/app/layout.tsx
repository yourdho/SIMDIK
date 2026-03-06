"use client"
import "@/app/globals.css"
import { SessionProvider } from "next-auth/react"

import { Toaster } from "sonner"
import { PWAInstallPrompt } from "@/components/PWAInstallPrompt"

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
        <SessionProvider>
          {children}
          <PWAInstallPrompt />
          <Toaster position="top-center" richColors />
        </SessionProvider>
      </body>
    </html>
  );
}
