const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
  const teacher = await prisma.teacher.findFirst({
    where: { name: { contains: 'Cecep Herlan' } },
    include: { user: true }
  })
  console.log('Teacher Profile:', JSON.stringify(teacher, null, 2))
  
  const allUsers = await prisma.user.findMany({
    where: { name: { contains: 'Cecep Herlan' } }
  })
  console.log('User Records:', JSON.stringify(allUsers, null, 2))
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
