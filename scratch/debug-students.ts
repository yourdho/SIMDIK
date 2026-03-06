import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
    const students = await prisma.student.findMany({
        take: 5,
        select: { id: true, name: true }
    })
    console.log("Current Students in DB:")
    console.log(JSON.stringify(students, null, 2))
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect())
