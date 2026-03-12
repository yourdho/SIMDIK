
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
    const users = await prisma.user.findMany({
        where: {
            name: {
                contains: 'Ranran'
            }
        },
        include: {
            teacher: true
        }
    })
    console.log('Users matching Ranran and their teachers:', JSON.stringify(users, null, 2))
    
    // Also look for teachers specifically
    const teachers = await prisma.teacher.findMany({
        where: {
            name: {
                contains: 'Ranran'
            }
        }
    })
    console.log('Teachers matching Ranran:', JSON.stringify(teachers, null, 2))
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect())
