// สคริปต์สร้าง manifest ของไฟล์เสียงที่ผู้ใช้ส่งมา
// วิธีใช้: วางไฟล์ใน src/engine/audio/samples/ แล้วรัน  node scripts/make-samples.mjs
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, extname, basename } from 'node:path';

const DIR = 'src/engine/audio/samples';
const OUT = 'src/engine/samples.generated.ts';
const EXT = ['.mp3', '.ogg', '.wav', '.m4a'];

const SLOTS = [
    'engine-base',
    'engine-a-start',
    'engine-a-idle',
    'engine-a-rev',
    'engine-b-start',
    'engine-b-idle',
    'engine-b-rev',
    'engine-c-start',
    'engine-c-idle',
    'engine-c-rev',
    'engine-hatch-start',
    'engine-hatch-idle',
    'engine-hatch-rev',
    'engine-hatch-load',
    'engine-dmax-start',
    'engine-dmax-idle',
    'engine-dmax-rev',
    'engine-dmax-load',
    'engine-revo-start',
    'engine-revo-idle',
    'engine-revo-rev',
    'engine-revo-load',
    'engine-hiace-start',
    'engine-hiace-idle',
    'engine-hiace-rev',
    'engine-hiace-load',
    'engine-bus-start',
    'engine-bus-idle',
    'engine-bus-rev',
    'engine-bus-load',
    'engine-moto-start',
    'engine-moto-idle',
    'engine-moto-rev',
    'engine-moto-load',
    'gear-shift',
    'reverse',
    'door-left-open',
    'door-left-close',
    'door-right-open',
    'door-right-close',
    'door-open',
    'door-close',
    'lock',
    'unlock',
    'horn',
    'refuel',
    'level-up',
    'new-job',
    'mission-unlock',
    'amb-market',
    'amb-hospital',
    'amb-shop',
    'amb-street',
    'amb-park',
    'amb-rest',
    'amb-night',
    'amb-traffic',
    'achievement-complete',
    'amb-airport',
    'amb-morning',
    'amb-day',
    'amb-evening',
    'amb-beach',
    'amb-birds-evening',
    'amb-water',
    'amb-water-empty',
    'amb-rain',
    'amb-cafe',
    'amb-cafe-counter',
    'amb-cafe-pos',
    'coffee-machine',
    'sfx-crash',
    'coin-insert',
    'drink-water',
    'drink-cup',
    'drink-coffee',
    'eat-food',
    'vending-coin',
    'lock-clunk',
    'lock-beep',
    'lock-heavy',
    'unlock-clunk',
    'unlock-beep',
    'unlock-heavy',
    'vending-can',
    'amb-garage',
    'amb-welding',
    'seat-sit',
    'step-approach',
    'starter-failed',
    'ignition-key-in',
    'ignition-key-out',
    'motorcycle-dismount',
    'ui-key-number',
    'ui-purchase',
    'ui-move',
    'ui-select',
    'ui-open',
    'ui-close',
    'ui-error',
    'ui-confirm',
    'ui-cancel',
    'amb-airport-announce',
    'amb-airport-food',
    'aircraft-flyover',
];

let files = [];
try {
    files = readdirSync(DIR);
} catch {
    files = [];
}

const previous = readFileSync(OUT, 'utf8');
const urls = new Map([...previous.matchAll(/^import (\w+) from '([^']+)';$/gm)].map((m) => [m[1], m[2]]));
const retained = new Map([...previous.matchAll(/^    '([^']+)': (\w+),$/gm)].map((m) => [m[1], urls.get(m[2])]));
const found = new Map();
for (const file of files) {
    const ext = extname(file).toLowerCase();
    if (EXT.indexOf(ext) < 0) continue;
    const slot = basename(file, ext);
    if (SLOTS.indexOf(slot) < 0) continue;
    const full = join(DIR, file);
    const size = statSync(full).size;
    // ไฟล์แรกที่เจอต่อช่อง ใช้ไฟล์ที่ใหญ่ที่สุดถ้ามีหลายนามสกุล
    const prev = found.get(slot);
    if (!prev || prev.size < size) found.set(slot, { file, size });
}

for (const [slot, path] of retained) {
    if (!path || !SLOTS.includes(slot) || found.has(slot)) continue;
    found.set(slot, { path, size: statSync(join('src/engine', path)).size });
}

const lines = [];
lines.push('// ไฟล์นี้สร้างโดย scripts/make-samples.mjs ห้ามแก้ด้วยมือ');
lines.push('// วางไฟล์เสียงใน src/engine/audio/samples/ แล้วรันสคริปต์ใหม่');
lines.push('export type SampleSlot =');
for (const slot of SLOTS) lines.push(`    | '${slot}'`);
lines[lines.length - 1] += ';';
lines.push('');
for (const [slot, info] of found) {
    const varName = 'url_' + slot.replace(/-/g, '_');
    lines.push(`import ${varName} from '${info.path ?? './audio/samples/' + info.file}';`);
}
lines.push('');
lines.push('export const SAMPLE_IMPORTS: Partial<Record<SampleSlot, string>> = {');
for (const [slot] of found) {
    const varName = 'url_' + slot.replace(/-/g, '_');
    lines.push(`    '${slot}': ${varName},`);
}
lines.push('};');
lines.push('');
lines.push(`export const SAMPLE_SLOTS: SampleSlot[] = [${SLOTS.map((s) => `'${s}'`).join(', ')}];`);
lines.push('');

writeFileSync(OUT, lines.join('\n'));
console.log(`samples: ${found.size} of ${SLOTS.length} slots -> ${OUT}`);
for (const slot of SLOTS) {
    const info = found.get(slot);
    console.log(`  ${slot}: ${info ? `${info.file ?? info.path} (${Math.round(info.size / 1024)} KB)` : 'ยังไม่มีไฟล์บันทึก'}`);
}
