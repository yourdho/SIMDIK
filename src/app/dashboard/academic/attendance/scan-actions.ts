"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { auth } from "@/auth"
import { triggerAttendanceNotification } from "@/lib/whatsapp"

export async function submitAttendanceScan(nis: string) {
    const session = await auth()
    if (!session) return { success: false, message: "Terjadi kesalahan: Sesi berakhir", voiceCommand: "Terjadi kesalahan: Sesi berakhir" }

    try {
        // 1. Find Student by NIS
        const student = await prisma.student.findUnique({
            where: { nis },
            select: {
                id: true,
                name: true,
                rombel: {
                    select: { name: true }
                }
            }
        })

        if (!student) {
            return { 
                success: false, 
                message: "Gagal: Siswa tidak ditemukan",
                voiceCommand: "Gagal: Siswa tidak ditemukan"
            }
        }

        // 2. Get Today's Date (Normalized to 00:00:00)
        const now = new Date()
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())

        // 3. Find existing attendance for today
        const existingAttendance = await prisma.attendance.findUnique({
            where: {
                studentId_date: {
                    studentId: student.id,
                    date: today
                }
            }
        })

        let type = "MASUK"
        let status = "HADIR"

        if (existingAttendance) {
            if (existingAttendance.checkIn && !existingAttendance.checkOut) {
                // Already checked in, now check out
                await prisma.attendance.update({
                    where: { id: existingAttendance.id },
                    data: { 
                        checkOut: now,
                        status: "PRESENT" 
                    }
                })
                triggerAttendanceNotification(existingAttendance.id, 'KELUAR')
                type = "KELUAR"
            } else if (existingAttendance.checkIn && existingAttendance.checkOut) {
                return {
                    success: true,
                    message: `${student.name} sudah melakukan absensi masuk dan keluar hari ini.`,
                    studentName: student.name,
                    rombel: student.rombel?.name,
                    type: "SUDAH_LENGKAP",
                    voiceCommand: `Absensi lengkap. Halo ${student.name}, kamu sudah absen masuk dan keluar.`
                }
            }
        } else {
            // New check in
            const newAtt = await prisma.attendance.create({
                data: {
                    studentId: student.id,
                    date: today,
                    checkIn: now,
                    status: "PRESENT"
                }
            })
            triggerAttendanceNotification(newAtt.id, 'MASUK')
            type = "MASUK"
        }

        revalidatePath("/dashboard/academic/attendance")
        
        const voiceMessage = type === "MASUK" 
            ? `Absensi berhasil. Selamat pagi ${student.name}.` 
            : `Absensi berhasil. Hati-hati di jalan ${student.name}.`

        return {
            success: true,
            message: `Berhasil Absen ${type}: ${student.name}`,
            studentName: student.name,
            rombel: student.rombel?.name,
            type,
            voiceCommand: voiceMessage
        }

    } catch (error: any) {
        console.error("Attendance Scan Error:", error)
        return { 
            success: false, 
            message: "Gagal: Terjadi kesalahan sistem",
            voiceCommand: "Gagal: Terjadi kesalahan sistem"
        }
    }
}
