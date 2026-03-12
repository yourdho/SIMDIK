/**
 * Migrate X DKP students → X MM rombel
 * The DKP class students actually belong to X MM (Multimedia)
 */
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()
// @ts-ignore
const prismaClass = prisma.class || (prisma as any)['class']

async function main() {
    console.log('--- Moving X DKP students → X MM ---')

    // 1. Find active semester
    const semester = await prisma.semester.findFirst({ where: { isActive: true } })
    if (!semester) throw new Error('No active semester found')

    // 2. Find the X DKP rombel
    const dkpClass = await prismaClass.findFirst({ where: { name: 'X DKP' } })
    if (!dkpClass) throw new Error('X DKP class not found')

    const dkpRombel = await prisma.rombel.findFirst({ where: { classId: dkpClass.id } })
    if (!dkpRombel) throw new Error('X DKP rombel not found')

    console.log(`Source rombel: "${dkpRombel.name}" (ID: ${dkpRombel.id})`)

    const dkpStudents = await prisma.student.findMany({ where: { rombelId: dkpRombel.id } })
    console.log(`Students to move: ${dkpStudents.length}`)

    // 3. Find or create X MM class
    const majorMM = await prisma.major.upsert({
        where: { code: 'MM' },
        update: { name: 'Multimedia' },
        create: { code: 'MM', name: 'Multimedia', description: 'Fokus pada desain grafis, video editing, dan desain web.' },
    })

    const smk = await prisma.schoollevel.findFirst({ where: { name: 'SMK' } })
    if (!smk) throw new Error('SMK school level not found')

    let mmClass = await prismaClass.findFirst({ where: { name: 'X MM' } })
    if (!mmClass) {
        mmClass = await prismaClass.create({
            data: { name: 'X MM', schoolLevelId: smk.id, majorId: majorMM.id },
        })
        console.log(`Created class: X MM`)
    } else {
        console.log(`Found existing class: X MM (ID: ${mmClass.id})`)
    }

    // 4. Find or use existing X MM rombel
    let mmRombel = await prisma.rombel.findFirst({ where: { classId: mmClass.id, semesterId: semester.id } })
    if (!mmRombel) {
        mmRombel = await prisma.rombel.create({
            data: { name: 'X MM', classId: mmClass.id, semesterId: semester.id, majorId: majorMM.id },
        })
        console.log(`Created rombel: X MM`)
    } else {
        console.log(`Found existing rombel: "${mmRombel.name}" (ID: ${mmRombel.id})`)
    }

    // 5. Move students from X DKP → X MM
    const moved = await prisma.student.updateMany({
        where: { rombelId: dkpRombel.id },
        data: { rombelId: mmRombel.id },
    })
    console.log(`✓ Moved ${moved.count} students to rombel "${mmRombel.name}"`)

    // 6. Move studenthistory too
    await prisma.studenthistory.updateMany({
        where: { rombelId: dkpRombel.id },
        data: { rombelId: mmRombel.id },
    })

    // 7. Delete empty X DKP rombel
    await prisma.rombel.delete({ where: { id: dkpRombel.id } })
    console.log(`✗ Deleted X DKP rombel`)

    // 8. Delete X DKP class
    await prismaClass.delete({ where: { id: dkpClass.id } })
    console.log(`✗ Deleted X DKP class`)

    // 9. Delete X DKP major if not used elsewhere
    const dkpMajorUsed = await prisma.rombel.count({ where: { majorId: dkpClass.majorId } })
    if (dkpMajorUsed === 0 && dkpClass.majorId) {
        await prisma.major.delete({ where: { id: dkpClass.majorId } })
        console.log(`✗ Deleted DKP major (no longer used)`)
    }

    console.log(`\n✅ Done! ${moved.count} siswa X DKP berhasil dipindahkan ke rombel "${mmRombel.name}"`)
    console.log(`\nDaftar siswa yang dipindahkan:`)
    for (const s of dkpStudents) {
        console.log(`  - ${s.name} (NIS: ${s.nis})`)
    }
}

main()
    .catch((e) => { console.error(e); process.exit(1) })
    .finally(async () => { await prisma.$disconnect() })
