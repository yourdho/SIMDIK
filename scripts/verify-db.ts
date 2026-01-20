import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
    try {
        const transaction = await prisma.transaction.findFirst()
        console.log('Transaction keys:', Object.keys(transaction || {}))
        const sale = await (prisma as any).sale.findFirst()
        console.log('Sale exists and has keys:', Object.keys(sale || {}))
    } catch (e) {
        console.error('Error verifying schema:', e instanceof Error ? e.message : String(e))
    } finally {
        await prisma.$disconnect()
    }
}

main()
