import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('--- Updating Classes, Rombels, and NIS to New Format ---');
    
    // 1. Update Class Names (Roman -> Arabic 3 digits)
    const classes = await prisma.class.findMany();
    for (const cls of classes) {
        let newName = cls.name;
        if (newName.includes('XII')) newName = newName.replace('XII', '012');
        else if (newName.includes('XI')) newName = newName.replace('XI', '011');
        else if (newName.includes('IX')) newName = newName.replace('IX', '009');
        else if (newName.includes('X')) newName = newName.replace('X', '010');
        else if (newName.includes('VIII')) newName = newName.replace('VIII', '008');
        else if (newName.includes('VII')) newName = newName.replace('VII', '007');

        if (newName !== cls.name) {
            console.log(`Updating Class: ${cls.name} -> ${newName}`);
            await prisma.class.update({
                where: { id: cls.id },
                data: { name: newName }
            });
        }
    }

    // 2. Update Rombel Names
    const rombels = await prisma.rombel.findMany();
    for (const rb of rombels) {
        let newName = rb.name;
        if (newName.includes('XII')) newName = newName.replace('XII', '012');
        else if (newName.includes('XI')) newName = newName.replace('XI', '011');
        else if (newName.includes('IX')) newName = newName.replace('IX', '009');
        else if (newName.includes('X')) newName = newName.replace('X', '010');
        else if (newName.includes('VIII')) newName = newName.replace('VIII', '008');
        else if (newName.includes('VII')) newName = newName.replace('VII', '007');

        if (newName !== rb.name) {
            console.log(`Updating Rombel: ${rb.name} -> ${newName}`);
            await prisma.rombel.update({
                where: { id: rb.id },
                data: { name: newName }
            });
        }
    }

    // 3. Update Student NIS & Usernames (re-run to ensure consistency)
    const students = await prisma.student.findMany({
        include: {
            academicyear: true,
            rombel: {
                include: {
                    Renamedclass: true
                }
            }
        },
        orderBy: [
            { academicYearId: 'asc' },
            { rombel: { Renamedclass: { name: 'asc' } } },
            { name: 'asc' }
        ]
    });

    const counters: Record<string, number> = {};

    for (const student of students) {
        const yearName = student.academicyear.name; // e.g. "2025/2026"
        const yearSuffix = yearName.split('/')[0].slice(-2) + yearName.split('/')[1].slice(-2); // "2526"

        // Get level from updated class name (it's now "010", "012", etc.)
        const className = student.rombel.Renamedclass.name;
        const levelMatch = className.match(/\d{3}/);
        const levelIndicator = levelMatch ? levelMatch[0] : '000';

        const counterKey = `${yearSuffix}-${levelIndicator}`;
        if (!counters[counterKey]) counters[counterKey] = 1;
        const sequence = String(counters[counterKey]++).padStart(3, '0');

        const newNis = `${yearSuffix}${levelIndicator}${sequence}`;

        if (student.nis !== newNis) {
            console.log(`Updating Student NIS: ${student.name} (${className}): ${student.nis} -> ${newNis}`);
            await prisma.$transaction([
                prisma.user.update({
                    where: { id: student.userId },
                    data: { username: newNis }
                }),
                prisma.student.update({
                    where: { id: student.id },
                    data: { nis: newNis }
                })
            ]);
        }
    }

    console.log('--- Migration Completed Successfully ---');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
