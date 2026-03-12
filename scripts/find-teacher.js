
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
    const teachers = await prisma.teacher.findMany({
        where: {
            name: {
                contains: 'Ranran'
            }
        },
        include: {
            user: true
        }
    })
    console.log('Teachers matching Ranran:', JSON.stringify(teachers, null, 2))
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect())
