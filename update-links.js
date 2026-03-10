const fs = require('fs');
const path = require('path');

function walk(dir) {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(file => {
        file = path.join(dir, file);
        const stat = fs.statSync(file);
        if (stat && stat.isDirectory()) {
            results = results.concat(walk(file));
        } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
            results.push(file);
        }
    });
    return results;
}

const files = walk('src/app/mobile-siswa/ujian');
files.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');
    let original = content;
    content = content.replace(/'\/ujian\/login'/g, "'/mobile-siswa/login'");
    content = content.replace(/"\/ujian\/login"/g, '"/mobile-siswa/login"');
    content = content.replace(/`\/ujian\/login`/g, '`/mobile-siswa/login`');

    content = content.replace(/'\/ujian\//g, "'/mobile-siswa/ujian/");
    content = content.replace(/"\/ujian\//g, '"/mobile-siswa/ujian/');
    content = content.replace(/`\/ujian\//g, '`/mobile-siswa/ujian/');

    if (content !== original) {
        fs.writeFileSync(file, content, 'utf8');
        console.log('Updated ' + file);
    }
});
