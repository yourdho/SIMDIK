"use client"

import { useState, useRef } from "react"
import { toast } from "sonner"
import { Globe, Heart, MessageSquare, Share2, ThumbsUp, MapPin, MoreHorizontal, CheckCircle } from "lucide-react"
import { format, formatDistanceToNow } from "date-fns"
import { id } from "date-fns/locale"
import { Button } from "@/components/ui/button"
import { toggleLike, addComment, getComments } from "../../dashboard/social/actions"

export function MobilePostCard({ post, currentUserId, userName, onViewProfile }: {
    post: any;
    currentUserId: string;
    userName: string,
    onViewProfile: (id: string, type: 'STUDENT' | 'TEACHER') => void
}) {
    const isLikedInitial = post.likes?.some((l: any) => l.userId === currentUserId) ?? false
    const [liked, setLiked] = useState(isLikedInitial)
    const [likeCount, setLikeCount] = useState<number>(post._count?.likes ?? 0)
    const [commentCount, setCommentCount] = useState<number>(post._count?.comments ?? 0)
    const [comments, setComments] = useState<any[]>(post.comments ?? [])
    const [showComments, setShowComments] = useState(false)
    const [commentText, setCommentText] = useState("")
    const [loadingComment, setLoadingComment] = useState(false)
    const [allLoaded, setAllLoaded] = useState(false)
    const [showShare, setShowShare] = useState(false)
    const [linkCopied, setLinkCopied] = useState(false)
    const commentRef = useRef<HTMLInputElement>(null)

    const handleLike = async () => {
        const prev = liked
        setLiked(!prev)
        setLikeCount(c => prev ? c - 1 : c + 1)
        const res = await toggleLike(post.id)
        if (!res || (res as any).error) {
            setLiked(prev)
            setLikeCount(c => prev ? c + 1 : c - 1)
            toast.error("Gagal menyukai postingan")
        }
    }

    const handleToggleComments = async () => {
        const next = !showComments
        setShowComments(next)
        if (next && !allLoaded) {
            const all = await getComments(post.id)
            setComments(all)
            setAllLoaded(true)
            setTimeout(() => commentRef.current?.focus(), 200)
        }
    }

    const handleSubmitComment = async () => {
        if (!commentText.trim()) return
        setLoadingComment(true)
        const res = await addComment(post.id, commentText)
        if (res.success && res.comment) {
            setComments(c => [...c, res.comment])
            setCommentCount(c => c + 1)
            setCommentText("")
        } else {
            toast.error((res as any).error || "Gagal komentar")
        }
        setLoadingComment(false)
    }

    const handleWhatsApp = () => {
        const author = post.teacher?.user?.name || post.student?.user?.name || 'Seseorang'
        const text = encodeURIComponent(`${author} di Sistem Informasi Sekolah:\n${post.caption || ''}`)
        window.open(`https://wa.me/?text=${text}`, '_blank')
        setShowShare(false)
    }

    const handleCopyLink = () => {
        const author = post.teacher?.user?.name || post.student?.user?.name || 'Seseorang'
        navigator.clipboard?.writeText(`${author}: ${post.caption || ''}`)
        setLinkCopied(true)
        setTimeout(() => { setLinkCopied(false); setShowShare(false) }, 2000)
        toast.success("Link disalin")
    }

    return (
        <div className="bg-white">
            {/* Stats - Facebook Style */}
            <div className="px-3 py-2.5 flex items-center justify-between border-b border-gray-100">
                <div className="flex items-center gap-1.5">
                    {likeCount > 0 ? (
                        <div className="flex items-center gap-1.5">
                            <div className="w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center text-white shadow-sm">
                                <ThumbsUp className="w-2.5 h-2.5 fill-current" />
                            </div>
                            <span className="text-[14px] text-slate-500 font-normal">{likeCount}</span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-1.5 opacity-0">
                            <ThumbsUp className="w-4 h-4" />
                            <span className="text-[14px]">0</span>
                        </div>
                    )}
                </div>
                <div className="flex items-center gap-3 text-[14px] text-slate-500 font-normal">
                    {commentCount > 0 && <span onClick={handleToggleComments} className="hover:underline cursor-pointer">{commentCount} komentar</span>}
                </div>
            </div>

            {/* Actions Bar */}
            <div className="px-1 py-1 flex items-center border-b border-gray-100">
                <button
                    onClick={handleLike}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg active:scale-95 transition-all ${liked ? 'text-blue-600' : 'text-slate-600'}`}
                >
                    <ThumbsUp className={`w-5 h-5 ${liked ? 'fill-current' : ''}`} />
                    <span className="text-[14px] font-bold">Suka</span>
                </button>
                <button
                    onClick={handleToggleComments}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 text-slate-600 rounded-lg active:scale-95 transition-all"
                >
                    <MessageSquare className="w-5 h-5" />
                    <span className="text-[14px] font-bold">Komentar</span>
                </button>
                <button
                    onClick={() => setShowShare(true)}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 text-slate-600 rounded-lg active:scale-95 transition-all"
                >
                    <Share2 className="w-5 h-5" />
                    <span className="text-[14px] font-bold">Bagikan</span>
                </button>
            </div>

            {/* Comments Section */}
            {showComments && (
                <div className="bg-gray-50 border-t border-gray-100">
                    <div className="p-3 space-y-4">
                        {comments.map((c: any) => (
                            <div key={c.id} className="flex gap-2">
                                <div
                                    onClick={() => onViewProfile(c.user.student?.id || c.user.teacher?.id, c.user.teacher ? 'TEACHER' : 'STUDENT')}
                                    className="w-8 h-8 rounded-full bg-gray-200 overflow-hidden shrink-0 cursor-pointer"
                                >
                                    {c.user.photo ? (
                                        <img src={c.user.photo} className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-slate-400 font-bold text-xs">{c.user.name[0]}</div>
                                    )}
                                </div>
                                <div className="flex-1">
                                    <div className="bg-white border border-gray-200 p-2.5 rounded-2xl shadow-sm">
                                        <div className="flex items-center justify-between gap-1">
                                            <p
                                                onClick={() => onViewProfile(c.user.student?.id || c.user.teacher?.id, c.user.teacher ? 'TEACHER' : 'STUDENT')}
                                                className="font-bold text-slate-900 text-[13px] hover:underline cursor-pointer"
                                            >{c.user.name}</p>
                                        </div>
                                        <p className="text-[14px] text-slate-800 leading-tight mt-0.5">{c.content}</p>
                                    </div>
                                    <div className="flex items-center gap-3 mt-1 ml-2 text-[12px] text-slate-500 font-bold">
                                        <span className="hover:underline cursor-pointer">Suka</span>
                                        <span className="hover:underline cursor-pointer">Balas</span>
                                        <span className="font-normal text-[11px]">{formatDistanceToNow(new Date(c.createdAt), { locale: id })}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="p-3 border-t border-gray-200 flex items-center gap-2 bg-white">
                        <div className="w-8 h-8 rounded-full bg-gray-200 overflow-hidden shrink-0">
                            {/* Current user photo would go here if passed as prop */}
                        </div>
                        <div className="flex-1 relative">
                            <input
                                ref={commentRef}
                                type="text"
                                value={commentText}
                                onChange={(e) => setCommentText(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSubmitComment()}
                                placeholder="Tulis komentar..."
                                className="w-full bg-gray-100 border-none rounded-2xl h-9 px-4 text-sm focus:ring-1 focus:ring-blue-500 transition-all font-medium"
                                disabled={loadingComment}
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* Share Bottom Sheet */}
            {showShare && (
                <div className="fixed inset-0 z-[100] flex items-end justify-center animate-in fade-in duration-300">
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowShare(false)}></div>
                    <div className="relative w-full bg-white rounded-t-3xl p-6 pb-10 animate-in slide-in-from-bottom duration-300">
                        <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-6"></div>
                        <h3 className="text-lg font-bold text-slate-900 mb-6">Bagikan Postingan</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <button onClick={handleWhatsApp} className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-green-50 active:scale-95 transition-all">
                                <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center text-green-600"><Share2 className="w-6 h-6" /></div>
                                <span className="text-sm font-bold text-green-800">WhatsApp</span>
                            </button>
                            <button onClick={handleCopyLink} className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-blue-50 active:scale-95 transition-all">
                                <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600"><Globe className="w-6 h-6" /></div>
                                <span className="text-sm font-bold text-blue-800">{linkCopied ? 'Tersalin!' : 'Salin Tautan'}</span>
                            </button>
                        </div>
                        <Button
                            variant="ghost"
                            className="w-full mt-6 h-12 rounded-xl text-slate-500 font-bold"
                            onClick={() => setShowShare(false)}
                        >
                            Batal
                        </Button>
                    </div>
                </div>
            )}
        </div>
    )
}
