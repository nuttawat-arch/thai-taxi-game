// ตำแหน่งของเสียงรอบตัวคนขับ ใช้บอกว่าคนอยู่ตรงไหนโดยไม่ต้องเห็น
// คนขับนั่งขวา (แบบไทย) ดังนั้นผู้โดยสารข้างคนขับอยู่ทางซ้ายของเขา และเบาะหลังอยู่ข้างหลัง
import * as audio from './audio';
import { AC_ACTIVE, AC_OPTIONS } from './samples';

export type Spot = 'driver' | 'front-left' | 'back-left' | 'back-mid' | 'back-right' | 'door-left' | 'door-right' | 'outside-left' | 'outside-right';

/** พิกัดเทียบหัวคนขับ หน่วยเป็นเมตร แกน x บวกคือขวา แกน z บวกคือข้างหลัง แกน y บวกคือสูง */
export const SPOTS: Record<Spot, { x: number; y: number; z: number; label: string }> = {
    driver: { x: 0, y: 0, z: 0, label: 'คนขับ' },
    'front-left': { x: -0.6, y: 0.1, z: 0.25, label: 'เบาะข้างคนขับ ทางซ้ายของคุณ' },
    'back-left': { x: -0.7, y: 0.05, z: 1.0, label: 'เบาะหลังฝั่งซ้าย ข้างหลังคุณ' },
    'back-mid': { x: 0, y: 0.05, z: 1.05, label: 'เบาะหลังตรงกลาง ข้างหลังคุณ' },
    'back-right': { x: 0.7, y: 0.05, z: 1.0, label: 'เบาะหลังฝั่งขวา ข้างหลังคุณ' },
    'door-left': { x: -0.9, y: 0.1, z: 0.2, label: 'ประตูฝั่งซ้าย' },
    'door-right': { x: 0.9, y: 0.1, z: 0.2, label: 'ประตูฝั่งขวา' },
    'outside-left': { x: -2.2, y: 0.2, z: 0.6, label: 'นอกรถฝั่งซ้าย' },
    'outside-right': { x: 2.2, y: 0.2, z: 0.6, label: 'นอกรถฝั่งขวา' },
};

/** เบาะที่ผู้โดยสารจะนั่ง ไล่จากหลังซ้ายไปข้างคนขับ หลังกลาง หลังขวา แล้วต่อแถวถัดไปด้านหลัง */
export function seatFor(index: number, seats = 4): { spot: Spot; x: number; y: number; z: number; label: string } {
    const slot = Math.max(0, Math.trunc(index));
    if (slot === 1 && seats > 1) return { spot: 'front-left', ...SPOTS['front-left'] };
    const n = Math.max(1, slot);
    // แถวหลังมีสามที่นั่งต่อแถว แถวแรกห่าง 1 เมตร แถวถัดไปถอยหลังเพิ่มแถวละ 0.9 เมตร
    const row = Math.floor((n - 1) / 3);
    const col = (n - 1) % 3;
    const z = 1.0 + row * 0.9;
    const xs = [-0.7, 0, 0.7];
    const spot: Spot = col === 0 ? 'back-left' : col === 2 ? 'back-right' : 'back-mid';
    const names = ['ซ้าย', 'กลาง', 'ขวา'];
    return {
        spot,
        x: xs[col],
        y: 0.05,
        z,
        label: `เบาะหลังแถวที่ ${row + 1} ฝั่ง${names[col]} ข้างหลังคุณ`,
    };
}

export function spotLabel(spot: Spot): string {
    return SPOTS[spot] ? SPOTS[spot].label : '';
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;

/** ต่อเข้าช่องเสียงหลักของเกมครั้งแรกที่มีคนเรียกใช้ */
export function attach(context: AudioContext, destination: GainNode): void {
    ctx = context;
    master = destination;
}

function ensure(): { c: AudioContext; m: GainNode } | null {
    const got = audio.spatialSink();
    if (!got) return null;
    // ถ้าแกนเสียงสร้างบริบทใหม่ ต้องต่อพานเนอร์เข้ากับบริบทใหม่ด้วย
    if (!ctx || !master || ctx !== got.context || ctx.state === 'closed') {
        ctx = got.context;
        master = got.master;
    }
    return { c: ctx, m: master };
}

/** วางตำแหน่งให้ผู้ฟังอยู่ที่หัวคนขับ หันไปข้างหน้า และได้ยินรอบตัว */
function placeListener(c: AudioContext, at: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 }): void {
    const l = c.listener as any;
    if (l.positionX) {
        l.positionX.value = at.x;
        l.positionY.value = at.y;
        l.positionZ.value = at.z;
        l.forwardX.value = 0;
        l.forwardY.value = 0;
        l.forwardZ.value = -1;
        l.upX.value = 0;
        l.upY.value = 1;
        l.upZ.value = 0;
        return;
    }
    if (l.setPosition) {
        l.setPosition(at.x, at.y, at.z);
        l.setOrientation(0, 0, -1, 0, 1, 0);
    }
}

/** เสียงหนึ่งครั้งจากตำแหน่งหนึ่ง ใช้ทั้งไฟล์ของผู้ใช้และเสียงสังเคราะห์ของเกม */
export function playAt(spot: Spot, slot: string, gain = 1): boolean {
    const got = ensure();
    if (!got) return false;
    const { c, m } = got;
    const pos = SPOTS[spot];
    if (!pos) return false;
    placeListener(c);
    const panner = c.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 1;
    panner.rolloffFactor = 1.2;
    panner.maxDistance = 30;
    const set = (node: any) => {
        if (node.positionX) {
            node.positionX.value = pos.x;
            node.positionY.value = pos.y;
            node.positionZ.value = pos.z;
        } else if (node.setPosition) {
            node.setPosition(pos.x, pos.y, pos.z);
        }
    };
    set(panner);
    const volume = c.createGain();
    volume.gain.value = gain;
    panner.connect(volume);
    volume.connect(m);
    return audio.playSampleInto(c, panner, slot, 1) || false;
}

/** ก้าวเท้าเดินเข้ามาใกล้ขึ้นเรื่อย ๆ จากนอกรถถึงประตู */
export function stepsApproach(side: 'left' | 'right', count = 4): void {
    const got = ensure();
    if (!got) return;
    const { c } = got;
    const from = side === 'left' ? SPOTS['outside-left'] : SPOTS['outside-right'];
    const to = side === 'left' ? SPOTS['door-left'] : SPOTS['door-right'];
    for (let i = 0; i < count; i += 1) {
        const t = (i + 1) / count;
        const spot: Spot = 'door-left';
        const x = from.x + (to.x - from.x) * t;
        const z = from.z + (to.z - from.z) * t;
        window.setTimeout(() => {
            // ยังไม่มีไฟล์เสียงจริงก็เงียบไว้ ดีกว่าใช้เสียงสังเคราะห์
            playAtPoint({ x, y: 0.1, z }, 'step-approach', 0.5 + 0.35 * t);
        }, i * 320);
    }
}

/** นั่งลง เบาะยุบตัวลงเล็กน้อย */
export function seatSit(spot: Spot | { x: number; y: number; z: number }, gain = 0.8): void {
    // ใช้ไฟล์จริงเท่านั้น ถ้ายังไม่มีก็เงียบ
    if (typeof spot === 'string') playAt(spot, 'seat-sit', gain);
    else playAtPoint(spot, 'seat-sit', gain);
}

let acSource: AudioBufferSourceNode | null = null;
let acGain: GainNode | null = null;

/** เสียงแอร์ วนซ้ำจากด้านหน้าคนขับ ระดับดังตามแรงลมที่เลือก */
export function acLoop(on: boolean, level = 2): void {
    const got = ensure();
    if (!got) return;
    const { c, m } = got;
    if (!on) {
        if (acSource) {
            try { acSource.stop(); } catch { /* ไม่เป็นไร */ }
            acSource = null;
        }
        acGain = null;
        if (typeof document !== 'undefined') document.documentElement.dataset.acSound = 'off';
        return;
    }
    const acSlot = AC_OPTIONS[AC_ACTIVE] || 'ac-loop-quiet';
    const sample = audio.sampleBuffer(acSlot) || audio.sampleBuffer('amb-ac');
    if (!sample) {
        if (typeof document !== 'undefined') document.documentElement.dataset.acSound = 'none';
        return;
    }
    const wanted = Math.max(0.15, Math.min(1, level / 3));
    if (acSource && acGain) {
        acGain.gain.value = wanted * 0.7;
        if (typeof document !== 'undefined') document.documentElement.dataset.acSound = 'file';
        return;
    }
    placeListener(c);
    const panner = c.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 1;
    // ด้านหน้าคนขับ
    if ((panner as any).positionX) {
        (panner as any).positionX.value = 0;
        (panner as any).positionY.value = 0.1;
        (panner as any).positionZ.value = -0.9;
    } else if ((panner as any).setPosition) {
        (panner as any).setPosition(0, 0.1, -0.9);
    }
    const gain = c.createGain();
    gain.gain.value = wanted * 0.7;
    const src = c.createBufferSource();
    src.buffer = sample;
    src.loop = true;
    src.connect(panner);
    panner.connect(gain);
    gain.connect(m);
    try { src.start(); } catch { /* เริ่มไม่ได้ก็ข้าม */ }
    acSource = src;
    acGain = gain;
    if (typeof document !== 'undefined') document.documentElement.dataset.acSound = 'file';
}

/** เลื่อนกระจกขึ้นหรือลง ตามฝั่งที่เป็นเจ้าของหน้าต่างบานนั้น */
export function windowMove(side: 'left' | 'right', down: boolean): void {
    const spot: Spot = side === 'left' ? 'door-left' : 'door-right';
    playAt(spot, down ? 'window-down' : 'window-up', 0.9);
}

/** เสียงจากพิกัดตรง ๆ เผื่อใช้กับจุดที่ไม่อยู่ในตาราง */
export function motorcycleDismount(): void {
    playAtPoint({ x: 0, y: 0.1, z: 0.9 }, 'motorcycle-dismount', 1);
}

function playAtPoint(pos: { x: number; y: number; z: number }, slot: string, gain: number): boolean {
    const got = ensure();
    if (!got) return false;
    const { c, m } = got;
    placeListener(c);
    const panner = c.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 1;
    panner.rolloffFactor = 1.2;
    panner.maxDistance = 30;
    if ((panner as any).positionX) {
        (panner as any).positionX.value = pos.x;
        (panner as any).positionY.value = pos.y;
        (panner as any).positionZ.value = pos.z;
    } else if ((panner as any).setPosition) {
        (panner as any).setPosition(pos.x, pos.y, pos.z);
    }
    const volume = c.createGain();
    volume.gain.value = gain;
    panner.connect(volume);
    volume.connect(m);
    return audio.playSampleInto(c, panner, slot, 1);
}
