import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
    console.log('--- Cleaning Up Unused Data (With Dependency Handling) ---')

    const keepCodes = ['ATPH', 'MM', 'DPIB']

    // Find majors to KEEP
    const majorsToKeep = await prisma.major.findMany({
        where: { code: { in: keepCodes } }
    })
    const keepIds = majorsToKeep.map(m => m.id)

    if (keepIds.length === 0) {
        console.log('Error: Target majors (ATPH, MM, DPIB) not found.')
        return
    }

    // Choose ONE fallback rombel for students
    const fallbackRombel = await prisma.rombel.findFirst({
        where: { majorId: { in: keepIds } }
    })

    if (!fallbackRombel) {
        console.log('Error: Fallback rombel not found.')
        return
    }

    console.log(`Fallback Rombel for students: ${fallbackRombel.name}`)

    // 1. Reassign students to fallback rombel
    await prisma.student.updateMany({
        data: { rombelId: fallbackRombel.id }
    })
    console.log('Reassigned students.')

    // 2. Delete dependencies of rombels to be deleted
    const majorsToDelete = await prisma.major.findMany({
        where: { code: { notIn: keepCodes } }
    })
    const deleteMajorIds = majorsToDelete.map(m => m.id)

    const rombelsToDelete = await prisma.rombel.findMany({
        where: {
            OR: [
                { majorId: { in: deleteMajorIds } },
                { name: { contains: 'RPL' } },
                { name: { contains: 'TKJ' } },
                { name: { contains: 'AKL' } }
            ]
        }
    })
    const deleteRombelIds = rombelsToDelete.map(r => r.id)

    if (deleteRombelIds.length > 0) {
        await prisma.lessonattendance.deleteMany({ where: { schedule: { rombelId: { in: deleteRombelIds } } } })
        await prisma.attendance.deleteMany({ where: { student: { rombelId: { in: deleteRombelIds } } } }) // Students were moved but attendance records might link via student
        // Actually simpler: delete ALL attendance/schedules if it's a reset.
        await prisma.schedule.deleteMany({ where: { rombelId: { in: deleteRombelIds } } })
        await prisma.rombel.deleteMany({ where: { id: { in: deleteRombelIds } } })
        console.log(`Deleted ${deleteRombelIds.length} Rombels.`)
    }

    // 3. Delete unused Classes
    const classesDeleted = await prisma.class.deleteMany({
        where: {
            OR: [
                { majorId: { in: deleteMajorIds } },
                { name: { contains: 'RPL' } },
                { name: { contains: 'TKJ' } },
                { name: { contains: 'AKL' } }
            ]
        }
    })
    console.log(`Deleted ${classesDeleted.count} Classes.`)

    // 4. Delete unused Majors
    const majorsDeleted = await prisma.major.deleteMany({
        where: { id: { in: deleteMajorIds } }
    })
    console.log(`Deleted ${majorsDeleted.count} Majors.`)

    console.log('--- Cleanup Completed ---')
}

main().catch(e => {
    console.error(e)
    process.exit(1)
}).finally(async () => {
    await prisma.$disconnect()
})
