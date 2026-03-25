"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { X, Download, Share, PlusSquare } from "lucide-react"
import { cn } from "@/lib/utils"

export function PWAInstallPrompt({ logo, name }: { logo?: string, name?: string }) {
    const [installPrompt, setInstallPrompt] = useState<any>(null)
    const [isIOS, setIsIOS] = useState(false)
    const [isStandalone, setIsStandalone] = useState(false)
    const [isVisible, setIsVisible] = useState(false)

    useEffect(() => {
        // Detect if mobile
        const userAgent = window.navigator.userAgent.toLowerCase()
        const isDeviceMobile = /android|webos|iphone|ipad|ipod|blackberry|windows phone/i.test(userAgent)

        // Detect if already installed
        const isAppStandalone = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone
        setIsStandalone(isAppStandalone)

        // Detect iOS
        const isApple = /iphone|ipad|ipod/.test(userAgent)
        setIsIOS(isApple)

        // Android / Chrome / Edge Install Prompt logic
        const handleBeforeInstallPrompt = (e: any) => {
            e.preventDefault()
            setInstallPrompt(e)
            // Only show if mobile and not standalone
            if (isDeviceMobile && !isAppStandalone) {
                setIsVisible(true)
            }
        }

        window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)

        // If iOS and not standalone AND mobile, show prompt after a delay
        if (isApple && !isAppStandalone && isDeviceMobile) {
            const timer = setTimeout(() => {
                setIsVisible(true)
            }, 3000)
            return () => clearTimeout(timer)
        }

        return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    }, [])

    const handleInstallClick = async () => {
        if (!installPrompt) return

        installPrompt.prompt()
        const { outcome } = await installPrompt.userChoice
        if (outcome === 'accepted') {
            setInstallPrompt(null)
            setIsVisible(false)
        }
    }

    if (isStandalone || !isVisible) return null

    return (
        <div className="fixed bottom-6 left-0 right-0 z-[100] px-4 animate-in slide-in-from-bottom-10 duration-500">
            <div className="max-w-md mx-auto bg-white/95 backdrop-blur-md rounded-3xl shadow-[0_20px_50px_-15px_rgba(0,0,0,0.15)] border border-primary/10 overflow-hidden relative">
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsVisible(false)}
                    className="absolute top-2 right-2 h-7 w-7 rounded-full text-muted-foreground hover:bg-slate-100"
                >
                    <X size={14} />
                </Button>

                <div className="p-5 flex gap-4 items-center">
                    <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0 border border-primary/5">
                        <img src={logo || "/logo.png"} alt="Logo" className="h-10 w-10 rounded-lg object-contain" />
                    </div>

                    <div className="flex-1 min-w-0 pr-4">
                        <h4 className="font-bold text-slate-900 text-sm">Instal {name || "Sistem Informasi Sekolah"}</h4>
                        <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
                            {isIOS
                                ? "Klik tombol 'Share' lalu pilih 'Add to Home Screen' untuk memasang di layar HP Anda."
                                : "Pasang di smartphone Anda untuk akses lebih cepat dan notifikasi langsung."
                            }
                        </p>
                    </div>
                </div>

                <div className="px-5 pb-5 flex gap-2">
                    {isIOS ? (
                        <div className="w-full flex items-center justify-center gap-4 py-2 bg-indigo-50/50 rounded-2xl border border-indigo-100/50">
                            <div className="flex flex-col items-center gap-1">
                                <Share className="text-indigo-600 h-5 w-5" />
                                <span className="text-[9px] font-black uppercase text-indigo-400">Pilih Share</span>
                            </div>
                            <div className="h-4 w-px bg-indigo-200" />
                            <div className="flex flex-col items-center gap-1">
                                <PlusSquare className="text-indigo-600 h-5 w-5" />
                                <span className="text-[9px] font-black uppercase text-indigo-400">Add to Home</span>
                            </div>
                        </div>
                    ) : (
                        <Button
                            onClick={handleInstallClick}
                            className="w-full rounded-2xl h-11 font-bold bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-100 gap-2"
                        >
                            <Download size={16} /> Instal Sekarang
                        </Button>
                    )}
                </div>
            </div>
        </div>
    )
}
