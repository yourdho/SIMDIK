import { prisma } from './src/lib/prisma';
async function run() {
    const rombels = await prisma.rombel.findMany({ include: { Renamedclass: { include: { schoollevel: true } } } });

    rombels.forEach(r => {
        console.log(r.Renamedclass?.name, r.Renamedclass?.schoolLevelId, r.Renamedclass?.schoollevel?.name);
    });
}
run();
