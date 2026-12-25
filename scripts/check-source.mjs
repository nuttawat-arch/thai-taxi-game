// ตรวจโค้ดก่อนสร้างไฟล์จริง: กันข้อผิดพลาดที่เคยทำให้เกมเปิดไม่ขึ้น
// 1) ตัวแปรที่ถูกใช้แต่ไม่เคยประกาศ (เช่น xxxRef.current ที่ไม่มี const xxxRef)
// 2) ประกาศซ้ำในไฟล์เดียวกัน
// 3) บล็อกโค้ดยาวที่ซ้ำกันติดกัน (สาเหตุของการประกาศซ้ำ)
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = fileURLToPath(new URL('..', import.meta.url));
const files = [];
function walk(dir) {
    for (const name of readdirSync(dir)) {
        const full = join(dir, name);
        const info = statSync(full);
        if (info.isDirectory()) walk(full);
        else if (/\.(ts|tsx|mjs)$/.test(name)) files.push(full);
    }
}
walk(join(root, 'src'));
files.push(join(root, 'scripts', 'make-samples.mjs'));

const problems = [];

for (const file of files) {
    const text = readFileSync(file, 'utf8');
    const rel = file.replace(root, '');
    for (const { fileName } of ts.preProcessFile(text, true, true).importedFiles) {
        if (!fileName.startsWith('./') && !fileName.startsWith('../')) continue;
        const target = resolve(dirname(file), fileName.split(/[?#]/, 1)[0]);
        const extensions = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.json'];
        const candidates = [target, ...extensions.map((ext) => target + ext), ...extensions.map((ext) => join(target, 'index' + ext))];
        if (!candidates.some((candidate) => statSync(candidate, { throwIfNoEntry: false })?.isFile())) {
            problems.push(`${rel}: ไม่พบไฟล์ที่ import จาก ${fileName}`);
        }
    }
    const lines = text.split('\n');

    // 1) refs ถูกใช้แต่ไม่ประกาศ
    const declared = new Set([...text.matchAll(/const\s+(\w+)\s*=\s*useRef/g)].map((m) => m[1]));
    const used = new Set([...text.matchAll(/\b(\w+)\.current\b/g)].map((m) => m[1]));
    for (const name of used) {
        if (name === 'document' || name === 'window' || name === 'this') continue;
        if (!declared.has(name)) problems.push(`${rel}: ใช้ ${name}.current แต่ไม่มีการประกาศ const ${name} = useRef`);
    }

    // 2) ประกาศซ้ำของ hook ในไฟล์เดียวกัน (useState/useRef/useCallback) ซึ่งเป็นของในคอมโพเนนต์
    const hookCount = new Map();
    for (const m of text.matchAll(/^\s*const\s+(?:\[?)(\w+)(?:\]?)\s*=\s*(useState|useRef|useCallback|useMemo)/gm)) {
        const key = `${m[1]}:${m[2]}`;
        hookCount.set(key, (hookCount.get(key) || 0) + 1);
    }
    for (const [key, count] of hookCount) {
        if (count > 1) problems.push(`${rel}: ประกาศ ${key.split(':')[0]} ด้วย ${key.split(':')[1]} ซ้ำ ${count} ครั้ง`);
    }

    // 3) บล็อกซ้ำติดกัน ยาว 12 บรรทัดขึ้นไป
    const seen = new Map();
    for (let i = 0; i + 24 <= lines.length; i += 1) {
        const block = lines.slice(i, i + 24).join('\n').trim();
        if (block.length < 600) continue;
        if (seen.has(block) && i - seen.get(block) >= 24) problems.push(`${rel}: บล็อกโค้ดซ้ำที่บรรทัด ${seen.get(block) + 1} และ ${i + 1}`);
        else seen.set(block, i);
    }
}


// 4) ฟังก์ชันที่ถูกเขียนซ้ำสองที่ (รูปร่างเหมือนกัน ต่างชื่อ) และ 5) โมดูลที่ข้ามแกนกลาง
const bodies = new Map();
const engineFiles = files.filter((f) => f.includes('/src/engine/'));
for (const file of files) {
    const text = readFileSync(file, 'utf8');
    const rel = file.replace(root, '');
    const matches = [...text.matchAll(/(?:export\s+)?function\s+(\w+)\s*\([^)]*\)\s*\{([\s\S]*?)\n\}/g)];
    for (const m of matches) {
        const body = m[2].replace(/\s+/g, ' ').replace(/\/\*[\s\S]*?\*\//g, '').trim();
        if (body.length < 80) continue;
        const key = body;
        if (bodies.has(key) && bodies.get(key).file !== rel) {
            problems.push(`${rel}: ฟังก์ชัน ${m[1]} ซ้ำกับ ${bodies.get(key).name} ใน ${bodies.get(key).file} (เขียนใหม่แทนที่จะใช้ของเดิม)`);
        } else if (!bodies.has(key)) {
            bodies.set(key, { file: rel, name: m[1] });
        }
    }
    // engine ต้องไม่ดึงของเกมเข้ามา ยกเว้นชนิดข้อมูล
    if (engineFiles.indexOf(file) >= 0) {
        for (const m of text.matchAll(/import\s+(?!type\b)([^;]*?)from\s+'\.\.\/game\/([\w./-]+)'/g)) {
            if (/\btype\b/.test(m[1])) continue;
            problems.push(`${rel}: โมดูลแกนกลางดึงของเกมเข้ามาใช้ (${m[2]}) ต้องผ่านอินเทอร์เฟซของ engine เท่านั้น`);
        }
    }
}

if (problems.length) {
    console.error('ตรวจโค้ดไม่ผ่าน:');
    for (const line of problems) console.error(' - ' + line);
    process.exit(1);
}
console.log(`ตรวจโค้ดผ่าน ${files.length} ไฟล์`);
