/**
 * Rename NIS for former X DKP students (now in X MM)
 * 26XDKPxxx → 26XMMxxx
 * Also updates user.username since it equals NIS
 */
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log('--- Renaming NIS: 26XDKPxxx → 26XMMxxx ---')

    // Find all former DKP students by NIS prefix, ordered so numbering stays consistent
    const dkpStudents = await prisma.student.findMany({
        where: { nis: { startsWith: '26XDKP' } },
        orderBy: { nis: 'asc' },
        include: { user: true },
    })

    console.log(`Found ${dkpStudents.length} students to rename\n`)

    let count = 0
    for (let i = 0; i < dkpStudents.length; i++) {
        const student = dkpStudents[i]
        const oldNis = student.nis
        const newNis = `26XMM${String(i + 1).padStart(3, '0')}`

        // Check if new NIS already taken
        const conflict = await prisma.student.findUnique({ where: { nis: newNis } })
        if (conflict) {
            console.log(`⚠ Conflict: ${newNis} already exists — skipping ${student.name}`)
            continue
        }

        // Update student NIS
        await prisma.student.update({
            where: { id: student.id },
            data: { nis: newNis },
        })

        // Update user username (which equals NIS)
        if (student.user) {
            const usernameConflict = await prisma.user.findUnique({ where: { username: newNis } })
            if (!usernameConflict) {
                await prisma.user.update({
                    where: { id: student.user.id },
                    data: { username: newNis },
                })
            }
        }

        console.log(`✓ ${student.name}: ${oldNis} → ${newNis}`)
        count++
    }

    console.log(`\n✅ Done! Renamed ${count} students.`)
}

main()
    .catch((e) => { console.error(e); process.exit(1) })
    .finally(async () => { await prisma.$disconnect() })
