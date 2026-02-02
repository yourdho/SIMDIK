import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log('Clearing student photos to ensure schema compatibility...')
    try {
        await prisma.student.updateMany({
            data: {
                photo: null
            }
        })
        console.log('Photos cleared.')
    } catch (error) {
        console.error('Error clearing photos:', error)
        process.exit(1)
    }
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
