import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('--- Updating Student NIS to New Format ---');
    console.log('Format: [YearSuffixes][ClassLevelIndicator][Sequence]');
    console.log('Example: 2025/2026 Grade X Student 1 -> 2526010001');

    // Fetch all students with related data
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

    // We'll maintain counters per Year + Class Level to ensure uniqueness
    const counters: Record<string, number> = {};

    for (const student of students) {
        // 1. Year part: "2025/2026" -> "2526"
        const yearName = student.academicyear.name;
        const yearParts = yearName.split('/');
        let yearSuffix = '0000';
        if (yearParts.length === 2) {
            yearSuffix = yearParts[0].slice(-2) + yearParts[1].slice(-2);
        } else {
            // Fallback for names like "2025-2026" or just "2025"
            const digits = yearName.match(/\d+/g);
            if (digits && digits.length >= 2) {
                yearSuffix = digits[0].slice(-2) + digits[1].slice(-2);
            } else if (digits && digits.length === 1) {
                yearSuffix = digits[0].slice(-2) + '00';
            }
        }

        // 2. Class Level Indicator (3 digits as per example 010 for X)
        // Mapping levels to indicators
        const className = student.rombel.Renamedclass.name.toUpperCase();
        let levelIndicator = '000';
        
        if (className.includes('VII') && !className.includes('VIII')) levelIndicator = '007';
        else if (className.includes('VIII')) levelIndicator = '008';
        else if (className.includes('IX')) levelIndicator = '009';
        else if (className.includes('XII')) levelIndicator = '012';
        else if (className.includes('XI')) levelIndicator = '011';
        else if (className.includes('X')) levelIndicator = '010';

        // 3. Sequence part (3 digits as per example 001)
        const counterKey = `${yearSuffix}-${levelIndicator}`;
        if (!counters[counterKey]) {
            counters[counterKey] = 1;
        }
        const sequence = String(counters[counterKey]++).padStart(3, '0');

        const newNis = `${yearSuffix}${levelIndicator}${sequence}`;

        console.log(`[${student.rombel.Renamedclass.name}] ${student.name}: ${student.nis} -> ${newNis}`);

        // Update User and Student
        // Note: We use username = newNis for login consistency
        try {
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
        } catch (error) {
            console.error(`Failed to update ${student.name}:`, error);
        }
    }

    console.log('--- NIS Update Completed ---');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
