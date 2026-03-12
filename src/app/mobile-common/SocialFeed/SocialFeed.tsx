"use client"

import { useState, useEffect, useMemo } from "react"
import { toast } from "sonner"
import { 
    Globe, Plus, Image, Video, MoreVertical, X, MapPin as MapPinIcon, 
    MessageCircle, Search, ThumbsUp, Trash2, Camera, User, 
    ChevronRight, ChevronLeft, Info, CheckCircle, MoreHorizontal, Smile
} from "lucide-react"
import { format } from "date-fns"
import { id } from "date-fns/locale"
import { Button } from "@/components/ui/button"
import { 
    getSocialFeed, 
    getStoriesFeed, 
    createSocialPost, 
    createStory, 
    recordStoryView 
} from "../../dashboard/social/actions"
import { MobilePostCard } from "./MobilePostCard"

interface SocialFeedProps {
    user: any;
    profile: any;
    type: 'STUDENT' | 'TEACHER';
    setPublicProfileModal: (modal: any) => void;
}

export function SocialFeed({ user, profile, type, setPublicProfileModal }: SocialFeedProps) {
    const [allActivities, setAllActivities] = useState<any[]>([])
    const [stories, setStories] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [isPostModalOpen, setIsPostModalOpen] = useState(false)
    const [postContent, setPostContent] = useState("")
    const [postImage, setPostImage] = useState<string | null>(null)
    const [postLocation, setPostLocation] = useState("")
    const [isPosting, setIsPosting] = useState(false)
    const [storyViewer, setStoryViewer] = useState<{ isOpen: boolean; activeUserIndex: number; activeSegmentIndex: number }>({
        isOpen: false,
        activeUserIndex: 0,
        activeSegmentIndex: 0
    })

    const initials = (profile?.user?.name || profile?.name || user?.name || "?")[0]
    const currentPhoto = profile?.user?.photo || profile?.photo

    useEffect(() => {
        fetchFeed()
    }, [])

    const fetchFeed = async () => {
        setLoading(true)
        try {
            const [feedData, storiesData] = await Promise.all([
                getSocialFeed(),
                getStoriesFeed()
            ])
            setAllActivities(feedData)
            setStories(storiesData)
        } catch (error) {
            console.error("Error fetching feed:", error)
            toast.error("Gagal memuat feed")
        } finally {
            setLoading(false)
        }
    }

    const groupedStories = useMemo(() => {
        const groups: { [key: string]: any } = {}
        stories.forEach(s => {
            const uid = s.teacherId || s.studentId
            if (!groups[uid]) {
                groups[uid] = {
                    stories: [],
                    source: s.teacher || s.student
                }
            }
            groups[uid].stories.push(s)
        })
        return Object.values(groups)
    }, [stories])

    const handleCreatePost = async (e?: any, postType: 'POST' | 'STORY' = 'POST') => {
        let imageToUpload = postImage
        if (e?.target?.files?.[0]) {
            const reader = new FileReader()
            reader.onload = async (event) => {
                const base64 = event.target?.result as string
                if (postType === 'STORY') {
                    const res = await createStory(base64)
                    if (res.success) {
                        toast.success("Cerita berhasil dibagikan")
                        fetchFeed()
                    } else {
                        toast.error(res.error || "Gagal membuat cerita")
                    }
                } else {
                    setPostImage(base64)
                }
            }
            reader.readAsDataURL(e.target.files[0])
            return
        }

        if (postType === 'POST') {
            if (!postContent.trim() && !postImage) return
            setIsPosting(true)
            const formData = new FormData()
            formData.append("content", postContent)
            if (postImage) formData.append("photoUrl", postImage)
            formData.append("location", postLocation)

            const res = await createSocialPost(formData)
            if (res.success) {
                toast.success("Postingan berhasil dibagikan")
                setPostContent("")
                setPostImage(null)
                setPostLocation("")
                setIsPostModalOpen(false)
                fetchFeed()
            } else {
                toast.error(res.error || "Gagal membuat postingan")
            }
            setIsPosting(false)
        }
    }

    const handleViewStory = (uIdx: number) => {
        const storyId = groupedStories[uIdx].stories[0].id
        recordStoryView(storyId)
        setStoryViewer({ isOpen: true, activeUserIndex: uIdx, activeSegmentIndex: 0 })
    }

    return (
        <div className="space-y-3 pb-24 mt-0 animate-in fade-in duration-500">
            {/* Create Post Bar */}
            <div className="bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full border border-gray-100 bg-gray-100 overflow-hidden shrink-0">
                        {currentPhoto ? <img src={currentPhoto} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center font-bold text-slate-500 text-sm">{initials}</div>}
                    </div>
                    <div className="flex-1">
                        <button onClick={() => setIsPostModalOpen(true)} className="w-full bg-white border border-gray-200 rounded-full h-10 px-4 text-sm text-slate-500 flex items-center cursor-pointer hover:bg-gray-50 transition-colors text-left font-medium">
                            Apa yang Anda pikirkan, {(profile?.user?.name || profile?.name || '').split(' ')[0]}?
                        </button>
                    </div>
                    <label className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center cursor-pointer hover:bg-gray-100 transition-colors">
                        <Image className="w-6 h-6 text-green-500" />
                        <input type="file" accept="image/*" className="hidden" onChange={(e) => handleCreatePost(e, 'POST')} />
                    </label>
                </div>
                <div className="flex items-center gap-1 mt-4 pt-3 border-t border-gray-100">
                    <button className="flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold text-slate-600 hover:bg-gray-100 rounded-lg transition-colors">
                        <Video className="w-5 h-5 text-rose-500" /> Siaran
                    </button>
                    <button className="flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold text-slate-600 hover:bg-gray-100 rounded-lg transition-colors">
                        <Image className="w-5 h-5 text-green-500" /> Foto
                    </button>
                    <button className="flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold text-slate-600 hover:bg-gray-100 rounded-lg transition-colors">
                        <Camera className="w-5 h-5 text-blue-500" /> Room
                    </button>
                </div>
            </div>

            {/* Stories Section */}
            <div className="bg-white py-3 shadow-sm overflow-hidden">
                <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none snap-x px-4 custom-scrollbar-hide">
                    {/* Create Story Card */}
                    <label className="min-w-[100px] w-[100px] h-[170px] relative overflow-hidden rounded-xl bg-gray-100 shrink-0 border border-gray-200 group cursor-pointer snap-start block shadow-sm">
                        <input type="file" accept="image/*" className="hidden" onChange={(e) => handleCreatePost(e, 'STORY')} />
                        {currentPhoto ? (
                            <img src={currentPhoto} className="w-full h-[120px] object-cover group-hover:scale-105 transition-transform" />
                        ) : (
                            <div className="w-full h-[120px] bg-slate-200 flex items-center justify-center text-slate-400 text-2xl font-black">{initials}</div>
                        )}
                        <div className="absolute bottom-0 left-0 right-0 h-[50px] bg-white flex flex-col items-center justify-end pb-2">
                            <div className="w-8 h-8 rounded-full bg-[#0866ff] border-[3px] border-white absolute -top-4 flex items-center justify-center text-white shadow-md">
                                <Plus className="w-5 h-5" />
                            </div>
                            <span className="text-[10px] font-bold text-slate-700 tracking-tight z-10">Buat cerita</span>
                        </div>
                    </label>

                    {/* Stories Groups */}
                    {groupedStories.map((group, uIdx) => (
                        <div 
                            key={uIdx} 
                            className="flex-shrink-0 w-[100px] h-[170px] relative rounded-xl overflow-hidden shadow-md active:scale-95 transition-all group cursor-pointer snap-start"
                            onClick={() => handleViewStory(uIdx)}
                        >
                            <img 
                                src={group.stories[0].photoUrl || "/placeholder-story.jpg"} 
                                className="w-full h-full object-cover brightness-[0.85] group-hover:scale-110 transition-transform duration-500" 
                                alt="Story"
                            />
                            <div className="absolute top-3 left-3 w-8 h-8 rounded-full border-2 border-[#0866ff] overflow-hidden bg-white p-0.5 z-10 shadow-lg"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setPublicProfileModal({ 
                                        isOpen: true, 
                                        id: group.stories[0].studentId || group.stories[0].teacherId, 
                                        type: group.stories[0].teacherId ? 'TEACHER' : 'STUDENT' 
                                    });
                                }}
                            >
                                {group.source?.user?.photo || group.source?.photo ? (
                                    <img src={group.source?.user?.photo || group.source?.photo} className="w-full h-full object-cover rounded-full" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-gray-100 font-bold text-[#0866ff] text-sm">
                                        {(group.source?.user?.name || group.source?.name || 'U')[0]}
                                    </div>
                                )}
                            </div>
                            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent"></div>
                            <p className="absolute bottom-3 left-3 right-3 text-[11px] font-bold text-white leading-tight drop-shadow-md">
                                {group.source?.user?.name || group.source?.name || 'User'}
                            </p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Posts Feed */}
            <div className="space-y-3 mt-1">
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-20 bg-white">
                        <div className="w-10 h-10 border-4 border-blue-100 border-t-blue-500 rounded-full animate-spin"></div>
                        <p className="mt-4 text-slate-500 font-medium italic">Memuat aktivitas...</p>
                    </div>
                ) : allActivities.length === 0 ? (
                    <div className="text-center py-20 bg-white">
                        <Globe className="w-16 h-16 mx-auto mb-4 text-gray-200" />
                        <p className="text-lg font-bold text-slate-800">Belum ada aktivitas.</p>
                        <p className="text-sm text-slate-500">Jadilah yang pertama membuat postingan!</p>
                    </div>
                ) : (
                    allActivities.map(post => {
                        const author = post.teacher || post.student;
                        const authorName = author?.user?.name || author?.name || "Anonim";
                        const authorPhoto = author?.user?.photo || author?.photo;
                        const authorRole = post.teacher ? post.teacher.jabatan?.name : (post.student ? `Siswa • NIS ${post.student.nis}` : 'Warga Sekolah');
                        
                        return (
                            <div key={post.id} className="bg-white shadow-sm overflow-hidden border-b border-gray-100">
                                {/* Post Header */}
                                <div className="p-3 flex items-center gap-2">
                                    <div 
                                        onClick={() => setPublicProfileModal({ isOpen: true, id: post.teacherId || post.studentId, type: post.teacherId ? 'TEACHER' : 'STUDENT' })}
                                        className="w-10 h-10 rounded-full border border-gray-100 bg-gray-100 overflow-hidden shrink-0 cursor-pointer active:scale-95 transition-transform"
                                    >
                                        {authorPhoto ? (
                                            <img src={authorPhoto} className="w-full h-full object-cover" alt={authorName} />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center font-bold text-slate-500 text-sm">{authorName[0]}</div>
                                        )}
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex items-center gap-1">
                                            <p 
                                                onClick={() => setPublicProfileModal({ isOpen: true, id: post.teacherId || post.studentId, type: post.teacherId ? 'TEACHER' : 'STUDENT' })}
                                                className="text-slate-900 font-bold text-[15px] leading-tight cursor-pointer hover:underline"
                                            >{authorName}</p>
                                            {post.taggedStudents?.length > 0 && (
                                                <p className="text-slate-600 text-[14px] font-normal leading-tight">
                                                    bersama <span className="font-bold text-slate-900">{post.taggedStudents[0].user.name}</span>
                                                    {post.taggedStudents.length > 1 && ` dan ${post.taggedStudents.length - 1} lainnya`}
                                                </p>
                                            )}
                                        </div>
                                        <div className="flex items-center text-[12px] text-slate-500 mt-0.5 font-normal">
                                            <span className="font-bold text-blue-600 mr-1">{authorRole}</span>
                                            <span className="mx-1">•</span>
                                            <span>{format(new Date(post.date || post.createdAt), "dd MMM HH:mm")}</span>
                                            <span className="mx-1">•</span>
                                            <Globe className="w-3 h-3" />
                                            {post.location && (
                                                <span className="flex items-center text-slate-500 ml-1.5"><MapPinIcon className="w-2.5 h-2.5 mr-0.5" /> {post.location}</span>
                                            )}
                                        </div>
                                    </div>
                                    <MoreHorizontal className="w-5 h-5 text-slate-400" />
                                </div>

                                {/* Post Caption */}
                                {post.caption && (
                                    <div className="px-3 pb-3">
                                        <p className="text-[15px] text-slate-900 leading-normal whitespace-pre-wrap">{post.caption}</p>
                                    </div>
                                )}

                                {/* Post Image */}
                                {post.photoUrl && (
                                    <div className="w-full bg-gray-50">
                                        <img src={post.photoUrl} className="w-full h-auto max-h-[600px] object-contain" alt="Post content" />
                                    </div>
                                )}

                                {/* Post Interactions Component */}
                                <MobilePostCard
                                    post={post}
                                    currentUserId={user.id}
                                    userName={user.name}
                                    onViewProfile={(id, type) => setPublicProfileModal({ isOpen: true, id, type })}
                                />
                            </div>
                        )
                    })
                )}
            </div>

            {/* Create Post Modal */}
            {isPostModalOpen && (
                <div className="fixed inset-0 z-[100] bg-white flex flex-col animate-in slide-in-from-bottom duration-300">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                        <div className="flex items-center gap-3">
                            <button onClick={() => setIsPostModalOpen(false)} className="p-1"><X className="w-6 h-6 text-slate-800" /></button>
                            <h3 className="font-bold text-lg text-slate-800">Buat Postingan</h3>
                        </div>
                        <Button 
                            onClick={() => handleCreatePost()} 
                            disabled={isPosting || (!postContent.trim() && !postImage)}
                            className="bg-[#0866ff] hover:bg-[#075ce4] text-white font-bold rounded-lg px-6"
                        >
                            {isPosting ? 'Mengirim...' : 'Posting'}
                        </Button>
                    </div>

                    <div className="p-4 flex gap-3">
                        <div className="w-12 h-12 rounded-full border border-gray-100 bg-gray-100 overflow-hidden shrink-0">
                            {currentPhoto ? <img src={currentPhoto} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center font-bold text-slate-500 text-sm">{initials}</div>}
                        </div>
                        <div className="flex-1 pt-1">
                            <p className="font-bold text-slate-900 leading-tight">{profile?.user?.name || profile?.name}</p>
                            <div className="flex items-center gap-1 mt-1">
                                <span className="bg-gray-100 text-slate-600 text-[11px] px-2 py-0.5 rounded-md font-bold flex items-center gap-1"><Globe className="w-3 h-3" /> Publik</span>
                                <span className="bg-gray-100 text-slate-600 text-[11px] px-2 py-0.5 rounded-md font-bold flex items-center gap-1">+ Album</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex-1 px-4 overflow-y-auto">
                        <textarea 
                            value={postContent}
                            onChange={(e) => setPostContent(e.target.value)}
                            placeholder={`Apa yang Anda pikirkan, ${(profile?.user?.name || profile?.name || '').split(' ')[0]}?`}
                            className="w-full h-40 border-none focus:ring-0 text-lg text-slate-800 placeholder-gray-400 font-medium p-0 resize-none"
                        ></textarea>

                        {postImage && (
                            <div className="relative mt-4 bg-gray-50 rounded-xl overflow-hidden group">
                                <img src={postImage} className="w-full h-auto max-h-80 object-contain rounded-xl" />
                                <button onClick={() => setPostImage(null)} className="absolute top-2 right-2 p-1.5 bg-black/60 text-white rounded-full"><X className="w-4 h-4" /></button>
                            </div>
                        )}
                        
                        <div className="mt-4 flex flex-col gap-2">
                            <input 
                                type="text"
                                value={postLocation}
                                onChange={(e) => setPostLocation(e.target.value)}
                                placeholder="Tambah lokasi..."
                                className="w-full bg-slate-50 border border-slate-100 rounded-xl h-11 px-4 text-sm font-medium focus:ring-1 focus:ring-blue-500 transition-all"
                            />
                        </div>
                    </div>

                    <div className="p-4 border-t border-gray-100 flex items-center justify-between">
                        <p className="text-sm font-bold text-slate-600">Tambah ke postingan Anda</p>
                        <div className="flex items-center gap-2">
                            <label className="p-2 text-green-500 hover:bg-green-50 rounded-full cursor-pointer transition-colors">
                                <Image className="w-6 h-6" />
                                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleCreatePost(e, 'POST')} />
                            </label>
                            <button className="p-2 text-blue-500 hover:bg-blue-50 rounded-full transition-colors"><User className="w-6 h-6" /></button>
                            <button className="p-2 text-rose-500 hover:bg-rose-50 rounded-full transition-colors"><MapPinIcon className="w-6 h-6" /></button>
                            <button className="p-2 text-orange-500 hover:bg-orange-50 rounded-full transition-colors"><Smile className="w-6 h-6" /></button>
                        </div>
                    </div>
                </div>
            )}

            {/* Story Viewer Drawer/Overlay */}
            {storyViewer.isOpen && (
                <div className="fixed inset-0 z-[200] bg-black flex flex-col">
                    {/* Story Content & Logic would go here */}
                    <div className="flex-1 relative flex items-center justify-center">
                        <img 
                            src={groupedStories[storyViewer.activeUserIndex].stories[storyViewer.activeSegmentIndex].photoUrl} 
                            className="w-full h-auto max-h-screen object-contain"
                        />
                        <button onClick={() => setStoryViewer({ ...storyViewer, isOpen: false })} className="absolute top-6 right-6 p-2 text-white bg-black/40 rounded-full"><X className="w-6 h-6" /></button>
                    </div>
                </div>
            )}
        </div>
    )
}
