'use client'

import { useRef, useState, useCallback, useEffect } from 'react'

interface CameraCaptureProps {
    isOpen: boolean;
    onClose: () => void;
    onCapture: (photoUrl: string) => void;
    title: string;
}

export default function CameraCapture({ isOpen, onClose, onCapture, title }: CameraCaptureProps) {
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
        if (isOpen) {
            startCamera()
        } else {
            // Cleanup on close
            stream?.getTracks().forEach(t => t.stop())
            setStream(null)
            setCapturedImage(null)
            setCameraReady(false)
            setError('')
        }
        return () => { stream?.getTracks().forEach(t => t.stop()) }
    }, [isOpen]) // eslint-disable-line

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
                onCapture(uploadData.url)
            } else {
                setError('Gagal mengunggah foto. Coba lagi.')
            }
        } catch {
            setError('Terjadi kesalahan saat mengunggah foto.')
        }
        setUploading(false)
    }

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center p-6 bg-indigo-950/95 backdrop-blur-md pb-safe">
            <button 
                onClick={onClose}
                className="absolute top-safe right-5 w-10 h-10 bg-white/10 rounded-full flex items-center justify-center text-white/80"
                style={{ top: 'calc(env(safe-area-inset-top, 0) + 1.25rem)' }}
            >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>

            <div className="w-full max-w-sm">
                {/* Header */}
                <div className="text-center mb-6">
                    <h1 className="text-2xl font-black text-white">{title}</h1>
                    <p className="text-white/60 text-sm mt-1">Wajib selfie untuk verifikasi absensi</p>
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
                            {!cameraReady && !error && (
                                <div className="absolute inset-0 flex items-center justify-center bg-black/80">
                                    <div className="text-center text-white">
                                        <div className="animate-spin w-8 h-8 border-2 border-white border-t-transparent rounded-full mx-auto mb-2" />
                                        <p className="text-sm">Memuat kamera...</p>
                                    </div>
                                </div>
                            )}
                            {/* Face guide overlay */}
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                <div className="w-52 h-52 rounded-full border-4 border-emerald-400/50 border-dashed animate-pulse" />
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
                        className="w-full h-16 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 text-white font-black text-lg shadow-[0_0_20px_rgba(52,211,153,0.3)] hover:opacity-90 active:scale-95 transition-all disabled:opacity-40 flex items-center justify-center gap-3"
                    >
                        <div className="w-6 h-6 rounded-full border-4 border-white flex-shrink-0" />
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
                            className="flex-[2] h-14 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 text-white font-black text-base shadow-xl hover:opacity-90 active:scale-95 transition-all disabled:opacity-60"
                        >
                            {uploading ? (
                                <span className="flex items-center justify-center gap-2">
                                    <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                                    Menyimpan...
                                </span>
                            ) : 'Kirim Absen →'}
                        </button>
                    </div>
                )}
            </div>
        </div>
    )
}
