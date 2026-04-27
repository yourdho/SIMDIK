"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { auth } from "@/auth"

// Function to get Jakarta Date Midnight
function getJakartaDateIso() {
    const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: (process.env.NEXT_PUBLIC_TIMEZONE || (process.env.NEXT_PUBLIC_TIMEZONE || 'Asia/Jakarta')) }).format(new Date())
    return new Date(todayStr + 'T00:00:00.000Z')
}

export async function submitTeacherAttendanceScan(nip: string) {
    const session = await auth()
    if (!session) return { success: false, message: "Terjadi kesalahan: Sesi berakhir", voiceCommand: "Terjadi kesalahan: Sesi berakhir" }

    try {
        // 1. Find Teacher by NIP (or fallback to ID if NIP is not provided but scan sends it)
        const teacher = await (prisma as any).teacher.findFirst({
            where: {
                OR: [
                    { nip: nip },
                    { id: nip }
                ]
            },
            select: {
                id: true,
                name: true,
                photo: true,
                jabatan: {
                    select: { name: true }
                }
            }
        })

        if (!teacher) {
            return { 
                success: false, 
                message: "Gagal: Guru/Staff tidak ditemukan",
                voiceCommand: "Gagal: Pegawai tidak dikenal"
            }
        }

        // 2. Get Today's Date (Jakarta ISO)
        const today = getJakartaDateIso()
        const now = new Date()
        const dayOfWeek = now.getDay() === 0 ? 7 : now.getDay()

        // 3. Get School Profile for default times
        const profile = await (prisma as any).schoolprofile.findFirst()

        // 4. Get Today's Schedules for the teacher
        const schedules = await (prisma as any).schedule.findMany({
            where: {
                teacherId: teacher.id,
                dayOfWeek: dayOfWeek
            },
            orderBy: { startTime: 'asc' }
        })

        // 5. Determine thresholds
        let lateThresholdStr = profile?.teacherLateTime || "07:00"
        let checkoutThresholdStr = profile?.teacherCheckOutTime || "15:30"
        const hasSchedule = schedules.length > 0
        let firstLessonStart = ""
        let lastLessonEnd = ""

        if (hasSchedule) {
            firstLessonStart = schedules[0].startTime
            lastLessonEnd = schedules[schedules.length - 1].endTime
            
            // Calculate lateThreshold: 15 minutes before firstLessonStart
            const [h, m] = firstLessonStart.split(':').map(Number)
            let totalMinutes = h * 60 + m - 15
            const lateH = Math.floor(totalMinutes / 60)
            const lateM = totalMinutes % 60
            lateThresholdStr = `${String(lateH).padStart(2, '0')}:${String(lateM).padStart(2, '0')}`
            
            checkoutThresholdStr = lastLessonEnd
        }

        // Current Time in Jakarta (HH:mm)
        const jakartaTimeStr = new Intl.DateTimeFormat('en-GB', {
            timeZone: (process.env.NEXT_PUBLIC_TIMEZONE || (process.env.NEXT_PUBLIC_TIMEZONE || 'Asia/Jakarta')),
            hour: '2-digit', minute: '2-digit', hour12: false
        }).format(now)

        // 6. Find existing attendance for today
        const existingAttendance = await (prisma as any).teacher_attendance.findFirst({
            where: {
                teacherId: teacher.id,
                date: today
            }
        })

        let type = "MASUK"
        let status = "PRESENT"

        if (existingAttendance) {
            if (existingAttendance.checkIn && !existingAttendance.checkOut) {
                // Check if checkout is allowed
                if (jakartaTimeStr < checkoutThresholdStr) {
                    const message = hasSchedule 
                        ? `Gagal: Belum waktunya pulang. Jam terakhir Anda selesai pukul ${lastLessonEnd}.`
                        : `Gagal: Belum waktunya pulang. Jam pulang pegawai adalah pukul ${checkoutThresholdStr}.`
                    
                    return {
                        success: false,
                        message,
                        teacherName: teacher.name,
                        jabatan: teacher.jabatan?.name,
                        type: "BELUM_WAKTUNYA_PULANG",
                        photo: teacher.photo,
                        voiceCommand: `Gagal. Halo ${teacher.name}, Anda belum bisa absen pulang sebelum jam ${checkoutThresholdStr}.`
                    }
                }

                // Already checked in, now check out
                await (prisma as any).teacher_attendance.update({
                    where: { id: existingAttendance.id },
                    data: { 
                        checkOut: now
                    }
                })
                type = "KELUAR"
            } else if (existingAttendance.checkIn && existingAttendance.checkOut) {
                return {
                    success: true,
                    message: `${teacher.name} sudah melakukan absensi masuk dan keluar hari ini.`,
                    teacherName: teacher.name,
                    jabatan: teacher.jabatan?.name,
                    type: "SUDAH_LENGKAP",
                    photo: teacher.photo,
                    voiceCommand: `Absensi lengkap. Halo ${teacher.name}, Anda sudah absen masuk dan keluar hari ini.`
                }
            }
        } else {
            // New check in - Determine if LATE
            if (jakartaTimeStr > lateThresholdStr) {
                status = "LATE"
            }

            await (prisma as any).teacher_attendance.create({
                data: {
                    teacherId: teacher.id,
                    date: today,
                    checkIn: now,
                    status: status
                }
            })
            type = "MASUK"
        }

        revalidatePath("/dashboard/staff/attendance")
        
        const voiceMessage = type === "MASUK" 
            ? `Absensi ${status === 'LATE' ? 'Terlambat' : 'Berhasil'}. Selamat pagi ${teacher.name}.` 
            : `Hati-hati di jalan ${teacher.name}. Sampai jumpa besok.`

        return {
            success: true,
            message: `Berhasil Absen ${type}: ${teacher.name}`,
            teacherName: teacher.name,
            jabatan: teacher.jabatan?.name,
            type,
            status,
            photo: teacher.photo,
            voiceCommand: voiceMessage
        }

    } catch (error: any) {
        console.error("Teacher Attendance Scan Error:", error)
        return { 
            success: false, 
            message: "Gagal: Terjadi kesalahan sistem",
            voiceCommand: "Gagal: Terjadi kesalahan sistem"
        }
    }
}
