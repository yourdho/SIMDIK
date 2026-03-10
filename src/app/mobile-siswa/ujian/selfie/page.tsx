'use client'

import { useRef, useState, useCallback, useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function SelfiePage() {
    const router = useRouter()
    const videoRef = useRef<HTMLVideoElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const [stream, setStream] = useState<MediaStream | null>(null)
    const [capturedImage, setCapturedImage] = useState<string | null>(null)
    const [uploading, setUploading] = useState(false)
    const [error, setError] = useState('')
    const [cameraReady, setCameraReady] = useState(false)

    const startCamera = useCallback(async () => {
        try {
            const mediaStream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } }
            })
            setStream(mediaStream)
            if (videoRef.current) {
                videoRef.current.srcObject = mediaStream
                videoRef.current.onloadedmetadata = () => setCameraReady(true)
            }
        } catch {
            setError('Tidak dapat mengakses kamera. Pastikan izin kamera diaktifkan.')
        }
    }, [])

    useEffect(() => {
        startCamera()
        return () => { stream?.getTracks().forEach(t => t.stop()) }
    }, []) // eslint-disable-line

    const capture = () => {
        if (!videoRef.current || !canvasRef.current) return
        const ctx = canvasRef.current.getContext('2d')
        if (!ctx) return
        canvasRef.current.width = videoRef.current.videoWidth
        canvasRef.current.height = videoRef.current.videoHeight
        ctx.drawImage(videoRef.current, 0, 0)
        const dataUrl = canvasRef.current.toDataURL('image/jpeg', 0.8)
        setCapturedImage(dataUrl)
        stream?.getTracks().forEach(t => t.stop())
    }

    const retake = () => {
        setCapturedImage(null)
        setCameraReady(false)
        startCamera()
    }

    const skip = () => {
        // Skip selfie — store a placeholder so downstream code doesn't break
        sessionStorage.setItem('ujian_selfie_url', '')
        sessionStorage.setItem('ujian_selfie_skipped', 'true')
        router.push('/mobile-siswa/ujian/dashboard')
    }

    const submit = async () => {
        if (!capturedImage) return
        setUploading(true)
        setError('')
        try {
            // Convert base64 to blob
            const res = await fetch(capturedImage)
            const blob = await res.blob()
            const formData = new FormData()
            formData.append('file', new File([blob], `selfie-${Date.now()}.jpg`, { type: 'image/jpeg' }))

            const uploadRes = await fetch('/api/upload', { method: 'POST', body: formData })
            const uploadData = await uploadRes.json()

            if (uploadData.url) {
                // Store selfie URL in sessionStorage for use when entering exam
                sessionStorage.setItem('ujian_selfie_url', uploadData.url)
                router.push('/mobile-siswa/ujian/dashboard')
            } else {
                setError('Gagal mengunggah foto. Coba lagi.')
            }
        } catch {
            setError('Terjadi kesalahan saat mengunggah foto.')
        }
        setUploading(false)
    }

    return (
        <div className="min-h-screen flex flex-col items-center justify-center p-6">
            <div className="w-full max-w-sm">
                {/* Header */}
                <div className="text-center mb-8">
                    <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                    </div>
                    <h1 className="text-2xl font-black text-white">Verifikasi Identitas</h1>
                    <p className="text-white/60 text-sm mt-1">Ambil selfie untuk memverifikasi kehadiranmu</p>
                </div>

                {/* Camera / Preview */}
                <div className="relative rounded-3xl overflow-hidden border-4 border-white/20 shadow-2xl bg-black aspect-square mb-6">
                    {!capturedImage ? (
                        <>
                            <video
                                ref={videoRef}
                                autoPlay
                                playsInline
                                muted
                                className="w-full h-full object-cover mirror"
                                style={{ transform: 'scaleX(-1)' }}
                            />
                            {!cameraReady && (
                                <div className="absolute inset-0 flex items-center justify-center bg-black/80">
                                    <div className="text-center text-white">
                                        <div className="animate-spin w-8 h-8 border-2 border-white border-t-transparent rounded-full mx-auto mb-2" />
                                        <p className="text-sm">Memuat kamera...</p>
                                    </div>
                                </div>
                            )}
                            {/* Face guide overlay */}
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                <div className="w-52 h-52 rounded-full border-4 border-white/30 border-dashed" />
                            </div>
                        </>
                    ) : (
                        <img src={capturedImage} alt="Selfie" className="w-full h-full object-cover" style={{ transform: 'scaleX(-1)' }} />
                    )}
                </div>
                <canvas ref={canvasRef} className="hidden" />

                {error && (
                    <div className="mb-4 bg-red-500/20 border border-red-400/30 rounded-xl px-4 py-3 text-red-200 text-sm text-center">
                        {error}
                    </div>
                )}

                {/* Actions */}
                {!capturedImage ? (
                    <button
                        onClick={capture}
                        disabled={!cameraReady}
                        className="w-full h-16 rounded-2xl bg-white text-indigo-900 font-black text-lg shadow-xl hover:bg-white/90 active:scale-95 transition-all disabled:opacity-40 flex items-center justify-center gap-3"
                    >
                        <div className="w-6 h-6 rounded-full border-4 border-indigo-900" />
                        Ambil Foto
                    </button>
                ) : (
                    <div className="flex gap-3">
                        <button
                            onClick={retake}
                            className="flex-1 h-14 rounded-2xl bg-white/10 border border-white/20 text-white font-bold hover:bg-white/20 active:scale-95 transition-all"
                        >
                            Ulangi
                        </button>
                        <button
                            onClick={submit}
                            disabled={uploading}
                            className="flex-[2] h-14 rounded-2xl bg-white text-indigo-900 font-black text-base shadow-xl hover:bg-white/90 active:scale-95 transition-all disabled:opacity-60"
                        >
                            {uploading ? (
                                <span className="flex items-center justify-center gap-2">
                                    <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                                    Menyimpan...
                                </span>
                            ) : 'Lanjutkan →'}
                        </button>
                    </div>
                )}

                {/* Skip option when camera is not available */}
                {error && (
                    <button
                        onClick={skip}
                        className="w-full h-12 mt-3 rounded-2xl bg-white/5 border border-white/15 text-white/60 font-bold text-sm hover:bg-white/10 hover:text-white/80 active:scale-95 transition-all"
                    >
                        Lewati Verifikasi →
                    </button>
                )}

                <p className="text-center text-white/30 text-xs mt-5">
                    Foto ini digunakan untuk verifikasi kehadiranmu dalam ujian
                </p>
            </div>
        </div>
    )
}
