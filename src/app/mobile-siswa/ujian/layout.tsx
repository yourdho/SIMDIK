import type { Metadata, Viewport } from 'next'

export const metadata: Metadata = {
    title: 'Portal Ujian Siswa',
    description: 'Sistem Ujian Online - Login dengan NIS dan password Anda'
}

export const viewport: Viewport = {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 1,
}

export default function UjianLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-900 overflow-x-hidden">
            {children}
        </div>
    )
}
