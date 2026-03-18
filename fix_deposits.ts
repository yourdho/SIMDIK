import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
  // Update all initial student savings transactions (type "DEPOSIT", category "TABUNGAN")
  // to be standard IN income deposits (type "IN", category "DEPOSIT", status "SUCCESS")
  const result = await prisma.transaction.updateMany({
    where: {
      type: "DEPOSIT",
      category: "TABUNGAN"
    },
    data: {
      type: "IN",
      category: "DEPOSIT",
      status: "SUCCESS"
    }
  });

  console.log(`Updated ${result.count} transactions to be recognized as INCOMES and DEPOSITS.`);
}

main().catch(console.error).finally(() => prisma.$disconnect())
