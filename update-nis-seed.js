const fs = require('fs');
const path = require('path');

const prismaDir = path.join(__dirname, 'prisma');

function processFile(filename) {
    const filepath = path.join(prismaDir, filename);
    let content = fs.readFileSync(filepath, 'utf8');

    let prefix = '';
    if (filename.includes('seed-x-')) prefix = '2526010';
    else if (filename.includes('seed-xi-')) prefix = '2425011';
    else if (filename.includes('seed-xii-')) prefix = '2324012';

    if (prefix) {
        // Replace something like: const nis = `26XATPH${String(...)}`
        // Or: const nis = "..."
        // Safe regex for const nis = ...
        content = content.replace(/const nis = [^\n]+/, `const nis = \`${prefix}\${String(i + 1).padStart(3, '0')}\``);
        
        // Also remove comments regarding the old format just above it, optionally, to avoid confusion.
        content = content.replace(/\/\/ NIS format: [^\n]+\n\s+/g, '');
        
        fs.writeFileSync(filepath, content, 'utf8');
        console.log(`Updated SMK seed: ${filename} with prefix ${prefix}`);
    } else if (filename === 'seed.ts') {
        const smpLogic = `
            let angkatan = '2526';
            let kodeKelas = '007';
            if (className.startsWith('VII ')) { angkatan = '2526'; kodeKelas = '007'; }
            else if (className.startsWith('VIII ')) { angkatan = '2425'; kodeKelas = '008'; }
            else if (className.startsWith('IX ')) { angkatan = '2324'; kodeKelas = '009'; }
            
            const nis = \`\${angkatan}\${kodeKelas}\${String(i + 1).padStart(3, '0')}\`;`;

        content = content.replace(/const nis = \`.*?;\n/s, smpLogic + '\n');
        fs.writeFileSync(filepath, content, 'utf8');
        console.log(`Updated SMP seed: ${filename}`);
    }
}

const files = fs.readdirSync(prismaDir);
for (const file of files) {
    if (file.endsWith('.ts') && file.startsWith('seed')) {
        processFile(file);
    }
}
