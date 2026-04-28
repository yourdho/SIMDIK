"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { UserSchema } from "@/lib/schemas"
import bcrypt from "bcryptjs"

export async function getStaff(filters: { 
    search?: string, 
    jabatanId?: string, 
    page?: number, 
    pageSize?: number 
} = {}) {
    try {
        const { search, jabatanId } = filters;
        const page = Math.max(1, filters.page || 1);
        const pageSize = Math.max(1, filters.pageSize || 10);
        const skip = (page - 1) * pageSize;
        
        const db = prisma as any;
        const Teacher = db.teacher || db.Teacher;
        
        const where: any = {};
        if (search) {
            where.OR = [
                { name: { contains: search } },
                { nip: { contains: search } },
                { nik: { contains: search } },
                { user: { username: { contains: search } } }
            ];
        }
        if (jabatanId && jabatanId !== 'all') {
            where.jabatanId = jabatanId;
        }

        const [staff, total] = await Promise.all([
            Teacher.findMany({
                where,
                include: {
                    user: {
                        include: { role: true }
                    },
                    jabatan: true
                },
                orderBy: {
                    name: 'asc'
                },
                skip,
                take: pageSize
            }),
            Teacher.count({ where })
        ]);

        return {
            staff,
            pagination: {
                page,
                pageSize,
                total,
                totalPages: Math.ceil(total / pageSize)
            }
        };
    } catch (error) {
        console.error("Error fetching staff:", error);
        return {
            staff: [],
            pagination: { page: 1, pageSize: 10, total: 0, totalPages: 0 }
        };
    }
}


export async function getJabatans() {
    try {
        const db = prisma as any;
        const Jabatan = db.jabatan || db.Jabatan;
        if (!Jabatan) {
            // Raw fallback if client is totally out of sync
            return await prisma.$queryRawUnsafe("SELECT * FROM jabatan ORDER BY name ASC").catch(() => []);
        }
        return await Jabatan.findMany({
            orderBy: { name: 'asc' }
        })
    } catch (error) {
        console.error("Error fetching jabatans:", error)
        return []
    }
}

export async function getTeachers() {
    try {
        const db = prisma as any;
        const Teacher = db.teacher || db.Teacher;
        return await Teacher.findMany({
            include: { user: { include: { role: true } } },
            orderBy: { name: 'asc' }
        })
    } catch (error) {
        console.error("Error fetching teachers:", error)
        return []
    }
}

export async function getRoles() {
    try {
        return await prisma.role.findMany({
            where: { NOT: { name: 'SISWA' } },
            orderBy: { name: 'asc' }
        })
    } catch (error) {
        console.error("Error fetching roles:", error)
        return []
    }
}

export async function getAvailableUsers() {
    try {
        return await prisma.user.findMany({
            where: {
                teacher: null,
                student: null,
                role: { name: { not: 'SISWA' } }
            },
            include: { role: true },
            orderBy: { username: 'asc' }
        });
    } catch (error) {
        console.error("Error fetching available users:", error);
        return [];
    }
}

export async function createStaff(data: z.infer<typeof UserSchema>) {
    try {
        let userId = data.existingUserId || null

        if (!userId && data.username && data.password && data.roleId) {
            const existing = await prisma.user.findUnique({
                where: { username: data.username }
            })

            if (existing) return { error: "Username sudah digunakan" }

            const hashedPassword = await bcrypt.hash(data.password, 10)
            const newUser = await prisma.user.create({
                data: {
                    username: data.username,
                    password: hashedPassword,
                    name: data.name,
                    roleId: data.roleId
                }
            })
            userId = newUser.id
        }

        const db = prisma as any;
        const Teacher = db.teacher || db.Teacher;

        // Check NIP uniqueness if provided
        if (data.nip) {
            const existingNip = await Teacher.findFirst({
                where: { nip: data.nip.trim() }
            });
            if (existingNip) return { error: "NIP sudah digunakan oleh staf lain" };
        }

        // Check NIK uniqueness if provided
        if (data.nik) {
            const existingNik = await Teacher.findFirst({
                where: { nik: data.nik.trim() }
            });
            if (existingNik) return { error: "NIK sudah digunakan oleh staf lain" };
        }

        await Teacher.create({
            data: {
                name: data.name,
                user: userId ? { connect: { id: userId } } : undefined,
                jabatan: data.jabatanId ? { connect: { id: data.jabatanId } } : undefined,
                nip: data.nip?.trim() || null,
                nik: data.nik?.trim() || null,
                gender: data.gender || null,
                pob: data.pob || null,
                dob: data.dob || null,
                religion: data.religion || null,
                nationality: data.nationality || "WNI",
                phone: data.phone?.trim() || null,
                address: data.address?.trim() || null,
                maritalStatus: data.maritalStatus || null
            }
        })

        revalidatePath("/dashboard/staff")
        revalidatePath("/dashboard/master")
        return { success: true }
    } catch (error: any) {
        console.error("Error creating staff:", error)
        return { error: error.message || "Gagal membuat data staff" }
    }
}

export async function updateStaff(id: string, data: z.infer<typeof UserSchema>) {
    try {
        const db = prisma as any;
        const Teacher = db.teacher || db.Teacher;
        const teacher = await Teacher.findUnique({ 
            where: { id }, 
            include: { user: true } 
        });

        if (!teacher) return { error: "Guru tidak ditemukan" }

        await prisma.$transaction(async (tx) => {
            const txx = tx as any;
            const TeacherTx = txx.teacher || txx.Teacher;
            let userId: string | null = null;

            if (data.existingUserId) {
                // Case: Linking to an existing user
                userId = data.existingUserId;
                // Optional: Update that user's name/role if they changed in the sub-form
                const updateData: any = { name: data.name };
                if (data.roleId) updateData.roleId = data.roleId;
                if (data.username) updateData.username = data.username;
                if (data.password) updateData.password = await bcrypt.hash(data.password, 10);
                await tx.user.update({ where: { id: userId as string }, data: updateData });
            } else if (data.username && data.username !== "-") {
                // Case: Creating a new account or updating current linked account via username field
                if (teacher.userId) {
                    userId = teacher.userId;
                    const updateData: any = { username: data.username, name: data.name };
                    if (data.roleId) updateData.roleId = data.roleId;
                    if (data.password) updateData.password = await bcrypt.hash(data.password, 10);
                    await tx.user.update({ where: { id: userId as string }, data: updateData });
                } else {
                    if (!data.password || !data.roleId) throw new Error("Password & Role wajib diisi untuk membuat akun baru");
                    const newUser = await tx.user.create({
                        data: {
                            username: data.username,
                            password: await bcrypt.hash(data.password, 10),
                            name: data.name,
                            roleId: data.roleId
                        }
                    });
                    userId = newUser.id;
                }
            } else {
                // Case: userMode is "none"
                userId = null;
            }

            // Check NIP uniqueness if provided
            if (data.nip) {
                const existingNip = await TeacherTx.findFirst({
                    where: { nip: data.nip.trim(), NOT: { id } }
                });
                if (existingNip) throw new Error("NIP sudah digunakan oleh staf lain");
            }

            // Check NIK uniqueness if provided
            if (data.nik) {
                const existingNik = await TeacherTx.findFirst({
                    where: { nik: data.nik.trim(), NOT: { id } }
                });
                if (existingNik) throw new Error("NIK sudah digunakan oleh staf lain");
            }

            await TeacherTx.update({
                where: { id },
                data: {
                    name: data.name,
                    user: userId ? { connect: { id: userId } } : { disconnect: true },
                    jabatan: data.jabatanId ? { connect: { id: data.jabatanId } } : { disconnect: true },
                    nip: data.nip?.trim() || null,
                    nik: data.nik?.trim() || null,
                    gender: data.gender || null,
                    pob: data.pob || null,
                    dob: data.dob || null,
                    religion: data.religion || null,
                    nationality: data.nationality || "WNI",
                    phone: data.phone?.trim() || null,
                    address: data.address?.trim() || null,
                    maritalStatus: data.maritalStatus || null
                }
            })
        })

        revalidatePath("/dashboard/staff")
        revalidatePath("/dashboard/master")
        return { success: true }
    } catch (error: any) {
        console.error("Error updating staff:", error)
        return { error: error.message || "Gagal memperbarui data" }
    }
}

export async function deleteStaff(id: string) {
    try {
        const db = prisma as any;
        const Teacher = db.teacher || db.Teacher;
        const teacher = await Teacher.findUnique({ 
            where: { id }, 
            include: { user: true, rombel: true, schedule: true } 
        });

        if (!teacher) return { error: "Guru tidak ditemukan" }

        if (teacher.rombel.length > 0 || teacher.schedule.length > 0) {
            return { error: "Tidak bisa menghapus: Guru memiliki jadwal aktif atau sebagai Wali Kelas" }
        }

        await prisma.$transaction(async (tx) => {
            const txx = tx as any;
            const TeacherTx = txx.teacher || txx.Teacher;
            if (teacher.userId) await tx.user.delete({ where: { id: teacher.userId } })
            await TeacherTx.delete({ where: { id: id } })
        })

        revalidatePath("/dashboard/staff")
        revalidatePath("/dashboard/master")
        return { success: true }
    } catch (error: any) {
        console.error("Error deleting staff:", error)
        return { error: error.message || "Gagal menghapus data" }
    }
}

// ==========================================
// MASTER JABATAN CRUD
// ==========================================

export async function createJabatan(name: string) {
    try {
        const db = prisma as any;
        const Jabatan = db.jabatan || db.Jabatan;
        await Jabatan.create({ data: { name: name.trim() } })
        revalidatePath("/dashboard/staff")
        return { success: true }
    } catch (error: any) {
        if (error.code === 'P2002') return { error: "Nama jabatan ini sudah ada" }
        return { error: "Gagal membuat jabatan" }
    }
}

export async function updateJabatan(id: string, name: string) {
    try {
        const db = prisma as any;
        const Jabatan = db.jabatan || db.Jabatan;
        await Jabatan.update({
            where: { id },
            data: { name: name.trim() }
        })
        revalidatePath("/dashboard/staff")
        return { success: true }
    } catch (error: any) {
        if (error.code === 'P2002') return { error: "Nama jabatan ini sudah ada" }
        return { error: "Gagal memperbarui jabatan" }
    }
}

export async function deleteJabatan(id: string) {
    try {
        const db = prisma as any;
        const Jabatan = db.jabatan || db.Jabatan;
        
        // Cek apakah dipakai oleh staff
        const jabatan = await Jabatan.findUnique({
            where: { id },
            include: { teachers: true }
        })

        if (!jabatan) return { error: "Jabatan tidak ditemukan" }
        if (jabatan.teachers.length > 0) {
            return { error: `Tidak bisa menghapus: Jabatan ini sedang dipakai oleh ${jabatan.teachers.length} pegawai.` }
        }

        await Jabatan.delete({ where: { id } })
        revalidatePath("/dashboard/staff")
        return { success: true }
    } catch (error: any) {
        return { error: "Gagal menghapus jabatan" }
    }
}
