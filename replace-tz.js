const fs = require('fs');
const path = require('path');

function walk(dir) {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(file => {
        file = dir + '/' + file;
        const stat = fs.statSync(file);
        if (stat && stat.isDirectory()) {
            results = results.concat(walk(file));
        } else if (file.endsWith('.ts') || file.endsWith('.tsx')) {
            results.push(file);
        }
    });
    return results;
}

const files = walk('src');
let count = 0;
files.forEach(f => {
    let c = fs.readFileSync(f, 'utf8');
    if (c.includes('Asia/Jakarta')) {
        // Only replace literal 'Asia/Jakarta' if not already replaced
        if (c.includes("'Asia/Jakarta'")) {
            c = c.replace(/'Asia\/Jakarta'/g, "(process.env.NEXT_PUBLIC_TIMEZONE || 'Asia/Jakarta')");
            fs.writeFileSync(f, c);
            console.log('Updated ' + f);
            count++;
        }
    }
});
console.log('Total files updated: ' + count);
