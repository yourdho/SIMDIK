"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { auth } from "@/auth"

// Function to get Jakarta Date Midnight
function getJakartaDateIso() {
    const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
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

        // 3. Find existing attendance for today
        const existingAttendance = await (prisma as any).teacher_attendance.findFirst({
            where: {
                teacherId: teacher.id,
                date: today
            }
        })

        let type = "MASUK"
        let status = "PRESENT"
        
        // Late Logic: if after 07:30
        const jakartaTimeStr = new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Asia/Jakarta',
            hour: '2-digit', minute: '2-digit', hour12: false
        }).format(now)
        const [hours, minutes] = jakartaTimeStr.split(':').map(Number);
        
        if (hours > 7 || (hours === 7 && minutes > 30)) {
            status = "LATE"
        }

        if (existingAttendance) {
            if (existingAttendance.checkIn && !existingAttendance.checkOut) {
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
            // New check in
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
            ? `Absensi ${status === 'LATE' ? 'Terlambat' : 'Berhasil'}. Selamat pagi Bapak Ibu ${teacher.name}.` 
            : `Hati-hati di jalan Bapak Ibu ${teacher.name}. Sampai jumpa besok.`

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
