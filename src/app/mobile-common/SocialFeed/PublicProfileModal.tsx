"use client"

import { useState, useEffect } from "react"
import { ChevronLeft, Search, MoreVertical, CheckCircle, Briefcase, MapPin, Home, GraduationCap, Info, MessageCircle, Plus, Users, Clock, Camera } from "lucide-react"
import { format } from "date-fns"
import { toast } from "sonner"
import { fetchPublicProfile as getPublicProfile } from "../../mobile-siswa/actions"
import { toggleFollow } from "../../dashboard/social/actions"

interface PublicProfileModalProps {
    isOpen: boolean
    id: string
    type: 'STUDENT' | 'TEACHER'
    onClose: () => void
    currentUser: any
}

export function PublicProfileModal({ isOpen, id, type, onClose, currentUser }: PublicProfileModalProps) {
    const [loading, setLoading] = useState(true)
    const [profileData, setProfileData] = useState<any>(null)
    const [activeTab, setActiveTab] = useState('Diskusi')

    useEffect(() => {
        if (isOpen && id) {
            loadProfile()
        }
    }, [isOpen, id, type])

    const loadProfile = async () => {
        setLoading(true)
        const res = await getPublicProfile(id, type)
        if (res.success) {
            setProfileData(res)
        } else {
            toast.error(res.error || "Gagal memuat profil")
            onClose()
        }
        setLoading(false)
    }

    const handleToggleFollow = async () => {
        if (!profileData?.profile?.userId && !profileData?.profile?.user?.id) return
        
        const targetUserId = profileData.profile.userId || profileData.profile.user.id
        const res = await toggleFollow(targetUserId)
        
        if (res.success) {
            setProfileData((prev: any) => ({
                ...prev,
                isFollowing: res.isFollowing,
                profile: {
                    ...prev.profile,
                    _count: {
                        ...prev.profile._count,
                        followers: (prev.profile._count.followers || 0) + (res.isFollowing ? 1 : -1)
                    }
                }
            }))
            toast.success(res.isFollowing ? "Berhasil mengikuti" : "Batal mengikuti")
        } else {
            toast.error(res.error || "Gagal mengubah status ikuti")
        }
    }

    if (!isOpen) return null

    const formatDate = (d: Date | string) => {
        try {
            return new Date(d).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
        } catch {
            return '-'
        }
    }

    return (
        <div className="fixed inset-0 z-[130] bg-[#f0f2f5] animate-in slide-in-from-right duration-500 flex flex-col overflow-y-auto no-scrollbar pb-20">
            {/* Header bar */}
            <div className="sticky top-0 z-50 bg-white border-b border-gray-100 flex items-center justify-between px-2 py-3">
                <div className="flex items-center">
                    <button
                        onClick={onClose}
                        className="p-2 text-slate-700 active:scale-90"
                    >
                        <ChevronLeft className="w-7 h-7" />
                    </button>
                    <span className="text-xl font-bold text-slate-800 ml-1">
                        {loading ? 'Memuat...' : (profileData?.profile?.user?.name || profileData?.profile?.name || 'Profil')}
                    </span>
                </div>
                <div className="flex items-center gap-1">
                    <button className="p-2 text-slate-700 active:scale-90"><Search className="w-6 h-6" /></button>
                    <MoreVertical className="w-6 h-6 text-slate-700 p-1" />
                </div>
            </div>

            {loading ? (
                <div className="flex-1 flex items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                </div>
            ) : (
                <div className="bg-white">
                    {/* Cover Photo */}
                    <div className="relative h-56 bg-slate-200 overflow-hidden">
                        {profileData?.profile?.coverPhoto ? (
                            <img src={profileData.profile.coverPhoto} className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full bg-gradient-to-r from-indigo-500 to-purple-600"></div>
                        )}
                    </div>

                    {/* Profile Info Section */}
                    <div className="px-4 pb-4 -mt-12 relative flex flex-col">
                        <div className="w-40 h-40 rounded-full p-1 bg-white shadow-sm self-start">
                            <div className="w-full h-full rounded-full overflow-hidden border-2 border-slate-100 bg-slate-100 shadow-inner">
                                {profileData?.profile?.user?.photo || profileData?.profile?.photo ? (
                                    <img src={profileData?.profile?.user?.photo || profileData?.profile?.photo} className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400 font-bold text-5xl">
                                        {(profileData?.profile?.user?.name || profileData?.profile?.name || '?')[0]}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="mt-3">
                            <h2 className="text-2xl font-black text-slate-900 flex items-center gap-1.5">
                                {profileData?.profile?.user?.name || profileData?.profile?.name}
                                {profileData?.type === 'TEACHER' && <CheckCircle className="w-5 h-5 text-blue-500 fill-blue-500" />}
                            </h2>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[15px] text-slate-600">
                                <span className="font-bold text-slate-900">{profileData?.profile?._count?.followers || 0} <span className="text-slate-500 font-normal">pengikut</span></span>
                                <span className="w-1 h-1 rounded-full bg-slate-400"></span>
                                <span className="font-bold text-slate-900">{profileData?.profile?._count?.following || 0} <span className="text-slate-500 font-normal">diikuti</span></span>
                                <span className="w-1 h-1 rounded-full bg-slate-400"></span>
                                <span className="font-bold text-slate-900">{profileData?.profile?._count?.activities || 0} <span className="text-slate-500 font-normal">postingan</span></span>
                            </div>

                            <div className="mt-4 space-y-2.5 text-[15px] text-slate-700">
                                {profileData?.type === 'STUDENT' ? (
                                    <div className="flex items-center gap-2">
                                        <Briefcase className="w-4 h-4 text-slate-500" />
                                        <span>Siswa di Kelas <span className="font-bold">{profileData?.profile?.rombel?.Renamedclass?.name || profileData?.profile?.rombel?.name || '-'}</span></span>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-2">
                                        <Briefcase className="w-4 h-4 text-slate-500" />
                                        <span>Staff Pengajar - <span className="font-bold">{profileData?.profile?.jabatan?.name || 'Guru'}</span></span>
                                    </div>
                                )}
                                <div className="flex items-center gap-2">
                                    <MapPin className="w-4 h-4 text-slate-500" />
                                    <span>Asal <span className="font-bold">{profileData?.profile?.pob || 'Indonesia'}</span></span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Home className="w-4 h-4 text-slate-500" />
                                    <span>Tinggal di <span className="font-bold">{profileData?.profile?.address || 'Lokasi Dirahasiakan'}</span></span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <GraduationCap className="w-4 h-4 text-slate-500" />
                                    <span>Sekolah di <span className="font-bold">SapaTeman Academy</span></span>
                                </div>
                                {(profileData?.profile?.user?.bio || profileData?.profile?.bio) && (
                                    <div className="flex items-start gap-2 pt-2 italic text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-100">
                                        <Info className="w-4 h-4 mt-1 shrink-0 text-blue-500" />
                                        <span>"{profileData?.profile?.user?.bio || profileData?.profile?.bio}"</span>
                                    </div>
                                )}
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-2 mt-6">
                                <button 
                                    onClick={handleToggleFollow}
                                    className={`flex-1 h-10 rounded-lg font-bold flex items-center justify-center gap-2 transition-all active:scale-95 ${
                                        profileData?.isFollowing 
                                        ? 'bg-gray-100 text-slate-700' 
                                        : 'bg-[#0866ff] text-white'
                                    }`}
                                >
                                    {profileData?.isFollowing ? (
                                        <> <CheckCircle className="w-5 h-5" /> Mengikuti</>
                                    ) : (
                                        <> <Plus className="w-5 h-5 fill-white" /> Ikuti</>
                                    )}
                                </button>
                                <button 
                                    onClick={() => toast.info(`Fitur Chat Diskusi segera hadir!`)}
                                    className="flex-1 h-10 rounded-lg font-bold flex items-center justify-center gap-2 bg-gray-100 text-slate-700 active:scale-95 transition-all"
                                >
                                    <MessageCircle className="w-5 h-5" /> Diskusi
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Tabs Bar */}
                    <div className="flex border-t border-gray-100 mt-2">
                        {['Diskusi', 'Tentang', 'Foto', 'Lainnya'].map((t) => (
                            <button 
                                key={t} 
                                onClick={() => setActiveTab(t)}
                                className={`flex-1 py-3 text-sm font-bold border-b-2 transition-all ${activeTab === t ? 'border-[#0866ff] text-[#0866ff]' : 'border-transparent text-slate-500'}`}
                            >
                                {t}
                            </button>
                        ))}
                    </div>

                    {/* Tab Content */}
                    <div className="p-4 bg-white mt-1">
                        {activeTab === 'Diskusi' && (
                            <div className="space-y-4">
                                <h3 className="font-bold text-slate-900 text-lg">Detail Konten</h3>
                                <div className="space-y-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center"><MapPin className="w-5 h-5 text-slate-500" /></div>
                                        <div><p className="text-[15px] font-bold text-slate-800">Dari {profileData?.profile?.pob || 'Indonesia'}</p></div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center"><Home className="w-5 h-5 text-slate-500" /></div>
                                        <div><p className="text-[15px] font-bold text-slate-800">Tinggal di {profileData?.profile?.address || 'Lokasi Dirahasiakan'}</p></div>
                                    </div>
                                    {profileData?.profile?.dob && (
                                        <div className="flex items-center gap-3">
                                            <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center"><Clock className="w-5 h-5 text-slate-500" /></div>
                                            <div><p className="text-[15px] font-bold text-slate-800">{formatDate(profileData.profile.dob)}</p></div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                        {activeTab === 'Tentang' && (
                            <div className="space-y-4">
                                <h3 className="font-bold text-slate-900 text-lg">Tentang {profileData?.profile?.user?.name}</h3>
                                <p className="text-slate-600 leading-relaxed">
                                    {profileData?.profile?.user?.bio || "Belum ada informasi biografi yang ditambahkan."}
                                </p>
                            </div>
                        )}
                        {activeTab === 'Foto' && (
                            <div className="grid grid-cols-3 gap-1">
                                <div className="aspect-square bg-slate-100 rounded animate-pulse"></div>
                                <div className="aspect-square bg-slate-100 rounded animate-pulse"></div>
                                <div className="aspect-square bg-slate-100 rounded animate-pulse"></div>
                                <p className="col-span-3 text-center text-sm text-slate-400 mt-2 italic">Belum ada foto galeri.</p>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
