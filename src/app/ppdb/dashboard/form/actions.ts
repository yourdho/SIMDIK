"use server"

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"

export async function getCandidateData() {
    const session = await auth()
    if (!session?.user?.id) return null

    const userRow = await prisma.user.findUnique({ where: { id: session.user.id } })
    if (!userRow) return null

    // Get the student record
    const students: any[] = await prisma.$queryRaw`SELECT id FROM ppdb_student WHERE nik = ${userRow.username}`
    if (students.length === 0) return null

    const studentId = students[0].id

    // Fetch existing data to populate the form
    const data: any[] = await prisma.$queryRaw`
        SELECT 
            s.id, s.gender, s.placeOfBirth, s.dateOfBirth, s.religion, s.citizenship, s.childOrder as anakKe, s.numberOfSiblings as jumlahSaudara,
            a.fullAddress, a.rt, a.rw, a.village, a.subDistrict as district, a.city, a.province, a.postalCode, a.distanceToSchool,
            p.fatherName, p.fatherNik, p.fatherOccupation as fatherJob, p.fatherEducation, p.fatherIncome,
            p.motherName, p.motherNik, p.motherOccupation as motherJob, p.motherEducation, p.motherIncome, p.guardianPhone,
            ps.schoolName, ps.npsn, ps.graduationYear, ps.unScore,
            r.registrationPath, r.majorChoiceId
        FROM ppdb_student s
        LEFT JOIN ppdb_address a ON s.id = a.studentId
        LEFT JOIN ppdb_parent p ON s.id = p.studentId
        LEFT JOIN ppdb_previous_school ps ON s.id = ps.studentId
        LEFT JOIN ppdb_registration_detail r ON s.id = r.studentId
        WHERE s.id = ${studentId}
    `
    
    // Fetch master data for the form
    const schoolLevels = await prisma.schoollevel.findMany()
    const majors = await prisma.major.findMany()

    if (data.length === 0) return { id: studentId, schoolLevels, majors }

    // Format date correctly for input type="date"
    const row = data[0]
    if (row.dateOfBirth) {
        row.dateOfBirth = new Date(row.dateOfBirth).toISOString().split('T')[0]
    }
    
    return { ...row, schoolLevels, majors }
}

export async function savePpdbCompleteData(studentId: string, formData: any) {
    try {
        const session = await auth()
        if (!session?.user?.id) throw new Error("Unauthorized")

        await prisma.$transaction(async (tx) => {
            // 1. Update Student Personal Data
            await tx.$executeRaw`
                UPDATE ppdb_student SET 
                    gender = ${formData.gender}, 
                    placeOfBirth = ${formData.placeOfBirth}, 
                    dateOfBirth = ${formData.dateOfBirth ? new Date(formData.dateOfBirth) : null}, 
                    religion = ${formData.religion}, 
                    citizenship = ${formData.citizenship}, 
                    childOrder = ${Number(formData.anakKe) || 1}, 
                    numberOfSiblings = ${Number(formData.jumlahSaudara) || 1},
                    updatedAt = NOW()
                WHERE id = ${studentId}
            `

            // 2. Upsert Address
            const existingAddress: any[] = await tx.$queryRaw`SELECT id FROM ppdb_address WHERE studentId = ${studentId}`
            if (existingAddress.length > 0) {
                await tx.$executeRaw`
                    UPDATE ppdb_address SET 
                        fullAddress = ${formData.fullAddress}, rt = ${formData.rt}, rw = ${formData.rw}, 
                        village = ${formData.village}, subDistrict = ${formData.district}, city = ${formData.city}, 
                        province = ${formData.province}, postalCode = ${formData.postalCode}, 
                        distanceToSchool = ${formData.distanceToSchool ? Number(formData.distanceToSchool) : null}, updatedAt = NOW()
                    WHERE studentId = ${studentId}
                `
            } else {
                await tx.$executeRaw`
                    INSERT INTO ppdb_address (id, studentId, fullAddress, rt, rw, village, subDistrict, city, province, postalCode, distanceToSchool, createdAt, updatedAt)
                    VALUES (${Math.random().toString(36).substring(7)}, ${studentId}, ${formData.fullAddress}, ${formData.rt}, ${formData.rw}, 
                            ${formData.village}, ${formData.district}, ${formData.city}, ${formData.province}, ${formData.postalCode}, ${formData.distanceToSchool ? Number(formData.distanceToSchool) : null}, NOW(), NOW())
                `
            }

            // 3. Upsert Parent
            const existingParent: any[] = await tx.$queryRaw`SELECT id FROM ppdb_parent WHERE studentId = ${studentId}`
            if (existingParent.length > 0) {
                await tx.$executeRaw`
                    UPDATE ppdb_parent SET 
                        fatherName = ${formData.fatherName}, fatherNik = ${formData.fatherNik}, fatherOccupation = ${formData.fatherJob}, 
                        fatherEducation = ${formData.fatherEducation}, fatherIncome = ${formData.fatherIncome},
                        motherName = ${formData.motherName}, motherNik = ${formData.motherNik}, motherOccupation = ${formData.motherJob}, 
                        motherEducation = ${formData.motherEducation}, motherIncome = ${formData.motherIncome},
                        guardianPhone = ${formData.guardianPhone}, updatedAt = NOW()
                    WHERE studentId = ${studentId}
                `
            } else {
                await tx.$executeRaw`
                    INSERT INTO ppdb_parent (id, studentId, fatherName, fatherNik, fatherOccupation, fatherEducation, fatherIncome, motherName, motherNik, motherOccupation, motherEducation, motherIncome, guardianPhone, createdAt, updatedAt)
                    VALUES (${Math.random().toString(36).substring(7)}, ${studentId}, ${formData.fatherName}, ${formData.fatherNik}, ${formData.fatherJob}, ${formData.fatherEducation}, ${formData.fatherIncome},
                            ${formData.motherName}, ${formData.motherNik}, ${formData.motherJob}, ${formData.motherEducation}, ${formData.motherIncome}, ${formData.guardianPhone}, NOW(), NOW())
                `
            }

            // 4. Upsert Previous School
            const existingSchool: any[] = await tx.$queryRaw`SELECT id FROM ppdb_previous_school WHERE studentId = ${studentId}`
            if (existingSchool.length > 0) {
                await tx.$executeRaw`
                    UPDATE ppdb_previous_school SET 
                        schoolName = ${formData.schoolName}, npsn = ${formData.npsn}, 
                        graduationYear = ${String(formData.graduationYear)}, unScore = ${formData.unScore ? Number(formData.unScore) : null}, updatedAt = NOW()
                    WHERE studentId = ${studentId}
                `
            } else {
                await tx.$executeRaw`
                    INSERT INTO ppdb_previous_school (id, studentId, schoolName, npsn, graduationYear, unScore, createdAt, updatedAt)
                    VALUES (${Math.random().toString(36).substring(7)}, ${studentId}, ${formData.schoolName}, ${formData.npsn}, ${String(formData.graduationYear)}, ${formData.unScore ? Number(formData.unScore) : null}, NOW(), NOW())
                `
            }

            // 5. Update Registration Detail
            await tx.$executeRaw`
                UPDATE ppdb_registration_detail SET 
                    registrationPath = ${formData.registrationPath || "ZONASI"},
                    majorChoiceId = ${formData.majorChoiceId || null},
                    secondMajorChoiceId = ${formData.secondMajorChoiceId || null},
                    schoolLevelId = ${formData.schoolLevelId || null},
                    updatedAt = NOW()
                WHERE studentId = ${studentId}
            `
        })

        return { success: true }
    } catch (error: any) {
        console.error("Save Error:", error)
        return { error: "Gagal menyimpan data: " + error.message }
    }
}
