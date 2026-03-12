import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
    const users = await prisma.user.findMany({
        where: {
            OR: [
                { username: { contains: 'markan' } },
                { name: { contains: 'Markan' } }
            ]
        },
        select: { username: true, name: true, role: { select: { name: true } } }
    })
    console.log('Similar users found:')
    console.log(JSON.stringify(users, null, 2))
}

main().catch(console.error).finally(() => prisma.$disconnect())
