const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
  const teachersWithNullUser = await prisma.teacher.findMany({
    where: { userId: null },
    select: { id: true, name: true }
  })
  console.log('Teachers with null userId:', JSON.stringify(teachersWithNullUser, null, 2))
  
  const teachersWithUser = await prisma.teacher.findMany({
    where: { NOT: { userId: null } },
    select: { id: true, name: true, userId: true }
  })
  console.log('Teachers with userId:', JSON.stringify(teachersWithUser, null, 2))
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
