import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
    const perms = await prisma.permission.findMany({
        orderBy: { name: 'asc' }
    })
    console.log(`Total Permission: ${perms.length}`)
    perms.forEach(p => console.log(`- ${p.name}`))
}

main().catch(console.error).finally(() => prisma.$disconnect())
