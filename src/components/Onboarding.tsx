"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { X, ChevronRight, School, CreditCard, LayoutDashboard, Bell, ArrowRight } from "lucide-react"
import { cn } from "@/lib/utils"

interface OnboardingProps {
    schoolName?: string
    schoolLogo?: string
}

export function Onboarding({ schoolName, schoolLogo }: OnboardingProps) {
    const [isVisible, setIsVisible] = useState(false)
    const [currentStep, setCurrentStep] = useState(0)

    useEffect(() => {
        // Only show once per user
        const hasSeenOnboarding = localStorage.getItem("hasSeenOnboarding")
        const isMobile = /android|iphone|ipad|ipod/i.test(navigator.userAgent)
        
        if (!hasSeenOnboarding && isMobile) {
            setIsVisible(true)
        }
    }, [])

    const handleComplete = () => {
        localStorage.setItem("hasSeenOnboarding", "true")
        setIsVisible(false)
    }

    const steps = [
        {
            title: `Selamat Datang di ${schoolName || "Cahaya Qolbu"}`,
            description: "Sistem Informasi Sekolah terintegrasi untuk memudahkan kegiatan akademik dan keuangan Anda.",
            image: schoolLogo || "/logo.png",
            color: "bg-indigo-50"
        },
        {
            title: "Pantau Akademik",
            description: "Akses jadwal pelajaran, absensi, hingga raport siswa secara real-time langsung dari smartphone Anda.",
            image: "/onboarding/academic.png",
            color: "bg-blue-50"
        },
        {
            title: "Pembayaran Digital",
            description: "Lakukan pembayaran SPP dan iuran lainnya dengan mudah melalui berbagai metode pembayaran digital.",
            image: "/onboarding/finance.png",
            color: "bg-emerald-50"
        },
        {
            title: "Notifikasi Instan",
            description: "Dapatkan informasi penting dan pengumuman sekolah langsung melalui notifikasi di perangkat Anda.",
            icon: <Bell className="w-12 h-12 text-orange-600" />,
            color: "bg-orange-50"
        }
    ]

    if (!isVisible) return null

    return (
        <div className="fixed inset-0 z-[200] bg-white flex flex-col animate-in fade-in duration-500 overflow-hidden">
            {/* Skip Button */}
            <div className="absolute top-6 right-6 z-20">
                <Button variant="ghost" onClick={handleComplete} className="text-slate-400 font-bold hover:bg-slate-100/50">
                    Lewati
                </Button>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center relative overflow-hidden">
                {/* Background Decor */}
                <div className={cn(
                    "absolute -top-24 -left-24 w-64 h-64 rounded-full blur-3xl opacity-20 transition-colors duration-700",
                    steps[currentStep].color
                )} />

                {/* Visual Area */}
                <div className="relative w-full max-w-xs flex items-center justify-center mb-12">
                    <div className="relative z-10 w-64 h-64 flex items-center justify-center transition-all duration-500 transform hover:scale-105">
                        {steps[currentStep].image ? (
                            <img 
                                src={steps[currentStep].image} 
                                alt="Onboarding" 
                                className="w-full h-full object-contain mix-blend-multiply drop-shadow-2xl" 
                            />
                        ) : (
                            <div className={cn("p-10 rounded-[3rem] shadow-2xl shadow-slate-200 border border-slate-100 bg-white", steps[currentStep].color)}>
                                {steps[currentStep].icon}
                            </div>
                        )}
                    </div>
                </div>

                {/* Content Area */}
                <div className="max-w-sm space-y-4 relative z-10">
                    <h2 className="text-3xl font-black text-slate-900 leading-tight">
                        {steps[currentStep].title}
                    </h2>
                    <p className="text-slate-500 text-lg leading-relaxed font-semibold">
                        {steps[currentStep].description}
                    </p>
                </div>
            </div>

            {/* Footer Area */}
            <div className="p-8 pb-12 bg-white flex flex-col gap-6">
                {/* Progress Indicators */}
                <div className="flex justify-center gap-2">
                    {steps.map((_, i) => (
                        <div 
                            key={i} 
                            className={cn(
                                "h-1.5 transition-all duration-300 rounded-full",
                                currentStep === i ? "w-8 bg-indigo-600" : "w-1.5 bg-slate-200"
                            )} 
                        />
                    ))}
                </div>

                {/* Navigation */}
                {currentStep < steps.length - 1 ? (
                    <Button 
                        size="lg"
                        onClick={() => setCurrentStep(prev => prev + 1)}
                        className="w-full rounded-2xl h-14 bg-indigo-600 hover:bg-indigo-700 text-lg font-bold shadow-xl shadow-indigo-100 flex items-center justify-center gap-2 group transition-all"
                    >
                        Lanjutkan <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </Button>
                ) : (
                    <Button 
                        size="lg"
                        onClick={handleComplete}
                        className="w-full rounded-2xl h-14 bg-indigo-600 hover:bg-indigo-700 text-lg font-bold shadow-xl shadow-indigo-100 flex items-center justify-center gap-2 group transition-all"
                    >
                        Mulai Sekarang <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </Button>
                )}
            </div>
        </div>
    )
}
