"use server"

import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { revalidatePath } from "next/cache"
import fs from "fs"
import path from "path"

function saveBase64Image(base64Data: string, prefix: string, ownerId: string): string | null {
    if (!base64Data) return null
    if (!base64Data.startsWith('data:image')) return base64Data
    try {
        const matches = base64Data.match(/^data:image\/([A-Za-z-+\/]+);base64,(.+)$/)
        if (!matches || matches.length !== 3) return null
        const ext = matches[1] === 'jpeg' ? 'jpg' : matches[1]
        const buffer = Buffer.from(matches[2], 'base64')
        const uploadDir = path.join(process.cwd(), 'public', 'uploads', prefix)
        if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true })
        const filename = `${prefix}_${ownerId}_${Date.now()}.${ext}`
        fs.writeFileSync(path.join(uploadDir, filename), buffer)
        return `/uploads/${prefix}/${filename}`
    } catch (e) {
        console.error("Error saving image:", e)
        return null
    }
}

export async function getSocialFeed() {
    const session = await auth()
    if (!session) return []

    try {
        const all = await (prisma as any).student_activity.findMany({
            where: { isArchived: false, type: { notIn: ['LOGIN', 'MENU_ACCESS', 'LOGOUT', 'STORY'] } },
            include: {
                student: { include: { rombel: true, user: { select: { name: true, photo: true, bio: true } } } },
                teacher: { include: { jabatan: true, user: { select: { name: true, photo: true, bio: true } } } },
                student_taggedstudents: { include: { user: { select: { name: true, photo: true } } } },
                likes: { select: { userId: true } },
                comments: {
                    include: { user: { select: { id: true, name: true, photo: true } } },
                    orderBy: { createdAt: 'asc' },
                    take: 3
                },
                _count: { select: { views: true, likes: true, comments: true } }
            },
            orderBy: { createdAt: 'desc' },
            take: 50
        })
        const excludedTypes = ['LOGIN', 'MENU_ACCESS', 'LOGOUT', 'STORY']
        return all.filter((a: any) => !excludedTypes.includes(a.type))
    } catch {
        // Fallback: query without likes/comments if Prisma client is stale
        const all = await (prisma as any).student_activity.findMany({
            include: {
                student: { include: { rombel: true } },
                teacher: { include: { jabatan: true } },
                student_taggedstudents: true,
                _count: { select: { views: true } }
            },
            orderBy: { createdAt: 'desc' },
            take: 50
        })
        const excludedTypes = ['LOGIN', 'MENU_ACCESS', 'LOGOUT', 'STORY']
        return all.filter((a: any) => !excludedTypes.includes(a.type) && a.isArchived !== true)
    }
}

export async function toggleLike(activityId: string) {
    const session = await auth()
    if (!session) return { error: "Not authenticated" }

    const userId = session.user.id
    const existing = await (prisma as any).student_activity_like.findUnique({
        where: { activityId_userId: { activityId, userId } }
    })

    if (existing) {
        await (prisma as any).student_activity_like.delete({
            where: { activityId_userId: { activityId, userId } }
        })
        revalidatePath('/dashboard/social')
        revalidatePath('/dashboard/students')
        return { liked: false }
    } else {
        await (prisma as any).student_activity_like.create({
            data: { activityId, userId }
        })
        revalidatePath('/dashboard/social')
        revalidatePath('/dashboard/students')
        return { liked: true }
    }
}

export async function addComment(activityId: string, content: string) {
    const session = await auth()
    if (!session) return { error: "Not authenticated" }
    if (!content.trim()) return { error: "Komentar tidak boleh kosong" }

    const comment = await (prisma as any).student_activity_comment.create({
        data: { activityId, userId: session.user.id, content: content.trim() },
        include: { user: { select: { id: true, name: true, photo: true, createdAt: true, student: { select: { id: true } }, teacher: { select: { id: true } } } } }
    })
    revalidatePath('/dashboard/social')
    revalidatePath('/dashboard/students')
    return { success: true, comment }
}

export async function getComments(activityId: string) {
    const comments = await (prisma as any).student_activity_comment.findMany({
        where: { activityId },
        include: { user: { select: { id: true, name: true, photo: true, student: { select: { id: true } }, teacher: { select: { id: true } } } } },
        orderBy: { createdAt: 'asc' }
    })
    return comments
}

export async function createSocialPost(formData: FormData) {
    const session = await auth()
    if (!session) return { error: "Not authenticated" }

    const content = formData.get("content") as string
    const photoUrl = formData.get("photoUrl") as string
    const location = formData.get("location") as string

    if (!content && !photoUrl) {
        return { error: "Content or Image is required" }
    }

    try {
        const user = await prisma.user.findUnique({
            where: { id: session.user.id },
            include: {
                student: true,
                teacher: true
            }
        })

        if (!user) return { error: "User not found" }

        const ownerId = user.student?.id || user.teacher?.id || session.user.id
        const savedPhotoUrl = saveBase64Image(photoUrl, 'posts', ownerId)

        const data: any = {
            caption: content,
            photoUrl: savedPhotoUrl,
            location: location,
            type: "POST",
            date: new Date()
        }

        if (user.student) {
            data.studentId = user.student.id
        } else if (user.teacher) {
            data.teacherId = user.teacher.id
        } else if (session.user.role === 'ADMIN') {
            // Support admin posting too? Admins usually have teacher records or we can just link to a generic one
            // For now, let's see if admin has a teacher record
            if (user.teacher) {
                data.teacherId = (user.teacher as any).id
            } else {
                return { error: "Admin must have a Teacher/Staff profile to post in the social feed." }
            }
        } else {
            return { error: "Unauthorized role for posting" }
        }

        await (prisma as any).student_activity.create({
            data
        })

        revalidatePath("/dashboard/social")
        revalidatePath("/dashboard/students")
        return { success: true }
    } catch (e: any) {
        console.error("Error creating post:", e)
        return { error: e.message }
    }
}

export async function createStory(photoBase64: string) {
    const session = await auth()
    if (!session) return { error: "Not authenticated" }

    try {
        const user = await prisma.user.findUnique({
            where: { id: session.user.id },
            include: { student: true, teacher: true }
        })
        if (!user) return { error: "User not found" }

        const ownerId = user.student?.id || user.teacher?.id
        if (!ownerId) return { error: "User profile not found" }

        const photoUrl = saveBase64Image(photoBase64, 'stories', ownerId)
        if (!photoUrl) return { error: "Gagal menyimpan foto cerita" }

        const data: any = { photoUrl, type: 'STORY', caption: '' }

        if (user.student) {
            data.studentId = user.student.id
        } else if (user.teacher) {
            data.teacherId = user.teacher.id
        }

        const story = await (prisma as any).student_activity.create({ data })

        revalidatePath("/dashboard/social")
        return { success: true, story }
    } catch (e: any) {
        console.error("Error creating story:", e)
        return { error: e.message }
    }
}

export async function getStoriesFeed() {
    const session = await auth()
    if (!session) return []

    const stories = await (prisma as any).student_activity.findMany({
        where: {
            type: 'STORY',
            createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
        },
        include: {
            student: {
                include: { rombel: true, user: { select: { name: true, photo: true } } }
            },
            teacher: {
                include: { jabatan: true, user: { select: { name: true, photo: true } } }
            },
            views: {
                include: {
                    student: { select: { id: true, photo: true, nis: true, user: { select: { name: true } } } }
                },
                orderBy: { viewedAt: 'desc' }
            },
            _count: { select: { views: true } }
        },
        orderBy: { createdAt: 'desc' }
    })

    return stories
}

export async function recordStoryView(storyId: string) {
    const session = await auth()
    if (!session) return

    try {
        const user = await prisma.user.findUnique({
            where: { id: session.user.id },
            include: { student: true }
        })
        if (!user?.student) return // Only track student views for the viewer list

        await prisma.student_activity_view.upsert({
            where: {
                activityId_studentId: {
                    activityId: storyId,
                    studentId: user.student.id
                }
            },
            create: {
                activityId: storyId,
                studentId: user.student.id,
                viewedAt: new Date()
            },
            update: { viewedAt: new Date() }
        })
    } catch (e) {
        // Silent fail - view tracking is not critical
    }
}

export async function getPublicProfile(id: string, type: 'STUDENT' | 'TEACHER') {
    const session = await auth()
    if (!session) return { error: "Not authenticated" }

    try {
        let profile: any = null;
        if (type === 'STUDENT') {
            profile = await (prisma as any).student.findUnique({
                where: { id },
                include: {
                    user: { select: { id: true, name: true, photo: true, bio: true } },
                    rombel: { include: { Renamedclass: true } },
                    _count: {
                        select: {
                            activities: { where: { type: 'POST', isArchived: false } }
                        }
                    }
                }
            })
        } else {
            profile = await (prisma as any).teacher.findUnique({
                where: { id },
                include: {
                    user: { select: { id: true, name: true, photo: true, bio: true } },
                    jabatan: true,
                    _count: {
                        select: {
                            activities: { where: { type: 'POST', isArchived: false } }
                        }
                    }
                }
            })
        }

        if (!profile) return { error: "Profil tidak ditemukan" }

        const userId = profile.userId || profile.user?.id
        
        // Get follower/following count from user_follow
        const followerCount = await (prisma as any).user_follow.count({ where: { followingId: userId } })
        const followingCount = await (prisma as any).user_follow.count({ where: { followerId: userId } })

        // Check if current user is following
        const followRecord = await (prisma as any).user_follow.findUnique({
            where: {
                followerId_followingId: {
                    followerId: session.user.id,
                    followingId: userId
                }
            }
        })

        return {
            success: true,
            type,
            profile: {
                ...profile,
                _count: {
                    ...profile._count,
                    followers: followerCount,
                    following: followingCount
                }
            },
            isFollowing: !!followRecord
        }
    } catch (e: any) {
        console.error("Error getPublicProfile:", e)
        return { error: e.message }
    }
}

export async function toggleFollow(targetUserId: string) {
    const session = await auth()
    if (!session) return { error: "Not authenticated" }

    const followerId = session.user.id
    const followingId = targetUserId

    if (followerId === followingId) return { error: "Tidak bisa mengikuti diri sendiri" }

    try {
        const existing = await (prisma as any).user_follow.findUnique({
            where: { followerId_followingId: { followerId, followingId } }
        })

        if (existing) {
            await (prisma as any).user_follow.delete({
                where: { followerId_followingId: { followerId, followingId } }
            })
            return { success: true, isFollowing: false }
        } else {
            await (prisma as any).user_follow.create({
                data: { followerId, followingId }
            })
            return { success: true, isFollowing: true }
        }
    } catch (e: any) {
        return { error: e.message }
    }
}
