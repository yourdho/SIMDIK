import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
    const products = await prisma.product.findMany()
    console.log('Products:', JSON.stringify(products, null, 2))

    const sales = await prisma.sale.findMany({
        include: { saledetail: { include: { product: true } } },
        orderBy: { createdAt: 'desc' },
        take: 5
    })
    console.log('Recent Sales:', JSON.stringify(sales, null, 2))

    const transactions = await prisma.transaction.findMany({
        where: { category: 'SERAGAM' },
        orderBy: { createdAt: 'desc' },
        take: 5
    })
    console.log('Recent Transactions:', JSON.stringify(transactions, null, 2))
}

main().finally(() => prisma.$disconnect())
