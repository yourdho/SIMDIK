"use client"

import { useState, useRef, useEffect } from "react"
import {
    MessageSquare, Image as ImageIcon, Smile, MapPin, MoreHorizontal,
    Heart, Share2, Users, Search, ChevronDown, Plus, X, Loader2,
    Eye, ChevronLeft, ChevronRight, Send
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { StudentAvatar } from "@/components/students/StudentAvatar"
import { createSocialPost, createStory, recordStoryView, toggleLike, addComment, getComments } from "./actions"
import { toast } from "sonner"

// ── Group stories by author ───────────────────────────────────────────────────
function groupStoriesByAuthor(stories: any[]) {
    const map = new Map<string, { author: any; isTeacher: boolean; stories: any[] }>()
    for (const s of stories) {
        const isTeacher = !!s.teacher
        const author = isTeacher ? s.teacher : s.student
        const key = isTeacher ? `t_${author?.id}` : `s_${author?.id}`
        if (!map.has(key)) map.set(key, { author, isTeacher, stories: [] })
        map.get(key)!.stories.push(s)
    }
    return Array.from(map.values())
}

function getTimeAgo(date: string | Date) {
    const diff = Date.now() - new Date(date).getTime()
    const h = Math.floor(diff / 3600000)
    const m = Math.floor(diff / 60000)
    if (h >= 1) return `${h} jam lalu`
    if (m >= 1) return `${m} menit lalu`
    return "Baru saja"
}

// ── Story Viewer ──────────────────────────────────────────────────────────────
function StoryViewer({ groups, activeGroupIdx, onClose, onPrev, onNext }: {
    groups: ReturnType<typeof groupStoriesByAuthor>
    activeGroupIdx: number
    onClose: () => void
    onPrev: () => void
    onNext: () => void
}) {
    const [segIdx, setSegIdx] = useState(0)
    const [progress, setProgress] = useState(0)
    const [showViewers, setShowViewers] = useState(false)
    const DURATION = 5000
    const group = groups[activeGroupIdx]
    const story = group?.stories[segIdx]

    useEffect(() => { setSegIdx(0); setProgress(0) }, [activeGroupIdx])

    useEffect(() => {
        if (!story) return
        recordStoryView(story.id).catch(() => { })
        setProgress(0)
        const interval = setInterval(() => {
            setProgress(prev => {
                const next = prev + (100 / (DURATION / 100))
                if (next >= 100) {
                    clearInterval(interval)
                    setTimeout(() => {
                        if (segIdx < group.stories.length - 1) setSegIdx(s => s + 1)
                        else onNext()
                    }, 200)
                }
                return Math.min(next, 100)
            })
        }, 100)
        return () => clearInterval(interval)
    }, [story?.id, segIdx])

    if (!group || !story) return null

    const authorName = group.author?.name || "User"
    const authorPhoto = group.isTeacher ? (group.author as any)?.photo : group.author?.photo

    return (
        <div className="fixed inset-0 z-[200] bg-black flex items-center justify-center">
            <div className="absolute inset-0 flex z-10">
                <div className="w-1/3 h-full cursor-pointer" onClick={() => {
                    if (segIdx > 0) setSegIdx(s => s - 1); else onPrev()
                }} />
                <div className="w-2/3 h-full cursor-pointer" onClick={() => {
                    if (segIdx < group.stories.length - 1) setSegIdx(s => s + 1); else onNext()
                }} />
            </div>
            <img src={story.photoUrl} className="h-full w-full object-contain" alt="" />
            <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/50 pointer-events-none" />

            {/* Progress bars */}
            <div className="absolute top-3 left-3 right-3 flex gap-1 z-20">
                {group.stories.map((_: any, i: number) => (
                    <div key={i} className="flex-1 h-[3px] bg-white/30 rounded-full overflow-hidden">
                        <div className="h-full bg-white rounded-full" style={{ width: i < segIdx ? '100%' : i === segIdx ? `${progress}%` : '0%' }} />
                    </div>
                ))}
            </div>

            {/* Header */}
            <div className="absolute top-8 left-3 right-3 flex items-center justify-between z-20">
                <div className="flex items-center gap-2">
                    <div className="h-9 w-9 rounded-full border-2 border-white overflow-hidden bg-gray-400">
                        {authorPhoto
                            ? <img src={authorPhoto} className="h-full w-full object-cover" alt="" />
                            : <div className="h-full w-full flex items-center justify-center text-white font-bold">{authorName[0]}</div>}
                    </div>
                    <div>
                        <p className="text-white font-bold text-sm">{authorName}</p>
                        <p className="text-white/60 text-[11px]">{getTimeAgo(story.createdAt)}</p>
                    </div>
                </div>
                <button onClick={onClose} className="h-9 w-9 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 z-30">
                    <X size={20} />
                </button>
            </div>

            {/* Viewers */}
            <div className="absolute bottom-4 left-3 right-3 z-20">
                <button onClick={(e) => { e.stopPropagation(); setShowViewers(!showViewers) }}
                    className="flex items-center gap-2 text-white/70 text-sm font-medium hover:text-white">
                    <Eye size={16} />
                    <span>{story._count?.views || 0} kali dilihat</span>
                </button>
                {showViewers && story.views?.length > 0 && (
                    <div className="mt-2 bg-black/60 backdrop-blur-md rounded-xl p-3 max-h-40 overflow-y-auto space-y-2">
                        {story.views.map((v: any) => (
                            <div key={v.studentId} className="flex items-center gap-2">
                                <div className="h-7 w-7 rounded-full bg-gray-400 overflow-hidden">
                                    {v.student?.photo && <img src={v.student.photo} className="h-full w-full object-cover" alt="" />}
                                </div>
                                <span className="text-white text-sm">{v.student?.user?.name || "Siswa"}</span>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {activeGroupIdx > 0 && (
                <button onClick={(e) => { e.stopPropagation(); onPrev() }}
                    className="absolute left-2 top-1/2 -translate-y-1/2 z-20 h-10 w-10 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20">
                    <ChevronLeft size={20} />
                </button>
            )}
            {activeGroupIdx < groups.length - 1 && (
                <button onClick={(e) => { e.stopPropagation(); onNext() }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 z-20 h-10 w-10 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20">
                    <ChevronRight size={20} />
                </button>
            )}
        </div>
    )
}

// ── Activity Card ─────────────────────────────────────────────────────────────
function ActivityCard({ activity, currentUserId, currentUser }: { activity: any; currentUserId: string; currentUser?: any }) {
    const isTeacher = !!activity.teacher
    const author = isTeacher ? activity.teacher : activity.student
    const authorName = author?.name || "User"
    const authorPhoto = author?.photo
    const authorId = isTeacher ? (author?.nip || "STAFF") : (author?.nis || "SISWA")

    const isLikedInitial = activity.likes?.some((l: any) => l.userId === currentUserId) ?? false
    const [liked, setLiked] = useState(isLikedInitial)
    const [likeCount, setLikeCount] = useState<number>(activity._count?.likes ?? 0)
    const [commentCount, setCommentCount] = useState<number>(activity._count?.comments ?? 0)
    const [showCommentModal, setShowCommentModal] = useState(false)
    const [showShareModal, setShowShareModal] = useState(false)
    const [comments, setComments] = useState<any[]>(activity.comments ?? [])
    const [commentText, setCommentText] = useState("")
    const [loadingComment, setLoadingComment] = useState(false)
    const [allCommentsLoaded, setAllCommentsLoaded] = useState(false)
    const [linkCopied, setLinkCopied] = useState(false)
    const [showPhotoViewer, setShowPhotoViewer] = useState(false)
    const commentInputRef = useRef<HTMLInputElement>(null)
    const lightboxCommentRef = useRef<HTMLInputElement>(null)

    const handleLike = async () => {
        const wasLiked = liked
        setLiked(!wasLiked)
        setLikeCount(c => wasLiked ? c - 1 : c + 1)
        const res = await toggleLike(activity.id)
        if (!res || (res as any).error) {
            setLiked(wasLiked)
            setLikeCount(c => wasLiked ? c + 1 : c - 1)
        }
    }

    const handleOpenComments = async () => {
        setShowCommentModal(true)
        if (!allCommentsLoaded) {
            const all = await getComments(activity.id)
            setComments(all)
            setAllCommentsLoaded(true)
        }
        setTimeout(() => commentInputRef.current?.focus(), 200)
    }

    const handleOpenPhotoViewer = async () => {
        setShowPhotoViewer(true)
        if (!allCommentsLoaded) {
            const all = await getComments(activity.id)
            setComments(all)
            setAllCommentsLoaded(true)
        }
        setTimeout(() => lightboxCommentRef.current?.focus(), 300)
    }

    const handleSubmitComment = async () => {
        if (!commentText.trim()) return
        setLoadingComment(true)
        const res = await addComment(activity.id, commentText)
        if (res.success && res.comment) {
            setComments(c => [...c, res.comment])
            setCommentCount(c => c + 1)
            setCommentText("")
        } else {
            toast.error((res as any).error || "Gagal mengirim komentar")
        }
        setLoadingComment(false)
    }

    const handleCopyLink = () => {
        const text = `${authorName}: ${activity.caption || ''}`
        navigator.clipboard?.writeText(text).then(() => {
            setLinkCopied(true)
            setTimeout(() => setLinkCopied(false), 2000)
        })
    }

    const handleWhatsApp = () => {
        const text = encodeURIComponent(`${authorName} di Sistem informasi Sekolah:\n${activity.caption || ''}`)
        window.open(`https://wa.me/?text=${text}`, '_blank')
    }

    return (
        <>
            <div className="bg-white dark:bg-[#242526] rounded-xl shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-500">
                {/* Post Header */}
                <div className="p-3 flex items-start justify-between">
                    <div className="flex items-center gap-2">
                        <div className="shrink-0">
                            <StudentAvatar name={authorName} nis={authorId} src={authorPhoto} showDetails={false}
                                avatarClassName="h-10 w-10 border-none shadow-none rounded-full" />
                        </div>
                        <div className="flex flex-col">
                            <div className="flex items-center gap-1.5">
                                <span className="font-bold hover:underline cursor-pointer">{authorName}</span>
                                {isTeacher && <div className="bg-blue-500 h-3.5 w-3.5 rounded-full flex items-center justify-center text-[7px] text-white">✓</div>}
                            </div>
                            <div className="flex items-center gap-1 text-[13px] text-gray-500 dark:text-[#b0b3b8]">
                                <span>{new Date(activity.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</span>
                                <span>•</span>
                                <Users size={12} />
                            </div>
                        </div>
                    </div>
                    <button className="h-9 w-9 rounded-full flex items-center justify-center hover:bg-gray-100 dark:hover:bg-white/5 text-gray-500">
                        <MoreHorizontal size={20} />
                    </button>
                </div>

                {/* Content */}
                <div className="px-3 pb-3">
                    <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{activity.caption}</p>
                    {activity.location && <p className="text-blue-500 text-sm mt-1 font-medium">— di {activity.location}</p>}
                </div>

                {/* Image — clickable to open lightbox */}
                {activity.photoUrl && (
                    <div
                        className="w-full bg-gray-100 dark:bg-black/20 border-y border-gray-100 dark:border-white/5 cursor-zoom-in group relative"
                        onClick={handleOpenPhotoViewer}
                    >
                        <img src={activity.photoUrl} className="w-full max-h-[600px] object-contain mx-auto transition-opacity group-hover:opacity-95" alt="" />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors flex items-center justify-center">
                            <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-black/40 rounded-full p-2">
                                <Eye size={22} className="text-white" />
                            </div>
                        </div>
                    </div>
                )}

                {/* Stats */}
                <div className="px-4 py-2 flex items-center justify-between text-[13px] text-gray-500 dark:text-[#b0b3b8]">
                    <div className="flex items-center gap-1.5">
                        {likeCount > 0 && (
                            <>
                                <div className="flex -space-x-1">
                                    <div className="h-[18px] w-[18px] rounded-full bg-blue-500 flex items-center justify-center text-[10px] text-white border border-white shadow-sm">👍</div>
                                    {likeCount > 1 && <div className="h-[18px] w-[18px] rounded-full bg-red-500 flex items-center justify-center text-[10px] text-white border border-white shadow-sm">❤️</div>}
                                </div>
                                <span className="hover:underline cursor-pointer">{likeCount}</span>
                            </>
                        )}
                    </div>
                    <div className="flex items-center gap-3">
                        {commentCount > 0 && (
                            <button onClick={handleOpenComments} className="hover:underline">
                                {commentCount} komentar
                            </button>
                        )}
                        <span>{activity._count?.views || 0} tayangan</span>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="mx-3 py-1 border-t border-gray-100 dark:border-white/5 flex items-center">
                    <button
                        onClick={handleLike}
                        className={`flex-1 flex items-center justify-center gap-2 py-1.5 hover:bg-gray-100 dark:hover:bg-[#3a3b3c] rounded-md transition-all font-bold text-[15px] ${liked ? 'text-blue-600' : 'text-gray-500 dark:text-[#b0b3b8]'}`}
                    >
                        <span className={`text-xl transition-transform ${liked ? 'scale-125' : 'scale-100'}`}>
                            {liked ? '👍' : '👍'}
                        </span>
                        <span className={liked ? 'text-blue-600' : ''}>Suka</span>
                    </button>
                    <button
                        onClick={handleOpenComments}
                        className="flex-1 flex items-center justify-center gap-2 py-1.5 hover:bg-gray-100 dark:hover:bg-[#3a3b3c] rounded-md transition-colors text-gray-500 dark:text-[#b0b3b8] font-bold text-[15px]"
                    >
                        <MessageSquare size={20} />
                        Komentar
                    </button>
                    <button
                        onClick={() => setShowShareModal(true)}
                        className="flex-1 flex items-center justify-center gap-2 py-1.5 hover:bg-gray-100 dark:hover:bg-[#3a3b3c] rounded-md transition-colors text-gray-500 dark:text-[#b0b3b8] font-bold text-[15px]"
                    >
                        <Share2 size={20} />
                        Bagikan
                    </button>
                </div>
            </div>

            {/* ── Photo Lightbox ──────────────────────────────────────────── */}
            {showPhotoViewer && activity.photoUrl && (
                <div className="fixed inset-0 z-[200] bg-black flex" onClick={() => setShowPhotoViewer(false)}>
                    {/* Close button */}
                    <button
                        onClick={() => setShowPhotoViewer(false)}
                        className="absolute top-4 left-4 z-10 h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
                    >
                        <X size={22} />
                    </button>

                    {/* Image side */}
                    <div className="flex-1 flex items-center justify-center p-4 min-w-0" onClick={e => e.stopPropagation()}>
                        <img
                            src={activity.photoUrl}
                            className="max-h-full max-w-full object-contain select-none"
                            alt=""
                            draggable={false}
                        />
                    </div>

                    {/* Right panel */}
                    <div
                        className="w-[380px] shrink-0 bg-white dark:bg-[#242526] flex flex-col h-full overflow-hidden"
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Author header */}
                        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-white/10">
                            <div className="flex items-center gap-3">
                                <StudentAvatar name={authorName} nis={authorId} src={authorPhoto} showDetails={false} avatarClassName="h-10 w-10 rounded-full border-none shadow-none" />
                                <div>
                                    <div className="flex items-center gap-1">
                                        <span className="font-bold text-sm">{authorName}</span>
                                        {isTeacher && <div className="bg-blue-500 h-3.5 w-3.5 rounded-full flex items-center justify-center text-[7px] text-white">✓</div>}
                                    </div>
                                    <p className="text-xs text-gray-500">{new Date(activity.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                                </div>
                            </div>
                            <button onClick={() => setShowPhotoViewer(false)} className="h-9 w-9 rounded-full bg-gray-100 dark:bg-white/10 hover:bg-gray-200 dark:hover:bg-white/20 flex items-center justify-center transition-colors">
                                <X size={18} />
                            </button>
                        </div>

                        {/* Caption */}
                        {activity.caption && (
                            <div className="px-4 py-3 border-b border-gray-100 dark:border-white/10">
                                <p className="text-[14px] leading-relaxed whitespace-pre-wrap">{activity.caption}</p>
                                {activity.location && <p className="text-blue-500 text-xs mt-1">— di {activity.location}</p>}
                            </div>
                        )}

                        {/* Stats */}
                        <div className="px-4 py-2 flex items-center justify-between text-[13px] text-gray-500 border-b border-gray-100 dark:border-white/10">
                            <div className="flex items-center gap-1.5">
                                {likeCount > 0 && (
                                    <><span className="text-base">👍</span><span>{likeCount}</span></>
                                )}
                            </div>
                            <span>{commentCount} komentar</span>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center border-b border-gray-100 dark:border-white/10">
                            <button onClick={handleLike} className={`flex-1 flex items-center justify-center gap-2 py-2 hover:bg-gray-100 dark:hover:bg-white/5 font-bold text-[14px] transition-all ${liked ? 'text-blue-600' : 'text-gray-500'}`}>
                                <span className={`text-lg transition-transform ${liked ? 'scale-125' : 'scale-100'}`}>👍</span>
                                Suka
                            </button>
                            <button onClick={() => { setShowPhotoViewer(false); setShowShareModal(true) }} className="flex-1 flex items-center justify-center gap-2 py-2 hover:bg-gray-100 dark:hover:bg-white/5 font-bold text-[14px] text-gray-500 transition-colors">
                                <Share2 size={18} /> Bagikan
                            </button>
                        </div>

                        {/* Comments list */}
                        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
                            {comments.length === 0 && (
                                <p className="text-center text-sm text-gray-400 py-8 italic">Belum ada komentar.</p>
                            )}
                            {comments.map((c: any) => (
                                <div key={c.id} className="flex items-start gap-2">
                                    <div className="h-8 w-8 rounded-full bg-blue-100 dark:bg-[#3a3b3c] flex items-center justify-center text-xs font-bold text-blue-600 shrink-0">
                                        {c.user?.name?.[0] ?? 'U'}
                                    </div>
                                    <div>
                                        <div className="bg-gray-100 dark:bg-[#3a3b3c] rounded-2xl px-3 py-2 inline-block">
                                            <p className="text-xs font-bold">{c.user?.name}</p>
                                            <p className="text-sm">{c.content}</p>
                                        </div>
                                        <p className="text-[11px] text-gray-400 ml-2 mt-0.5">
                                            {c.createdAt ? new Date(c.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : ''}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Comment input */}
                        <div className="p-3 border-t border-gray-100 dark:border-white/10 flex items-center gap-2">
                            <div className="h-8 w-8 rounded-full bg-blue-100 dark:bg-[#3a3b3c] flex items-center justify-center shrink-0 text-xs font-bold text-blue-600">
                                {currentUser?.name?.[0] ?? 'A'}
                            </div>
                            <div className="flex-1 flex items-center gap-2 bg-gray-100 dark:bg-[#3a3b3c] rounded-full px-3 py-1.5">
                                <input
                                    ref={lightboxCommentRef}
                                    type="text"
                                    value={commentText}
                                    onChange={e => setCommentText(e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && handleSubmitComment()}
                                    placeholder="Komentari sebagai..."
                                    className="flex-1 bg-transparent outline-none text-sm"
                                />
                                <button onClick={handleSubmitComment} disabled={loadingComment || !commentText.trim()}
                                    className="text-blue-500 disabled:opacity-30 hover:text-blue-600 transition-colors">
                                    {loadingComment ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Comment Modal ───────────────────────────────────────────── */}
            {showCommentModal && (
                <div className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowCommentModal(false)}>
                    <div className="bg-white dark:bg-[#242526] rounded-2xl shadow-2xl w-full max-w-[600px] max-h-[90vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
                        {/* Modal Header */}
                        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-white/10">
                            <div className="w-8" />
                            <h3 className="font-bold text-xl">Postingan {authorName}</h3>
                            <button onClick={() => setShowCommentModal(false)} className="h-9 w-9 rounded-full bg-gray-200 dark:bg-white/10 flex items-center justify-center hover:bg-gray-300 dark:hover:bg-white/20 transition-colors">
                                <X size={20} />
                            </button>
                        </div>

                        {/* Post preview */}
                        <div className="overflow-y-auto flex-1 px-4">
                            {/* Author */}
                            <div className="flex items-center gap-2 py-3">
                                <StudentAvatar name={authorName} nis={authorId} src={authorPhoto} showDetails={false} avatarClassName="h-10 w-10 rounded-full border-none shadow-none" />
                                <div>
                                    <p className="font-bold">{authorName}</p>
                                    <p className="text-xs text-gray-500">{new Date(activity.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                                </div>
                            </div>

                            {/* Caption */}
                            {activity.caption && <p className="text-[15px] leading-relaxed whitespace-pre-wrap mb-3">{activity.caption}</p>}

                            {/* Image */}
                            {activity.photoUrl && (
                                <div className="rounded-xl overflow-hidden mb-3 border border-gray-100 dark:border-white/10">
                                    <img src={activity.photoUrl} className="w-full max-h-[350px] object-contain bg-gray-50" alt="" />
                                </div>
                            )}

                            {/* Stats inside modal */}
                            <div className="flex items-center justify-between py-2 border-y border-gray-100 dark:border-white/10 text-sm text-gray-500">
                                <div className="flex items-center gap-1.5">
                                    {likeCount > 0 && (
                                        <><span>👍</span><span>{likeCount}</span></>
                                    )}
                                </div>
                                <span>{commentCount} komentar</span>
                            </div>

                            {/* Action buttons inside modal */}
                            <div className="flex items-center py-1 border-b border-gray-100 dark:border-white/10 mb-3">
                                <button onClick={handleLike} className={`flex-1 flex items-center justify-center gap-2 py-1.5 hover:bg-gray-100 dark:hover:bg-white/5 rounded-md font-bold text-[15px] transition-all ${liked ? 'text-blue-600' : 'text-gray-500'}`}>
                                    <span className={`text-xl transition-transform ${liked ? 'scale-125' : 'scale-100'}`}>👍</span>
                                    Suka
                                </button>
                                <button onClick={() => { setShowCommentModal(false); setShowShareModal(true) }} className="flex-1 flex items-center justify-center gap-2 py-1.5 hover:bg-gray-100 dark:hover:bg-white/5 rounded-md font-bold text-[15px] text-gray-500 transition-colors">
                                    <Share2 size={20} /> Bagikan
                                </button>
                            </div>

                            {/* Comments list */}
                            <div className="space-y-3 pb-2">
                                {comments.length === 0 && (
                                    <p className="text-center text-sm text-gray-400 py-4 italic">Belum ada komentar. Jadilah yang pertama!</p>
                                )}
                                {comments.map((c: any) => (
                                    <div key={c.id} className="flex items-start gap-2">
                                        <div className="h-8 w-8 rounded-full bg-blue-100 dark:bg-[#3a3b3c] flex items-center justify-center text-xs font-bold text-blue-600 shrink-0">
                                            {c.user?.name?.[0] ?? "U"}
                                        </div>
                                        <div>
                                            <div className="bg-gray-100 dark:bg-[#3a3b3c] rounded-2xl px-3 py-2 inline-block">
                                                <p className="text-xs font-bold">{c.user?.name}</p>
                                                <p className="text-sm">{c.content}</p>
                                            </div>
                                            <p className="text-[11px] text-gray-400 ml-2 mt-0.5">
                                                {c.createdAt ? new Date(c.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : ''}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Comment input */}
                        <div className="p-4 border-t border-gray-100 dark:border-white/10 flex items-center gap-3 bg-white dark:bg-[#242526]">
                            <div className="h-9 w-9 rounded-full bg-blue-100 dark:bg-[#3a3b3c] flex items-center justify-center shrink-0 text-xs font-bold text-blue-600">
                                {currentUser?.name?.[0] ?? 'A'}
                            </div>
                            <div className="flex-1 flex items-center gap-2 bg-gray-100 dark:bg-[#3a3b3c] rounded-full px-4 py-2">
                                <input
                                    ref={commentInputRef}
                                    type="text"
                                    value={commentText}
                                    onChange={e => setCommentText(e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && handleSubmitComment()}
                                    placeholder="Komentari sebagai..."
                                    className="flex-1 bg-transparent outline-none text-sm"
                                />
                                <button onClick={handleSubmitComment} disabled={loadingComment || !commentText.trim()}
                                    className="text-blue-500 disabled:opacity-30 hover:text-blue-600 transition-colors">
                                    {loadingComment ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Share Modal ─────────────────────────────────────────────── */}
            {showShareModal && (
                <div className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowShareModal(false)}>
                    <div className="bg-white dark:bg-[#242526] rounded-2xl shadow-2xl w-full max-w-[500px] overflow-hidden" onClick={e => e.stopPropagation()}>
                        {/* Header */}
                        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-white/10">
                            <div className="w-8" />
                            <h3 className="font-bold text-xl">Bagikan</h3>
                            <button onClick={() => setShowShareModal(false)} className="h-9 w-9 rounded-full bg-gray-200 dark:bg-white/10 flex items-center justify-center hover:bg-gray-300 dark:hover:bg-white/20">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-4 space-y-5">
                            {/* Author preview */}
                            <div className="flex items-center gap-3 bg-gray-50 dark:bg-[#3a3b3c] rounded-xl p-3">
                                <StudentAvatar name={authorName} nis={authorId} src={authorPhoto} showDetails={false} avatarClassName="h-10 w-10 rounded-full border-none shadow-none" />
                                <div>
                                    <p className="font-bold text-sm">{authorName}</p>
                                    {activity.caption && <p className="text-xs text-gray-500 line-clamp-2">{activity.caption}</p>}
                                </div>
                            </div>

                            {/* Share Options */}
                            <div>
                                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Bagikan ke</p>
                                <div className="grid grid-cols-3 gap-3">
                                    <button onClick={handleWhatsApp}
                                        className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-green-50 dark:bg-white/5 hover:bg-green-100 dark:hover:bg-white/10 transition-colors group">
                                        <div className="h-12 w-12 rounded-full bg-green-500 flex items-center justify-center text-white text-2xl group-hover:scale-110 transition-transform">
                                            📱
                                        </div>
                                        <span className="text-xs font-bold text-gray-700 dark:text-gray-300">WhatsApp</span>
                                    </button>

                                    <button onClick={handleCopyLink}
                                        className={`flex flex-col items-center gap-2 p-4 rounded-2xl transition-colors group ${linkCopied ? 'bg-blue-50 dark:bg-blue-500/10' : 'bg-gray-50 dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10'}`}>
                                        <div className={`h-12 w-12 rounded-full flex items-center justify-center text-white text-xl group-hover:scale-110 transition-transform ${linkCopied ? 'bg-blue-500' : 'bg-gray-500'}`}>
                                            {linkCopied ? '✓' : '🔗'}
                                        </div>
                                        <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
                                            {linkCopied ? 'Tersalin!' : 'Salin tautan'}
                                        </span>
                                    </button>

                                    <button onClick={() => {
                                        const text = encodeURIComponent(`${authorName}: ${activity.caption || ''}`)
                                        window.open(`https://twitter.com/intent/tweet?text=${text}`, '_blank')
                                    }}
                                        className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-gray-50 dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors group">
                                        <div className="h-12 w-12 rounded-full bg-black flex items-center justify-center text-white text-2xl group-hover:scale-110 transition-transform">
                                            𝕏
                                        </div>
                                        <span className="text-xs font-bold text-gray-700 dark:text-gray-300">X / Twitter</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}


// ── Main Component ────────────────────────────────────────────────────────────
export default function SocialClient({ initialActivities, initialStories = [], onlineStudents, currentUser }: {
    initialActivities: any[]
    initialStories?: any[]
    onlineStudents: any[]
    currentUser: any
}) {
    const [activities] = useState(initialActivities)
    const [stories, setStories] = useState(initialStories)
    const [content, setContent] = useState("")
    const [isPosting, setIsPosting] = useState(false)
    const [selectedImage, setSelectedImage] = useState<File | null>(null)
    const [imagePreview, setImagePreview] = useState<string | null>(null)
    const [showPostModal, setShowPostModal] = useState(false)
    const [storyViewer, setStoryViewer] = useState<{ open: boolean; groupIdx: number }>({ open: false, groupIdx: 0 })
    const fileInputRef = useRef<HTMLInputElement>(null)
    const storyInputRef = useRef<HTMLInputElement>(null)

    const groupedStories = groupStoriesByAuthor(stories)

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            setSelectedImage(file)
            const reader = new FileReader()
            reader.onloadend = () => setImagePreview(reader.result as string)
            reader.readAsDataURL(file)
        }
    }

    const handleStoryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        if (file.size > 3 * 1024 * 1024) { toast.error("Foto terlalu besar. Maksimal 3MB."); return }
        const reader = new FileReader()
        reader.onloadend = async () => {
            const base64 = reader.result as string
            toast.loading("Mengunggah cerita...", { id: 'story-upload' })
            const res = await createStory(base64)
            if (res && (res as any).success) {
                toast.success("Cerita berhasil dibagikan!", { id: 'story-upload' })
                setStories(prev => [(res as any).story, ...prev])
            } else {
                toast.error((res as any)?.error || "Gagal", { id: 'story-upload' })
            }
        }
        reader.readAsDataURL(file)
        e.target.value = ''
    }

    const handlePost = async () => {
        if (!content && !selectedImage) return
        setIsPosting(true)
        try {
            let photoUrl = ""
            if (selectedImage) {
                const fd = new FormData()
                fd.append("file", selectedImage)
                const res = await fetch("/api/upload", { method: "POST", body: fd })
                const data = await res.json()
                if (data.url) photoUrl = data.url
            }
            const postData = new FormData()
            postData.append("content", content)
            postData.append("photoUrl", photoUrl)
            const result = await createSocialPost(postData)
            if (result.success) {
                toast.success("Postingan berhasil dibagikan!")
                setContent(""); setSelectedImage(null); setImagePreview(null); setShowPostModal(false)
                window.location.reload()
            } else {
                toast.error(result.error || "Gagal memposting")
            }
        } catch { toast.error("Terjadi kesalahan") } finally { setIsPosting(false) }
    }

    return (
        <div className="flex h-full bg-[#f0f2f5] dark:bg-[#18191a] overflow-hidden -m-6">

            {/* Story Viewer */}
            {storyViewer.open && groupedStories.length > 0 && (
                <StoryViewer
                    groups={groupedStories}
                    activeGroupIdx={storyViewer.groupIdx}
                    onClose={() => setStoryViewer({ open: false, groupIdx: 0 })}
                    onPrev={() => setStoryViewer(s => ({ ...s, groupIdx: Math.max(0, s.groupIdx - 1) }))}
                    onNext={() => {
                        if (storyViewer.groupIdx < groupedStories.length - 1)
                            setStoryViewer(s => ({ ...s, groupIdx: s.groupIdx + 1 }))
                        else setStoryViewer({ open: false, groupIdx: 0 })
                    }}
                />
            )}

            {/* Left Sidebar (simplified) */}
            <div className="hidden xl:flex w-72 flex-col p-4 space-y-1 overflow-y-auto">
                <div className="flex items-center gap-3 p-2 rounded-xl">
                    <div className="h-9 w-9 rounded-full overflow-hidden bg-blue-500 shrink-0">
                        {currentUser?.photo
                            ? <img src={currentUser.photo} className="h-full w-full object-cover" alt="" />
                            : <div className="h-full w-full flex items-center justify-center text-white font-bold">{currentUser?.name?.[0]}</div>}
                    </div>
                    <span className="font-bold text-[15px]">{currentUser?.name}</span>
                </div>
                <SidebarItem icon={<Users size={20} className="text-blue-500" />} label="Teman" />
            </div>

            {/* Main Feed */}
            <div className="flex-1 flex flex-col overflow-y-auto pt-6 px-4">
                <div className="max-w-[680px] mx-auto w-full space-y-5">

                    {/* Post Creation */}
                    <div className="bg-white dark:bg-[#242526] rounded-xl shadow-sm p-4">
                        <div className="flex items-center gap-3 pb-3 border-b border-gray-100 dark:border-white/5">
                            <div className="h-10 w-10 rounded-full bg-gray-200 overflow-hidden shrink-0">
                                {currentUser?.photo
                                    ? <img src={currentUser.photo} className="h-full w-full object-cover" alt="" />
                                    : <div className="h-full w-full flex items-center justify-center text-gray-500">{currentUser?.name?.[0]}</div>}
                            </div>
                            <button onClick={() => setShowPostModal(true)}
                                className="flex-1 bg-gray-100 dark:bg-[#3a3b3c] hover:bg-gray-200 dark:hover:bg-[#4e4f50] transition-colors rounded-full px-4 py-2.5 text-left text-gray-500 text-[17px]">
                                Apa yang Anda pikirkan, {currentUser?.name?.split(' ')[0]}?
                            </button>
                        </div>
                        <div className="flex items-center justify-between pt-3">
                            <PostAction icon={<ImageIcon className="text-green-500" />} label="Foto/video" onClick={() => setShowPostModal(true)} />
                            <PostAction icon={<Smile className="text-yellow-500" />} label="Perasaan/aktivitas" />
                        </div>
                    </div>

                    {/* Stories */}
                    <div className="bg-white dark:bg-[#242526] rounded-xl shadow-sm p-4">
                        <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-none snap-x">
                            <label className="min-w-[100px] w-[100px] h-[170px] relative overflow-hidden rounded-xl bg-gray-100 dark:bg-[#3a3b3c] shrink-0 border border-gray-200 dark:border-white/10 group cursor-pointer snap-start block shadow-sm hover:opacity-90 transition-opacity">
                                <input type="file" accept="image/*" className="hidden" onChange={handleStoryUpload} />
                                {currentUser?.photo
                                    ? <img src={currentUser.photo} className="w-full h-[120px] object-cover group-hover:scale-105 transition-transform" alt="" />
                                    : <div className="w-full h-[120px] bg-blue-500 flex items-center justify-center text-white text-2xl font-black">{currentUser?.name?.[0]}</div>}
                                <div className="absolute bottom-0 left-0 right-0 h-[50px] bg-white dark:bg-[#3a3b3c] flex flex-col items-center justify-end pb-2">
                                    <div className="w-8 h-8 rounded-full bg-blue-500 border-[3px] border-white dark:border-[#3a3b3c] absolute -top-4 flex items-center justify-center text-white shadow-md">
                                        <Plus className="w-5 h-5" />
                                    </div>
                                    <span className="text-[10px] font-bold text-slate-700 dark:text-gray-200 z-10">Buat cerita</span>
                                </div>
                            </label>

                            {groupedStories.map((group, gIdx) => {
                                const aName = group.author?.name || "User"
                                const aPhoto = group.isTeacher ? (group.author as any)?.photo : group.author?.photo
                                const firstStory = group.stories[0]
                                return (
                                    <div key={gIdx} onClick={() => setStoryViewer({ open: true, groupIdx: gIdx })}
                                        className="min-w-[100px] w-[100px] h-[170px] relative overflow-hidden rounded-xl shrink-0 border border-blue-400 cursor-pointer snap-start group shadow-sm">
                                        <img src={firstStory.photoUrl} className="w-full h-full object-cover group-hover:scale-105 transition-transform" alt="" />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                                        <div className="absolute top-2 left-2 w-9 h-9 rounded-full border-[3px] border-blue-500 overflow-hidden bg-gray-400 shadow-lg">
                                            {aPhoto
                                                ? <img src={aPhoto} className="w-full h-full rounded-full object-cover" alt="" />
                                                : <div className="w-full h-full flex items-center justify-center text-[11px] font-black text-white">{aName[0]}</div>}
                                        </div>
                                        <div className="absolute bottom-2 left-2 right-2 z-10">
                                            <p className="text-[10px] font-bold text-white line-clamp-2 drop-shadow-md">{aName}</p>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>

                    {/* Feed */}
                    <div className="space-y-4 pb-20">
                        {activities.length === 0 && (
                            <div className="bg-white dark:bg-[#242526] rounded-xl shadow-sm p-12 text-center text-gray-400">
                                <MessageSquare size={48} className="mx-auto mb-3 opacity-30" />
                                <p className="font-bold text-lg">Belum ada postingan</p>
                                <p className="text-sm mt-1">Jadilah yang pertama berbagi!</p>
                            </div>
                        )}
                        {activities.map((act) => (
                            <ActivityCard key={act.id} activity={act} currentUserId={currentUser?.id ?? ''} currentUser={currentUser} />
                        ))}
                    </div>
                </div>
            </div>

            {/* Right Sidebar */}
            <div className="hidden lg:flex w-72 flex-col p-4 pt-6 space-y-4 overflow-y-auto">
                <div className="flex items-center justify-between text-gray-500">
                    <h3 className="text-[17px] font-bold">Kontak</h3>
                    <div className="flex gap-2"><Search size={16} /><MoreHorizontal size={16} /></div>
                </div>
                <div className="space-y-1">
                    {onlineStudents.length > 0
                        ? onlineStudents.map(s => <ContactItem key={s.id} student={s} />)
                        : <p className="text-xs text-gray-400 p-2 italic">Tidak ada siswa online saat ini</p>}
                </div>
            </div>

            {/* Post Modal */}
            {showPostModal && (
                <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-[#242526] rounded-xl shadow-2xl w-full max-w-[500px] flex flex-col">
                        <div className="flex items-center justify-between p-4 border-b border-gray-100 dark:border-white/5">
                            <div className="w-8" />
                            <h3 className="font-bold text-xl">Buat postingan</h3>
                            <button onClick={() => setShowPostModal(false)} className="h-9 w-9 rounded-full bg-gray-200 dark:bg-white/10 flex items-center justify-center hover:bg-gray-300 transition-colors">
                                <X size={20} />
                            </button>
                        </div>
                        <div className="p-4 flex-1 overflow-y-auto max-h-[70vh]">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="h-10 w-10 rounded-full overflow-hidden bg-gray-200">
                                    {currentUser?.photo && <img src={currentUser.photo} className="h-full w-full object-cover" alt="" />}
                                </div>
                                <div>
                                    <p className="font-bold">{currentUser?.name}</p>
                                    <div className="flex items-center gap-1 bg-gray-200 dark:bg-white/10 px-2 py-0.5 rounded-md text-xs font-bold">
                                        <Users size={12} /> Publik <ChevronDown size={12} />
                                    </div>
                                </div>
                            </div>
                            <textarea value={content} onChange={e => setContent(e.target.value)}
                                placeholder={`Apa yang Anda pikirkan, ${currentUser?.name?.split(' ')[0]}?`}
                                className="w-full bg-transparent border-none focus:ring-0 text-xl resize-none min-h-[120px] placeholder-gray-400 outline-none" />
                            {imagePreview && (
                                <div className="relative mt-4 border border-gray-200 dark:border-white/10 rounded-xl overflow-hidden">
                                    <img src={imagePreview} className="w-full object-cover max-h-[400px]" alt="Preview" />
                                    <button onClick={() => { setSelectedImage(null); setImagePreview(null) }}
                                        className="absolute top-2 right-2 h-8 w-8 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70 transition-colors">
                                        <X size={18} />
                                    </button>
                                </div>
                            )}
                            {!imagePreview && (
                                <button onClick={() => fileInputRef.current?.click()}
                                    className="w-full border-2 border-dashed border-gray-300 dark:border-white/10 rounded-xl p-8 flex flex-col items-center gap-2 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors mt-4 text-gray-500">
                                    <div className="h-12 w-12 rounded-full bg-gray-200 dark:bg-white/10 flex items-center justify-center">
                                        <ImageIcon size={24} />
                                    </div>
                                    <span className="font-bold">Tambahkan Foto/Video</span>
                                    <span className="text-xs">atau seret dan lepas</span>
                                </button>
                            )}
                            <input type="file" hidden ref={fileInputRef} accept="image/*" onChange={handleImageChange} />
                        </div>
                        <div className="p-4">
                            <div className="border border-gray-300 dark:border-white/10 rounded-xl p-3 flex items-center justify-between mb-4">
                                <span className="font-bold text-[15px]">Tambahkan ke postingan</span>
                                <div className="flex gap-3">
                                    <ImageIcon className="text-green-500 cursor-pointer hover:opacity-70" onClick={() => fileInputRef.current?.click()} />
                                    <Users className="text-blue-500 opacity-40 cursor-not-allowed" />
                                    <Smile className="text-yellow-500 opacity-40 cursor-not-allowed" />
                                    <MapPin className="text-red-500 opacity-40 cursor-not-allowed" />
                                </div>
                            </div>
                            <Button onClick={handlePost} disabled={isPosting || (!content && !selectedImage)}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold h-10 rounded-lg disabled:bg-gray-200 disabled:text-gray-400">
                                {isPosting ? <Loader2 className="animate-spin" /> : "Kirim"}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

function SidebarItem({ icon, label }: { icon: React.ReactNode; label: string }) {
    return (
        <div className="flex items-center gap-3 p-2 hover:bg-gray-200 dark:hover:bg-white/10 rounded-xl cursor-pointer group transition-all">
            <div className="h-9 w-9 rounded-full flex items-center justify-center shrink-0">{icon}</div>
            <span className="font-bold text-[15px]">{label}</span>
        </div>
    )
}

function PostAction({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick?: () => void }) {
    return (
        <button onClick={onClick} className="flex-1 flex items-center justify-center gap-2 py-2 hover:bg-gray-100 dark:hover:bg-[#3a3b3c] rounded-lg transition-colors">
            {icon}
            <span className="text-gray-500 dark:text-[#b0b3b8] font-bold text-[15px]">{label}</span>
        </button>
    )
}

function ContactItem({ student }: { student: any }) {
    return (
        <div className="flex items-center gap-3 p-2 hover:bg-gray-200 dark:hover:bg-white/10 rounded-xl cursor-pointer transition-all">
            <div className="relative h-9 w-9 shrink-0">
                <div className="h-full w-full rounded-full bg-gray-200 overflow-hidden">
                    {student.photo
                        ? <img src={student.photo} className="h-full w-full object-cover" alt="" />
                        : <div className="h-full w-full flex items-center justify-center text-gray-500 font-bold">{student.name[0]}</div>}
                </div>
                <div className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-[#31a24c] border-2 border-white dark:border-[#18191a]" />
            </div>
            <div className="flex flex-col overflow-hidden">
                <span className="font-bold text-[15px] truncate">{student.name}</span>
                <span className="text-[11px] text-gray-500 truncate">{student.rombelName}</span>
            </div>
        </div>
    )
}
