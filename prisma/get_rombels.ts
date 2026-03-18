import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
    const rombels = await prisma.rombel.findMany({include: {Renamedclass: true}});
    for (const r of rombels) console.log(`Rombel ID: ${r.id}, Name: ${r.name}, Class: ${r.Renamedclass.name}`);
    const roles = await prisma.role.findMany();
    for (const r of roles) console.log(`Role: ${r.name}`);
}
main().finally(() => prisma.$disconnect());
