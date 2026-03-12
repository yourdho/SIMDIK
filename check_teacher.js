const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
    const teachers = await prisma.teacher.findMany({ include: { user: true } });
    console.log(JSON.stringify(teachers.filter(t => t.name.includes('Ranran')), null, 2));
    const users = await prisma.user.findMany({ include: { role: true } });
    console.log(JSON.stringify(users.filter(u => u.name.includes('Ranran')), null, 2));
}
main().finally(() => prisma.$disconnect());
