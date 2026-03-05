import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
    try {
        const studentCount = await prisma.student.count()
        console.log('Total students:', studentCount)
        const userCount = await prisma.user.count()
        console.log('Total users:', userCount)
        const students = await prisma.student.findMany({ take: 5, include: { user: true } })
        console.log('Sample students:', JSON.stringify(students, null, 2))
    } catch (e) {
        console.error('Error:', e)
    } finally {
        await prisma.$disconnect()
    }
}

main()
