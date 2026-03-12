
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
    const rombels = await prisma.rombel.findMany({ take: 5 })
    const subjects = await prisma.subject.findMany({ take: 5 })
    console.log('Rombels:', JSON.stringify(rombels, null, 2))
    console.log('Subjects:', JSON.stringify(subjects, null, 2))
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect())
