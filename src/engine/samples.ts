// ตัวโหลดไฟล์เสียงที่ผู้ใช้ส่งมา พร้อมปรับความดังให้เท่ากันทุกไฟล์
// ถ้าไฟล์ไหนไม่มี เกมจะใช้เสียงสังเคราะห์แทนเสมอ ไม่มีอะไรพัง
import { SAMPLE_IMPORTS, SAMPLE_SLOTS, SampleSlot } from './samples.generated';

export type LoadedSample = { buffer: AudioBuffer; loop: boolean };

const LOOPING: SampleSlot[] = ['engine-base', 'amb-street', 'amb-rest', 'amb-ac', 'ac-loop', 'ac-loop-quiet', 'engine-hatch-idle', 'engine-hatch-rev', 'engine-hatch-load', 'engine-dmax-idle', 'engine-dmax-rev', 'engine-dmax-load', 'engine-revo-idle', 'engine-revo-rev', 'engine-revo-load', 'engine-hiace-idle', 'engine-hiace-rev', 'engine-hiace-load', 'engine-bus-idle', 'engine-bus-rev', 'engine-bus-load', 'engine-moto-idle', 'engine-moto-rev', 'engine-moto-load', 'engine-a-idle', 'engine-a-rev', 'engine-b-idle', 'engine-b-rev', 'engine-c-idle', 'engine-c-rev', 'amb-garage', 'amb-welding', 'amb-market', 'amb-hospital', 'amb-shop', 'amb-street', 'amb-park', 'amb-rest', 'amb-night', 'amb-traffic', 'amb-airport', 'amb-cafe', 'amb-cafe-counter', 'amb-cafe-pos', 'amb-airport-food', 'amb-morning', 'amb-day', 'amb-evening', 'amb-beach', 'amb-birds-evening', 'amb-water', 'amb-water-empty', 'amb-rain'];

/** ชุดเสียงที่ให้มาแบบไม่มีลิขสิทธิ์ผูกพัน ยังรอผู้ใช้ฟังและอนุมัติทีละช่อง */
/** ชุดเสียงเครื่องยนต์หนึ่งชุด ต่อรถหนึ่งแบบ ข้อมูลล้วน ไม่ใช่โค้ด
 *  เพิ่มชุดใหม่ = วางไฟล์สามไฟล์แล้วเพิ่มอีกหนึ่งบรรทัดตรงนี้ */
export const ENGINE_SETS: Record<string, { start: string; idle: string; rev: string; load?: string }> = {
    a: { start: 'engine-a-start', idle: 'engine-a-idle', rev: 'engine-a-rev' },
    b: { start: 'engine-b-start', idle: 'engine-b-idle', rev: 'engine-b-rev' },
    c: { start: 'engine-c-start', idle: 'engine-c-idle', rev: 'engine-c-rev' },
    hatch: { start: 'engine-hatch-start', idle: 'engine-hatch-idle', rev: 'engine-hatch-rev', load: 'engine-hatch-load' },
    dmax: { start: 'engine-dmax-start', idle: 'engine-dmax-idle', rev: 'engine-dmax-rev', load: 'engine-dmax-load' },
    revo: { start: 'engine-revo-start', idle: 'engine-revo-idle', rev: 'engine-revo-rev', load: 'engine-revo-load' },
    hiace: { start: 'engine-hiace-start', idle: 'engine-hiace-idle', rev: 'engine-hiace-rev', load: 'engine-hiace-load' },
    bus: { start: 'engine-bus-start', idle: 'engine-bus-idle', rev: 'engine-bus-rev', load: 'engine-bus-load' },
    moto: { start: 'engine-moto-start', idle: 'engine-moto-idle', rev: 'engine-moto-rev', load: 'engine-moto-load' },
};

/** รถแต่ละแบบใช้ชุดเสียงไหน รถที่ยังไม่มีชุดของตัวเองใช้ชุดเอไปก่อน */
/** ตัวเลือกเสียงล็อกและปลดล็อก เก็บไว้ให้เลือกทีหลัง สลับได้ที่ LOCK_ACTIVE บรรทัดเดียว */
export const LOCK_OPTIONS: Record<string, { lock: string; unlock: string }> = {
    pack: { lock: 'lock', unlock: 'unlock' },
    clunk: { lock: 'lock-clunk', unlock: 'unlock-clunk' },
    beep: { lock: 'lock-beep', unlock: 'unlock-beep' },
    heavy: { lock: 'lock-heavy', unlock: 'unlock-heavy' },
};
export const LOCK_ACTIVE = 'pack';

/** เสียงแอร์ที่ใช้อยู่ ตอนนี้ใช้ตัวเบาเป็นหลัก อีกตัวเก็บไว้ให้เลือก */
export const AC_OPTIONS: Record<string, string> = { quiet: 'ac-loop-quiet', loud: 'ac-loop' };
export const AC_ACTIVE = 'quiet';

export const CAR_ENGINE_SET: Record<string, string> = {
    corolla: 'a',
    city: 'hatch',
    wave: 'moto',
    dmax: 'dmax',
    revo: 'revo',
    taxi5: 'hiace',
    hiace: 'hiace',
    ofbus: 'bus',
};

export const PACK_SLOTS = ['eat-food', 'drink-coffee', 'amb-street', 'amb-rest', 'ui-confirm', 'ui-cancel', 'lock-clunk', 'lock-beep', 'lock-heavy', 'unlock-clunk', 'unlock-beep', 'unlock-heavy', 'engine-a-start', 'engine-a-idle', 'engine-a-rev', 'engine-b-start', 'engine-b-idle', 'engine-b-rev', 'engine-c-start', 'engine-c-idle', 'engine-c-rev', 'horn', 'lock', 'unlock', 'door-open', 'door-close', 'gear-shift', 'reverse', 'refuel', 'coin-insert', 'vending-can', 'amb-garage', 'amb-welding', 'ui-move', 'ui-select', 'ui-open', 'ui-close', 'ui-error', 'amb-park', 'amb-market', 'amb-hospital', 'amb-shop'];

/** ปรับความดังรายช่อง ให้เสียงบรรยากาศชุดนี้อยู่ด้วยกันได้พอดี */
const SLOT_TRIM: Record<string, number> = {
    'amb-park': 1.0,      // 0 dB
    'amb-market': 0.794,  // -2 dB
    'amb-hospital': 0.501, // -6 dB
    'amb-shop': 1.259,    // +2 dB
};

const cache = new Map<SampleSlot, LoadedSample | null>();
let started = false;

/** ปรับความดังของไฟล์ให้ได้ระดับเดียวกัน ทุกไฟล์จะดังพอ ๆ กัน */
function normalise(buffer: AudioBuffer, target = 0.16): AudioBuffer {
    let sum = 0;
    let peak = 0;
    for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
        const data = buffer.getChannelData(channel);
        for (let i = 0; i < data.length; i += 1) {
            const v = data[i];
            sum += v * v;
            const abs = Math.abs(v);
            if (abs > peak) peak = abs;
        }
    }
    const total = buffer.length * buffer.numberOfChannels;
    const rms = Math.sqrt(sum / Math.max(1, total));
    if (!Number.isFinite(rms) || rms <= 0) return buffer;
    let gain = target / rms;
    if (peak * gain > 0.95) gain = 0.95 / Math.max(peak, 0.0001);
    if (Math.abs(gain - 1) < 0.02) return buffer;
    for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
        const data = buffer.getChannelData(channel);
        for (let i = 0; i < data.length; i += 1) data[i] = data[i] * gain;
    }
    return buffer;
}

/** โหลดไฟล์ทั้งหมดที่มี เรียกครั้งเดียวหลังเปิดเสียงครั้งแรก */
export function loadSamples(ctx: AudioContext): void {
    if (started) return;
    started = true;
    for (const slot of SAMPLE_SLOTS) {
        const url = SAMPLE_IMPORTS[slot];
        if (!url) {
            cache.set(slot, null);
            continue;
        }
        const load = (attempt: number): Promise<void> =>
            fetch(url)
                .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error('missing'))))
                .then((data) => ctx.decodeAudioData(data))
                .then((buffer) => {
                    const trim = SLOT_TRIM[slot] ?? 1;
                    cache.set(slot, { buffer: normalise(buffer, 0.16 * trim), loop: LOOPING.indexOf(slot) >= 0 });
                })
                .catch(() => {
                    // ไฟล์ใหญ่อาจหลุดกลางทางตอนโหลดครั้งแรก ลองอีกครั้งก่อนยอมแพ้
                    if (attempt < 2) {
                        return new Promise<void>((resolve) => window.setTimeout(resolve, 600)).then(() => load(attempt + 1));
                    }
                    cache.set(slot, null);
                    if (typeof document !== 'undefined') {
                        document.documentElement.dataset.sampleFailed = String(slot);
                    }
                });
        void load(0);
    }
}

export function getSample(slot: SampleSlot): LoadedSample | null {
    return cache.get(slot) ?? null;
}

export function hasSample(slot: SampleSlot): boolean {
    return !!cache.get(slot);
}

/** เล่นไฟล์เสียงครั้งเดียว ถ้าไม่มีไฟล์คืน false ให้ผู้เรียกใช้เสียงสังเคราะห์แทน */
export function playSample(
    ctx: AudioContext,
    destination: AudioNode,
    slot: SampleSlot,
    gain = 1,
    playbackRate = 1,
): boolean {
    const loaded = cache.get(slot);
    if (!loaded) {
        // ไม่มีไฟล์ก็ไม่เล่นเสียงสังเคราะห์ ให้บันทึกไว้ให้เห็นว่าไฟล์ไหนหาย
        if (typeof document !== 'undefined') {
            const root = document.documentElement;
            const list = (root.dataset.missingSounds || '').split(',').filter(Boolean);
            if (list.indexOf(slot) < 0) {
                list.push(slot);
                root.dataset.missingSounds = list.join(',');
            }
        }
        return false;
    }
    if (typeof document !== 'undefined') {
        const root = document.documentElement;
        root.dataset.lastSound = `${slot}:file`;
        // นับจำนวนครั้งที่เล่นแต่ละช่อง ใช้ตรวจว่าเสียงนั้นถูกเรียกจริงกี่ครั้ง
        const counts = (root.dataset.soundCounts || '').split(',').filter(Boolean);
        const at = counts.findIndex((item) => item.startsWith(`${slot}:`));
        const n = at >= 0 ? Number(counts[at].split(':')[1]) + 1 : 1;
        if (at >= 0) counts[at] = `${slot}:${n}`;
        else counts.push(`${slot}:${n}`);
        root.dataset.soundCounts = counts.join(',');
    }
    const src = ctx.createBufferSource();
    src.buffer = loaded.buffer;
    src.loop = false;
    src.playbackRate.value = Math.max(0.25, Math.min(4, playbackRate));
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(g);
    g.connect(destination);
    const cueSeconds = slot === 'seat-sit' ? 1 : slot === 'step-approach' ? 0.35 : undefined;
    if (cueSeconds === undefined) src.start();
    else src.start(0, 0, Math.min(loaded.buffer.duration, cueSeconds));
    src.onended = () => { src.disconnect(); g.disconnect(); };
    return true;
}

/** ชื่อไทยของแต่ละช่องเสียง ใช้ตอบคำถามว่าเสียงไหนมาจากไหน */
export const SLOT_LABELS: Record<string, string> = {
    'engine-base': 'เสียงเครื่องยนต์',
    'engine-hatch-start': 'เสียงสตาร์ทเครื่อง รถเล็ก',
    'engine-hatch-idle': 'เสียงเดินเบา รถเล็ก',
    'engine-hatch-rev': 'เสียงเร่งเครื่อง รถเล็ก',
    'engine-hatch-load': 'เสียงเร่งมีโหลด รถเล็ก',
    'engine-dmax-start': 'เสียงสตาร์ทเครื่อง ดีแมคซ์',
    'engine-dmax-idle': 'เสียงเดินเบา ดีแมคซ์',
    'engine-dmax-rev': 'เสียงเร่งเครื่อง ดีแมคซ์',
    'engine-dmax-load': 'เสียงเร่งมีโหลด ดีแมคซ์',
    'engine-revo-start': 'เสียงสตาร์ทเครื่อง รีโว',
    'engine-revo-idle': 'เสียงเดินเบา รีโว',
    'engine-revo-rev': 'เสียงเร่งเครื่อง รีโว',
    'engine-revo-load': 'เสียงเร่งมีโหลด รีโว',
    'engine-hiace-start': 'เสียงสตาร์ทเครื่อง ไฮเอซ',
    'engine-hiace-idle': 'เสียงเดินเบา ไฮเอซ',
    'engine-hiace-rev': 'เสียงเร่งเครื่อง ไฮเอซ',
    'engine-hiace-load': 'เสียงเร่งมีโหลด ไฮเอซ',
    'engine-bus-start': 'เสียงสตาร์ทเครื่อง รถบัส',
    'engine-bus-idle': 'เสียงเดินเบา รถบัส',
    'engine-bus-rev': 'เสียงเร่งเครื่อง รถบัส',
    'engine-bus-load': 'เสียงเร่งมีโหลด รถบัส',
    'engine-moto-start': 'เสียงสตาร์ทเครื่อง มอเตอร์ไซค์',
    'engine-moto-idle': 'เสียงเดินเบา มอเตอร์ไซค์',
    'engine-moto-rev': 'เสียงเร่งเครื่อง มอเตอร์ไซค์',
    'engine-moto-load': 'เสียงเร่งมีโหลด มอเตอร์ไซค์',
    'engine-a-start': 'เสียงสตาร์ทเครื่อง ชุดเอ',
    'engine-a-idle': 'เสียงเดินเบา ชุดเอ',
    'engine-a-rev': 'เสียงเร่งเครื่อง ชุดเอ',
    'engine-b-start': 'เสียงสตาร์ทเครื่อง ชุดบี',
    'engine-b-idle': 'เสียงเดินเบา ชุดบี',
    'engine-b-rev': 'เสียงเร่งเครื่อง ชุดบี',
    'engine-c-start': 'เสียงสตาร์ทเครื่อง ชุดซี',
    'engine-c-idle': 'เสียงเดินเบา ชุดซี',
    'engine-c-rev': 'เสียงเร่งเครื่อง ชุดซี',
    'vending-can': 'เสียงกระป๋องหล่นจากตู้',
    'amb-garage': 'เสียงบรรยากาศในอู่',
    'amb-welding': 'เสียงเชื่อมเหล็กในอู่',
    'gear-shift': 'เสียงเข้าเกียร์',
    reverse: 'เสียงถอยหลัง',
    'door-left-open': 'เสียงเปิดประตูฝั่งผู้โดยสาร',
    'door-left-close': 'เสียงปิดประตูฝั่งผู้โดยสาร',
    'door-right-open': 'เสียงเปิดประตูฝั่งคนขับ',
    'door-right-close': 'เสียงปิดประตูฝั่งคนขับ',
    'door-open': 'เสียงเปิดประตูแบบเก่า',
    'door-close': 'เสียงปิดประตูแบบเก่า',
    lock: 'เสียงล็อกประตู',
    unlock: 'เสียงปลดล็อกประตู',
    horn: 'เสียงแตร',
    refuel: 'เสียงเติมน้ำมัน',
    'level-up': 'เสียงเลื่อนระดับ',
    'new-job': 'เสียงมีงานใหม่',
    'mission-unlock': 'เสียงปลดล็อกภารกิจ',
    'achievement-complete': 'เสียงปลดล็อกความสำเร็จ',
    'amb-market': 'เสียงตลาด',
    'amb-hospital': 'เสียงโรงพยาบาล',
    'amb-shop': 'เสียงร้านค้า',
    'amb-street': 'เสียงถนนกรุงเทพ',
    'amb-park': 'เสียงสวนสาธารณะ',
    'amb-rest': 'เสียงห้องพักรอ',
    'amb-night': 'เสียงบรรยากาศกลางคืน',
    'amb-traffic': 'เสียงการจราจร',
    'amb-airport': 'เสียงบรรยากาศสนามบิน',
    'amb-airport-food': 'เสียงโซนร้านอาหารสนามบิน',
    'amb-airport-announce': 'เสียงประกาศสนามบิน',
    'amb-morning': 'เสียงบรรยากาศเช้า',
    'amb-day': 'เสียงบรรยากาศกลางวัน',
    'amb-evening': 'เสียงบรรยากาศเย็น',
    'amb-beach': 'เสียงหาด',
    'amb-birds-evening': 'เสียงนกตอนเย็น',
    'amb-water': 'เสียงโซนน้ำ',
    'amb-water-empty': 'เสียงโซนน้ำตอนคนน้อย',
    'amb-rain': 'เสียงฝน',
    'amb-cafe': 'เสียงบรรยากาศร้านกาแฟ',
    'amb-cafe-counter': 'เสียงเคาน์เตอร์ร้านกาแฟ',
    'amb-cafe-pos': 'เสียงเครื่องคิดเงินร้านกาแฟ',
    'aircraft-flyover': 'เสียงเครื่องบินบินผ่าน',
    'coffee-machine': 'เสียงเครื่องชงกาแฟ',
    'sfx-crash': 'เสียงชน',
    'coin-insert': 'เสียงหยอดเหรียญ',
    'drink-water': 'เสียงดื่มน้ำ',
    'drink-cup': 'เสียงยกแก้ว',
    'drink-coffee': 'เสียงดื่มกาแฟ',
    'eat-food': 'เสียงกินข้าว',
    'step-approach': 'เสียงก้าวเท้าเดินเข้ามา',
    'amb-ac': 'เสียงแอร์เป่าในรถ',
    'ac-loop': 'เสียงแอร์ในรถแบบดัง',
    'ac-loop-quiet': 'เสียงแอร์ในรถแบบเบา',
    'window-down': 'เสียงเลื่อนกระจกลง',
    'window-up': 'เสียงเลื่อนกระจกขึ้น',
    'seat-sit': 'เสียงนั่งลงบนเบาะ',
    'lock-clunk': 'เสียงล็อกประตูแบบหนึ่ง',
    'lock-beep': 'เสียงล็อกประตูแบบมีเสียงบี๊บ',
    'lock-heavy': 'เสียงล็อกประตูแบบหนัก',
    'unlock-clunk': 'เสียงปลดล็อกแบบหนึ่ง',
    'unlock-beep': 'เสียงปลดล็อกแบบมีเสียงบี๊บ',
    'unlock-heavy': 'เสียงปลดล็อกแบบหนัก',
    'ui-key-number': 'เสียงกดเลข',
    'ui-purchase': 'เสียงซื้อของ',
    'ui-move': 'เสียงเลื่อนรายการเมนู',
    'ui-select': 'เสียงเลือกรายการ',
    'ui-open': 'เสียงเปิดเมนู',
    'ui-close': 'เสียงปิดเมนูหรือย้อนกลับ',
    'ui-error': 'เสียงกดผิดหรือรายการที่ใช้ไม่ได้',
    'ui-confirm': 'เสียงยืนยันรับงาน',
    'ui-cancel': 'เสียงยกเลิกนุ่ม ๆ',
};

/** คำตอบเรื่องแหล่งเสียงทุกช่อง: ไฟล์ของผู้ใช้ ของเกม หรือเสียงสังเคราะห์ */
export function soundSourceReport(): string {
    const mine: string[] = [];
    const pack: string[] = [];
    const builtin: string[] = [];
    const synth: string[] = [];
    for (const slot of SAMPLE_SLOTS) {
        const label = SLOT_LABELS[slot] || slot;
        if (!(SAMPLE_IMPORTS as any)[slot]) { synth.push(label); continue; }
        if (PACK_SLOTS.indexOf(slot) >= 0) pack.push(label);
        else mine.push(label);
    }
    const parts = [
        `ช่องที่มีไฟล์ของคุณแล้ว ${mine.length} ช่อง คือ ${mine.join(' ')}`,
        `ช่องที่ใช้เสียงจากชุดเสียงที่ให้มา ${pack.length} ช่อง คือ ${pack.join(' ')}`,
        `ช่องที่ยังใช้ไฟล์เสียงของเกม ${builtin.length} ช่อง${builtin.length ? ` คือ ${builtin.join(' ')}` : ''}`,
        `ช่องที่ยังใช้เสียงสังเคราะห์ ${synth.length} ช่อง คือ ${synth.join(' ')}`,
    ];
    return parts.join(' ต่อไป ');
}
