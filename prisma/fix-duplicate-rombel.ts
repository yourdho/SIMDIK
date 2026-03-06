/**
 * Fix duplicate rombels: for each class that has multiple rombels in the active semester,
 * keep the OLDEST rombel (the pre-existing one), move all students to it, then delete duplicates.
 */
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()
// @ts-ignore
const prismaClass = prisma.class || (prisma as any)['class']

async function main() {
    console.log('--- Fixing Duplicate Rombels ---')

    // Get all classes
    const classes = await prismaClass.findMany({ include: { rombel: true } })

    let totalMoved = 0
    let totalDeleted = 0

    for (const cls of classes) {
        const rombels = await prisma.rombel.findMany({
            where: { classId: cls.id },
            orderBy: { createdAt: 'asc' }, // oldest first
            include: { student: true },
        })

        if (rombels.length <= 1) continue // no duplicates

        console.log(`\nClass: ${cls.name} → ${rombels.length} rombels found`)

        // The FIRST (oldest) is the original - keep it
        const original = rombels[0]
        const duplicates = rombels.slice(1)

        console.log(`  ✓ Keep: "${original.name}" (ID: ${original.id}, students: ${original.student.length})`)

        for (const dup of duplicates) {
            console.log(`  ↓ Merging: "${dup.name}" (ID: ${dup.id}, students: ${dup.student.length})`)

            // Move all students from duplicate rombel to original
            if (dup.student.length > 0) {
                const moved = await prisma.student.updateMany({
                    where: { rombelId: dup.id },
                    data: { rombelId: original.id },
                })
                console.log(`    → Moved ${moved.count} students to "${original.name}"`)
                totalMoved += moved.count
            }

            // Move studenthistory records too
            await prisma.studenthistory.updateMany({
                where: { rombelId: dup.id },
                data: { rombelId: original.id },
            })

            // Move schedule records
            await prisma.schedule.updateMany({
                where: { rombelId: dup.id },
                data: { rombelId: original.id },
            })

            // Move exam_session_rombel (skip if causes unique conflict - handled below)
            try {
                await (prisma as any).exam_session_rombel.updateMany({
                    where: { rombelId: dup.id },
                    data: { rombelId: original.id },
                })
            } catch (_) {
                // delete if conflict
                await (prisma as any).exam_session_rombel.deleteMany({
                    where: { rombelId: dup.id },
                })
            }

            // Now delete the empty duplicate rombel
            await prisma.rombel.delete({ where: { id: dup.id } })
            console.log(`    ✗ Deleted duplicate rombel: "${dup.name}"`)
            totalDeleted++
        }
    }

    console.log(`\n--- Done! Moved ${totalMoved} students, Deleted ${totalDeleted} duplicate rombels ---`)
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
