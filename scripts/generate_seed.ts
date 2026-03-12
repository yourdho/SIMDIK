import fs from 'fs';
import path from 'path';

const dumpPath = path.join(process.cwd(), 'tmp', 'db_dump.json');
const outputPath = path.join(process.cwd(), 'prisma', 'seed.ts');

const data = JSON.parse(fs.readFileSync(dumpPath, 'utf8'));

const modelsOrder = [
    'role', 'permission', 'schoolprofile', 'schoollevel', 'academicyear', 'major',
    'subject', 'product', 'supplier', 'user', 'teacher', 'Class', 'semester',
    'rombel', 'student', 'bill', 'transaction', 'sale', 'saledetail',
    'purchasetransaction', 'purchasedetail', 'schedule', 'attendance',
    'lessonattendance', 'studenthistory', 'bosfund', 'feedefinition',
    'exam_package', 'question', 'exam_session', 'exam_session_rombel',
    'exam_participation', 'student_answer'
];

let code = `import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function cleanDatabase() {
    console.log('Cleaning database...');
    const models = ${JSON.stringify([...modelsOrder].reverse())};
    for (const model of models) {
        try {
            // @ts-ignore
            await (prisma[model] || prisma[model.toLowerCase()]).deleteMany();
            console.log(\`Deleted all from \${model}\`);
        } catch (e: any) {
            console.log(\`Skipping \${model} deletion: \${e.message}\`);
        }
    }
}

async function main() {
    await cleanDatabase();
    console.log('Starting seed...');

`;

for (const model of modelsOrder) {
    const records = data[model] || [];
    if (records.length === 0) continue;

    // Sanitize dates
    const sanitizedRecords = records.map((r: any) => {
        const newR = { ...r };
        for (const key in newR) {
            if (newR[key] && typeof newR[key] === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(newR[key])) {
                newR[key] = `__DATE__${newR[key]}`;
            }
        }
        return newR;
    });

    const jsonString = JSON.stringify(sanitizedRecords, null, 2)
        .replace(/"__DATE__(.*?)"/g, 'new Date("$1")');

    code += `    console.log('Seeding ${model}...');\n`;

    // Use chunks for large models to avoid call stack limits or huge memory usage in TS compiler
    if (records.length > 50) {
        code += `    const ${model}Data = ${jsonString};\n`;
        code += `    for (let i = 0; i < ${model}Data.length; i += 50) {\n`;
        code += `        const chunk = ${model}Data.slice(i, i + 50);\n`;
        code += `        // @ts-ignore\n`;
        code += `        await (prisma[${JSON.stringify(model)}] || prisma[${JSON.stringify(model.toLowerCase())}]).createMany({ data: chunk, skipDuplicates: true });\n`;
        code += `    }\n\n`;
    } else {
        code += `    // @ts-ignore\n`;
        code += `    await (prisma[${JSON.stringify(model)}] || prisma[${JSON.stringify(model.toLowerCase())}]).createMany({ data: ${jsonString}, skipDuplicates: true });\n\n`;
    }
}

code += `    console.log('Seed completed!');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
`;

fs.writeFileSync(outputPath, code);
console.log('Seed file generated at prisma/seed.ts');
