// เสียงบรรยากาศแบบมีตำแหน่ง ไม่ใช่เสียงพื้นหลังลอย ๆ
// วางลำโพงจำลองไว้บนแผนที่ แต่ละจุดมีได้หลายตัว สองข้างถนนวางคนละแบบ ร้านค้าข้างหนึ่ง ตลาดอีกข้างหนึ่ง
// ใช้ชั้นเสียงสามมิติของ Web Audio ทั้งตัว คือ PannerNode กับระยะห่างและทิศของผู้ฟัง
// พอหันเข้าหาเสียงนั้น เสียงก็ดังขึ้นและเลื่อนมาข้างนั้น พอขับผ่านไปก็ค่อย ๆ หาย
// หน้าต่างปิดเสียงข้างนอกแทบไม่ได้ยิน หน้าต่างเปิดได้ยินเต็ม และถ้าอยู่ในเขตตลาดจะดังกว่าขับผ่าน
import { BY_ID, NODES, ROADS, bearing } from './world';
import { getSample, hasSample, loadSamples } from '../engine/samples';
import { SAMPLE_IMPORTS } from '../engine/samples.generated';
import marketUrl from '../../assets/amb-market-C4zl6PF7.mp3';
import hospitalUrl from '../../assets/amb-hospital-pFJ79lfj.mp3';
import storeUrl from '../../assets/amb-shop-B4FDDK8p.mp3';
import trafficUrl from '../../assets/amb-traffic-1FqFg0li.mp3';

const CLIPS: Record<string, string> = {
    airport: '',
    market: marketUrl,
    hospital: hospitalUrl,
    shops: storeUrl,
    traffic: trafficUrl,
};
const clipBuffers = new Map<string, AudioBuffer>();

type Emitter = {
    id: string;
    name: string;
    kind: 'market' | 'shops' | 'hospital' | 'traffic' | 'airport' | 'airportFood' | 'water' | 'cafe' | 'cafeCounter' | 'cafePos' | 'park';
    lat: number;
    lon: number;
    level: number;
};

type Voice = {
    src: AudioBufferSourceNode | null;
    filter: BiquadFilterNode;
    gain: GainNode;
    panner: PannerNode;
    emitter: Emitter | null;
    kind: string;
};

const MAX_VOICES = 4;
const HEAR_METERS = 900;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let voices: Voice[] = [];
let emitters: Emitter[] = [];
let started = false;
let windowOpen = false;
let speed = 0;
let pose: { lat: number; lon: number; heading: number } | null = null;
let lastUpdate = 0;

const KIND_TONE: Record<Emitter['kind'], { freq: number; q: number; level: number }> = {
    market: { freq: 900, q: 0.9, level: 1.0 },
    shops: { freq: 1400, q: 1.1, level: 0.8 },
    hospital: { freq: 2400, q: 1.6, level: 0.45 },
    traffic: { freq: 700, q: 0.7, level: 0.7 },
    airport: { freq: 1100, q: 0.8, level: 0.85 },
    airportFood: { freq: 1300, q: 0.7, level: 0.95 },
    water: { freq: 1500, q: 0.6, level: 0.3 },
    cafe: { freq: 1250, q: 0.8, level: 0.9 },
    cafeCounter: { freq: 1900, q: 1.2, level: 0.35 },
    cafePos: { freq: 1600, q: 1.1, level: 0.3 },
    park: { freq: 1100, q: 0.7, level: 0.8 },
};

/** ชื่อตลาดจริงในกรุงเทพ ใช้เป็นจุดตลาดดัง */
const MARKET_NODES = ['talat phlu', 'minburi', 'bang kapi', 'chatuchak', 'wongwian', 'bangkhae', 'onnut'];
const HOSPITAL_NODES = ['ratchathewi', 'bangrak', 'phrakhanong', 'ladprao'];

function seedEmitters(): Emitter[] {
    const list: Emitter[] = [];
    const AIRPORTS = ['donmueang', 'suwannaphum'];
    for (const node of NODES) {
        if (node.id.indexOf('osm_') === 0) continue;
        const market = MARKET_NODES.indexOf(node.id) >= 0;
        const hospital = HOSPITAL_NODES.indexOf(node.id) >= 0;
        const airport = AIRPORTS.indexOf(node.id) >= 0;
        list.push({
            id: `node-${node.id}`,
            name: node.name,
            kind: airport ? 'airport' : market ? 'market' : hospital ? 'hospital' : 'shops',
            lat: node.lat,
            lon: node.lon,
            level: market ? 1 : 0.7,
        });
        // ในสนามบินมีโซนร้านอาหารเป็นโซนย่อย เลยจากอาคารผู้โดยสารไปทางหนึ่ง
        if (airport) {
            list.push({
                id: `node-${node.id}-food`,
                name: `${node.name} โซนร้านอาหาร`,
                kind: 'airportFood',
                lat: node.lat + 0.0012,
                lon: node.lon + 0.0016,
                level: 1,
            });
        }
    }
    // โซนสวนสาธารณะ มีนกกับเสียงสวนดังรอบตัว
    const PARK_NODES = ['silom', 'chatuchak', 'asok', 'ladprao', 'bangna', 'onnut'];
    for (const node of NODES) {
        if (PARK_NODES.indexOf(node.id) < 0) continue;
        list.push({
            id: `park-${node.id}`,
            name: `สวนสาธารณะ${node.name}`,
            kind: 'park',
            lat: node.lat,
            lon: node.lon,
            level: 1,
        });
    }
    // โซนร้านกาแฟ ใช้จุดเดียวกับร้านกาแฟที่เกมรู้จัก
    const CAFE_NODES = ['silom', 'asok', 'ladprao', 'onnut', 'chatuchak', 'wongwian', 'bangna', 'ratchathewi'];
    for (const node of NODES) {
        if (CAFE_NODES.indexOf(node.id) < 0) continue;
        list.push({
            id: `cafe-${node.id}`,
            name: `ร้านกาแฟ${node.name}`,
            kind: 'cafe',
            lat: node.lat,
            lon: node.lon,
            level: 1,
        });
    }
    // สองข้างถนนคนละแบบ ข้างหนึ่งเป็นร้านค้า อีกข้างเป็นตลาดหรือจราจร
    for (const road of ROADS) {
        for (let i = 0; i < road.path.length - 1; i += 1) {
            const a = BY_ID.get(road.path[i]);
            const b = BY_ID.get(road.path[i + 1]);
            if (!a || !b) continue;
            const midLat = (a.lat + b.lat) / 2;
            const midLon = (a.lon + b.lon) / 2;
            const dir = bearing(a, b);
            const rad = (dir + 90) * Math.PI / 180;
            const dLat = Math.cos(rad) * 0.0004;
            const dLon = Math.sin(rad) * 0.0004 / Math.cos(midLat * Math.PI / 180);
            const sideMarket = (i % 2 === 0);
            list.push({
                id: `road-${road.name}-${i}-a`,
                name: `${road.name} ฝั่งซ้าย`,
                kind: sideMarket ? 'market' : 'shops',
                lat: midLat + dLat,
                lon: midLon + dLon,
                level: sideMarket ? 0.9 : 0.6,
            });
            list.push({
                id: `road-${road.name}-${i}-b`,
                name: `${road.name} ฝั่งขวา`,
                kind: sideMarket ? 'shops' : 'traffic',
                lat: midLat - dLat,
                lon: midLon - dLon,
                level: sideMarket ? 0.6 : 0.8,
            });
        }
    }
    return list;
}

function makeNoise(context: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(context.sampleRate * seconds);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        last = last * 0.94 + white * 0.06;
        data[i] = last * 2.6;
    }
    return buffer;
}

function meters(lat: number, lon: number): { x: number; z: number } {
    const lat0 = 13.75;
    return { x: (lon - 100.5) * 111320 * Math.cos(lat0 * Math.PI / 180), z: -(lat - lat0) * 110540 };
}

function makeVoice(context: AudioContext, kind: string): Voice {
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 700;
    filter.Q.value = 0.8;
    const gain = context.createGain();
    gain.gain.value = 0.0001;
    const panner = context.createPanner();
    panner.panningModel = 'equalpower';
    panner.distanceModel = 'inverse';
    panner.refDistance = 80;
    panner.maxDistance = HEAR_METERS;
    panner.rolloffFactor = 1.3;
    filter.connect(gain);
    gain.connect(panner);
    panner.connect(master as GainNode);
    return { src: null, filter, gain, panner, emitter: null, kind };
}

function startClip(voice: Voice, buffer: AudioBuffer): void {
    if (!ctx || !buffer) return;
    try {
        voice.src?.stop();
    } catch {
        // ไม่มีอะไรให้หยุด
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.connect(voice.filter);
    // สุ่มจุดเริ่มทุกครั้ง เพื่อไม่ให้ได้ยินรอยต่อเดิมซ้ำ
    const offset = Math.random() * Math.max(0.1, buffer.duration - 1);
    src.start(0, offset);
    voice.src = src;
}

/** รอให้ไฟล์เสียงของผู้ใช้โหลดเสร็จก่อน ไม่งั้นเสียงบรรยากาศจะเริ่มด้วยเสียงสังเคราะห์หรือเงียบไปเลย */
async function waitForSamples(slots: any[], ms = 15000): Promise<void> {
    const until = Date.now() + ms;
    while (Date.now() < until) {
        if (slots.every((slot) => hasSample(slot))) return;
        await new Promise<void>((resolve) => window.setTimeout(resolve, 400));
    }
}

function reportClip(kind: string, source: string): void {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const map = (root.dataset.clips || '').split(',').filter(Boolean).filter((item) => item.split(':')[0] !== kind);
    map.push(`${kind}:${source}`);
    root.dataset.clips = map.join(',');
}

async function loadClips(context: AudioContext): Promise<void> {
    const KIND_SLOT: Record<string, any> = { market: 'amb-market', hospital: 'amb-hospital', shops: 'amb-shop', traffic: 'amb-traffic', airport: 'amb-airport', airportFood: 'amb-airport-food', water: 'amb-water', cafe: 'amb-cafe', cafeCounter: 'amb-cafe-counter', cafePos: 'amb-cafe-pos', park: 'amb-park' };
    const kinds = Object.keys(KIND_SLOT);
    const play = (kind: string, buffer: AudioBuffer) => {
        clipBuffers.set(kind, buffer);
        const voice = voices.find((item) => item.kind === kind);
        if (voice) startClip(voice, buffer);
    };
    // รอบแรก เริ่มเสียงบรรยากาศทันทีในจังหวะที่ผู้เล่นกดเริ่ม ไม่ต้องรอไฟล์ของผู้ใช้
    // โซนที่ผู้เล่นขับเข้าไปก่อนไฟล์จะโหลดเสร็จจึงไม่เงียบ
    for (const kind of kinds) {
        if (getSample(KIND_SLOT[kind] as any)) continue;
        // เสียงถนน: ถ้าไม่มีไฟล์การจราจรของผู้ใช้ ใช้เสียงถนนกรุงเทพจากชุดเสียงก่อน แล้วค่อยไฟล์ของเกม
        if (kind === 'traffic' && getSample('amb-street' as any)) {
            const street = getSample('amb-street' as any);
            if (street) {
                play(kind, street.buffer);
                reportClip(kind, 'file');
                continue;
            }
        }
        const url = CLIPS[kind];
        if (!url) {
            reportClip(kind, 'none');
            continue;
        }
        try {
            const bytes = await (await fetch(url)).arrayBuffer();
            const buffer = await context.decodeAudioData(bytes);
            play(kind, buffer);
            reportClip(kind, 'builtin');
        } catch {
            reportClip(kind, 'none');
        }
    }
    // รอบสอง พอไฟล์ของผู้ใช้โหลดเสร็จ สลับมาใช้ไฟล์ของเขา
    const wanted = kinds.map((kind) => KIND_SLOT[kind]).filter((slot) => (SAMPLE_IMPORTS as any)[slot]);
    await waitForSamples(wanted);
    for (const kind of kinds) {
        const custom = getSample(KIND_SLOT[kind] as any);
        if (!custom || !custom.buffer) continue;
        try {
            play(kind, custom.buffer);
            reportClip(kind, 'file');
            if (kind === 'water') {
                const empty = getSample('amb-water-empty' as any);
                if (empty) clipBuffers.set('waterEmpty', empty.buffer);
            }
        } catch {
            reportClip(kind, 'none');
        }
    }
}

export function ambienceWake(): void {
    try {
        if (ctx && ctx.state !== 'running' && !document.hidden) { try { const r = ctx.resume(); if (r && r.catch) r.catch((e: any) => console.warn('resume', e && e.name)); } catch { /* บันทึกไว้ด้านล่าง */ } }
    } catch { /* ปลุกไม่ได้ก็ปล่อยไว้ */ }
}

export function startAmbience(): void {
    if (started) return;
    if (typeof window === 'undefined') return;
    const Ctor = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!Ctor) return;
    try {
        ctx = new Ctor();
    } catch {
        return;
    }
    master = ctx.createGain();
    master.gain.value = windowOpen ? 1 : 0.08;
    master.connect(ctx.destination);
    voices = ['market', 'hospital', 'shops', 'traffic', 'airport', 'airportFood', 'water', 'cafe', 'cafeCounter', 'cafePos', 'park'].map((kind) => makeVoice(ctx as AudioContext, kind));
    // เคาน์เตอร์ร้านกาแฟได้ยินเฉพาะตอนจอดใกล้ ๆ ไม่ใช่ทั้งย่าน
    for (const kind of ['cafeCounter', 'cafePos']) {
        const near = voices.find((item) => item.kind === kind);
        if (near) {
            near.panner.refDistance = 25;
            near.panner.maxDistance = 320;
            near.panner.rolloffFactor = 1.8;
        }
    }
    emitters = seedEmitters();
    started = true;
    if (ctx.state === 'suspended') { try { const r = ctx.resume(); if (r && r.catch) r.catch((e: any) => console.warn('resume', e && e.name)); } catch { /* ไม่เป็นไร */ } }
    // โหลดไฟล์เสียงของผู้ใช้ตรงนี้เลย ไม่ต้องรอให้สตาร์ทเครื่องก่อน
    // ไม่งั้นเสียงบรรยากาศของร้านกาแฟ สวน สนามบิน และโซนร้านอาหารจะไม่มีไฟล์ให้เล่น
    try { loadSamples(ctx); } catch { /* โหลดไม่ได้ก็ปล่อยให้เสียงนั้นเงียบ */ }
    void loadClips(ctx);
}

export function setWindow(open: boolean): void {
    windowOpen = open;
    if (!ctx || !master) return;
    master.gain.setTargetAtTime(open ? 1 : 0.08, ctx.currentTime, 0.4);
    if (rainLayer) rainLayer.filter.frequency.setTargetAtTime(open ? 4200 : 700, ctx.currentTime, 0.4);
}

export function setSpeed(kmh: number): void {
    speed = Math.max(0, kmh);
}

export function clearPose(): void {
    pose = null;
}

export function updatePose(lat: number, lon: number, heading: number): void {
    pose = { lat, lon, heading };
}

/** เรียกทุกเฟรมได้ แต่คำนวณจริงแปดครั้งต่อวินาทีพอ ประหยัดแรงเครื่อง */
export function update(now: number): void {
    if (!started || !ctx || !master) return;
    if (now - lastUpdate < 120) return;
    lastUpdate = now;
    if (!pose) {
        for (const voice of voices) voice.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.5);
        return;
    }
    const listener = ctx.listener;
    const player = meters(pose.lat, pose.lon);
    if (listener.positionX) {
        listener.positionX.value = player.x;
        listener.positionY.value = 0;
        listener.positionZ.value = player.z;
        const rad = pose.heading * Math.PI / 180;
        listener.forwardX.value = Math.sin(rad);
        listener.forwardY.value = 0;
        listener.forwardZ.value = -Math.cos(rad);
        listener.upX.value = 0;
        listener.upY.value = 1;
        listener.upZ.value = 0;
    }
    updateFlyover(now);
    updateAnnounce();
    updateRain();
    updateBirds();
    const scored = emitters
        .map((emitter) => {
            const point = meters(emitter.lat, emitter.lon);
            const dx = point.x - player.x;
            const dz = point.z - player.z;
            return { emitter, point, dist: Math.sqrt(dx * dx + dz * dz) };
        })
        .filter((item) => item.dist < HEAR_METERS);
    let nearest = '';
    let nearestLevel = 0;
    let nearestDist = 0;
    const bedCut = announcing() ? 0.35 : 1;
    for (const voice of voices) {
        const wantKind = voice.kind === 'cafeCounter' || voice.kind === 'cafePos' ? 'cafe' : voice.kind;
        const mine = scored.filter((item) => item.emitter.kind === wantKind).sort((a, b) => a.dist - b.dist)[0];
        if (!mine) {
            voice.emitter = null;
            voice.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.4);
            continue;
        }
        const tone = KIND_TONE[mine.emitter.kind as Emitter['kind']];
        const inside = mine.emitter.kind === 'market' && mine.dist < 130;
        const level = (tone.level * mine.emitter.level + (inside ? 0.35 : 0)) * (1 + Math.min(1, speed / 80) * 0.15);
        voice.emitter = mine.emitter;
        voice.panner.positionX.value = mine.point.x;
        voice.panner.positionY.value = 0;
        voice.panner.positionZ.value = mine.point.z;
        voice.filter.frequency.setTargetAtTime(tone.freq, ctx.currentTime, 0.5);
        voice.filter.Q.setTargetAtTime(tone.q, ctx.currentTime, 0.5);
        voice.gain.gain.setTargetAtTime(Math.max(0.0001, level * currentDuck() * dayNightLevel() * (voice.kind === 'airport' ? bedCut : 1)), ctx.currentTime, 0.35);
        if (voice.kind === 'airport' && mine.dist < 400 && speed < 14) {
            maybeAnnounce(mine.point, now);
        }
        if (voice.kind === 'airportFood' && typeof document !== 'undefined') {
            document.documentElement.dataset.food = `${Math.round(mine.dist)} ${Math.round(level * 100)}`;
        }
        if (!nearest || mine.dist < nearestDist) {
            nearest = mine.emitter.name;
            nearestLevel = level;
            nearestDist = mine.dist;
        }
    }
    if (typeof document !== 'undefined') {
        const audible = Math.round(nearestLevel * 100 * (windowOpen ? 1 : 0.08));
        document.documentElement.dataset.ambience = `${nearest} ${Math.round(nearestDist)} ${audible} ${windowOpen ? 'open' : 'closed'} ${Math.round(pose.heading)}`;
    }
}

// ---------- เสียงประกาศในสนามบิน ----------
// เสียงหลักของสนามบินคือบรรยากาศวนเบา ๆ ที่ดังตลอดเวลาที่อยู่ในเขตสนามบิน
// ส่วนไฟล์ประกาศจะดังเป็นครั้งคราว เฉพาะตอนจอดหรือวิ่งช้า ๆ ในเขตสนามบินเท่านั้น
// ตอนประกาศดัง เสียงหลักจะลดลงก่อน แล้วประกาศค่อย ๆ ผุดขึ้นมาเหนือเสียงหลัก
// พอประกาศจบก็ค่อย ๆ จางลงและเสียงหลักกลับมาดังเท่าเดิม ไม่ดังชนกันสองชั้น

let announce: { src: AudioBufferSourceNode; gain: GainNode; startedAt: number; duration: number } | null = null;
let announceNextAt = 0;

function announcing(): boolean {
    return !!announce;
}

function maybeAnnounce(point: { x: number; z: number }, now: number): void {
    if (!ctx || !master || announce) return;
    if (announceNextAt === 0) {
        announceNextAt = now + 20000 + Math.random() * 20000;
        return;
    }
    if (now < announceNextAt) return;
    const custom = getSample('amb-airport-announce' as any);
    announceNextAt = now + 50000 + Math.random() * 50000;
    if (!custom) return;
    const context = ctx;
    const buffer = custom.buffer;
    const hold = Math.min(22, Math.max(6, buffer.duration));
    const gain = context.createGain();
    gain.gain.value = 0.0001;
    const panner = context.createPanner();
    panner.panningModel = 'equalpower';
    panner.distanceModel = 'inverse';
    panner.refDistance = 120;
    panner.maxDistance = HEAR_METERS;
    panner.rolloffFactor = 1;
    panner.positionX.value = point.x;
    panner.positionY.value = 0;
    panner.positionZ.value = point.z;
    const src = context.createBufferSource();
    src.buffer = buffer;
    src.loop = false;
    src.connect(gain);
    gain.connect(panner);
    panner.connect(master);
    const t = context.currentTime;
    const offset = Math.random() * Math.max(0.1, buffer.duration - hold - 1);
    try {
        src.start(t, offset);
    } catch {
        return;
    }
    gain.gain.setTargetAtTime(0.55, t + 0.1, 1.2);
    announce = { src, gain, startedAt: t, duration: hold };
    if (typeof document !== 'undefined') {
        document.documentElement.dataset.airportAnnounce = 'start';
    }
}

function updateAnnounce(): void {
    if (!ctx || !announce) return;
    const t = ctx.currentTime;
    const left = announce.duration - (t - announce.startedAt);
    if (left <= 0) {
        const dead = announce;
        announce = null;
        try {
            dead.gain.gain.setTargetAtTime(0.0001, t, 0.8);
        } catch {
            // ปรับไม่ได้ก็ปล่อยไว้
        }
        window.setTimeout(() => {
            try {
                dead.src.stop();
            } catch {
                // หยุดไม่ได้ก็ปล่อยไว้
            }
            try {
                dead.gain.disconnect();
            } catch {
                // ตัดสายไม่ได้ก็ปล่อยไว้
            }
        }, 2500);
        if (typeof document !== 'undefined') {
            document.documentElement.dataset.airportAnnounce = 'done';
        }
        return;
    }
    if (left < 3) {
        announce.gain.gain.setTargetAtTime(Math.max(0.0001, 0.55 * (left / 3)), t, 0.6);
    } else {
        announce.gain.gain.setTargetAtTime(0.55 * currentDuck(), t, 0.5);
    }
    if (typeof document !== 'undefined') {
        document.documentElement.dataset.airportAnnounce = `play ${Math.round(left)}`;
    }
}

// ---------- เสียงนกตอนเย็น ----------
// ชั้นบาง ๆ ทับเสียงถนนช่วงเย็นเท่านั้น พอเข้าช่วงกลางคืนก็หรี่หายไปช้า ๆ
type BirdLayer = { src: AudioBufferSourceNode; gain: GainNode };
let birdLayer: BirdLayer | null = null;

function updateBirds(): void {
    if (!ctx || !master) return;
    const custom = getSample('amb-birds-evening' as any);
    if (!custom) return;
    if (!birdLayer) {
        const src = ctx.createBufferSource();
        src.buffer = custom.buffer;
        src.loop = true;
        const gain = ctx.createGain();
        gain.gain.value = 0.0001;
        src.connect(gain);
        gain.connect(master);
        try {
            src.start(0, Math.random() * Math.max(0.1, custom.buffer.duration - 1));
        } catch {
            return;
        }
        birdLayer = { src, gain };
    }
    const evening = phase === 'evening' && !zoneBed;
    // ใกลสวนสาธารณะมีนกให้ได้ยินตลอดวัน ไม่ใช่แค่ตอนเย็น
    let nearPark = false;
    if (pose) {
        const player = meters(pose.lat, pose.lon);
        for (const emitter of emitters) {
            if (emitter.kind !== 'park') continue;
            const point = meters(emitter.lat, emitter.lon);
            const dx = point.x - player.x;
            const dz = point.z - player.z;
            if (Math.sqrt(dx * dx + dz * dz) < 220) { nearPark = true; break; }
        }
    }
    const level = evening ? 0.22 : nearPark ? 0.3 : 0.0001;
    birdLayer.gain.gain.setTargetAtTime(Math.max(0.0001, level * currentDuck()), ctx.currentTime, evening ? 1.6 : 2.4);
    if (typeof document !== 'undefined') {
        document.documentElement.dataset.birds = evening ? 'evening' : nearPark ? 'park' : 'off';
    }
}

// ---------- เสียงฝนนอกรถ ----------
// เล่นเฉพาะตอนเกมบอกว่าฝนตกเท่านั้น วางซ้อนกับเสียงบรรยากาศนอกทั้งหมด
// หน้าต่างปิดได้ยินเบาและทึบ หน้าต่างเปิดได้ยินชัดและดังกว่า
// ปรับความดังและความทึบตามสถานะหน้าต่างตลอดเวลา ไม่ใช่ตั้งครั้งเดียว

type RainLayer = { src: AudioBufferSourceNode; filter: BiquadFilterNode; gain: GainNode };
let rainLayer: RainLayer | null = null;
let rainOn = false;

export function setRain(on: boolean): void {
    rainOn = on;
    if (typeof document !== 'undefined') document.documentElement.dataset.rain = on ? 'on' : 'off';
    if (!ctx || !master) return;
    if (on && !rainLayer) {
        const context = ctx;
        const custom = getSample('amb-rain' as any);
        const buffer = custom ? custom.buffer : makeNoise(context, 6);
        const src = context.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        const filter = context.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = windowOpen ? 4200 : 700;
        filter.Q.value = 0.4;
        const gain = context.createGain();
        gain.gain.value = 0.0001;
        src.connect(filter);
        filter.connect(gain);
        gain.connect(master);
        try {
            src.start(0, Math.random() * Math.max(0.1, buffer.duration - 1));
        } catch {
            return;
        }
        gain.gain.setTargetAtTime(0.5, context.currentTime + 0.1, 0.9);
        rainLayer = { src, filter, gain };
    } else if (!on && rainLayer) {
        const dead = rainLayer;
        rainLayer = null;
        try {
            dead.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.8);
        } catch {
            // ปรับไม่ได้ก็ปล่อยไว้
        }
        window.setTimeout(() => {
            try {
                dead.src.stop();
            } catch {
                // หยุดไม่ได้ก็ปล่อยไว้
            }
            try {
                dead.gain.disconnect();
            } catch {
                // ตัดสายไม่ได้ก็ปล่อยไว้
            }
        }, 2500);
    }
}

function updateRain(): void {
    if (!ctx || !rainLayer) return;
    const t = ctx.currentTime;
    rainLayer.filter.frequency.setTargetAtTime(windowOpen ? 4200 : 700, t, 0.5);
    const level = (windowOpen ? 0.6 : 0.09) * currentDuck() * dayNightLevel();
    rainLayer.gain.gain.setTargetAtTime(Math.max(0.0001, level), t, 0.4);
    if (typeof document !== 'undefined') {
        document.documentElement.dataset.rainLevel = `${Math.round(level * 100)} ${windowOpen ? 'open' : 'closed'}`;
    }
}

// ---------- เครื่องบินผ่านหัว ----------
// เสียงเครื่องบินเป็นเหตุการณ์เป็นครั้งคราว ไม่ใช่เสียงวนตลอดเวลา
// วางลำโพงไว้บนฟ้า สูงจากพื้นสองร้อยหกสิบถึงสี่ร้อยแปดสิบเมตร ไม่ใช่ระดับพื้นถนน
// เครื่องบินบินเป็นเส้นตรงผ่านหัวจากข้างหนึ่งไปอีกข้างหนึ่งแล้วจางหายไป
// ตำแหน่งยึดกับแผนที่ ไม่ยึดกับรถ ถ้ารถวิ่งเร็วแซงจุดนั้นไปแล้ว เสียงจะอยู่ข้างหลังและจางไปเอง ไม่ตามรถมา
// หน้าต่างปิดได้ยินแค่รำไร หน้าต่างเปิดได้ยินเต็ม และหรี่ลงทันทีตอนเกมพูด จะได้ไม่กลบเสียงนำทาง

type Flyover = {
    startedAt: number;
    duration: number;
    ax: number;
    az: number;
    bx: number;
    bz: number;
    altitude: number;
    gain: GainNode;
    panner: PannerNode;
    src: AudioBufferSourceNode | null;
};

let flyover: Flyover | null = null;
let nextFlyoverAt = 0;
let airportNear = false;

/** บอกว่าอยู่ใกล้อนามัยการบินหรือเปล่า ใช้ตอนพาผู้โดยสารไปสนามบินภูมิภาคที่ไม่มีอยู่บนแผนที่กรุงเทพฯ */
export function setAirportNear(flag: boolean): void {
    airportNear = flag;
}

function windowLevel(): number {
    return windowOpen ? 1 : 0.12;
}

/** ระยะถึงสนามบินที่ใกล้ที่สุดบนแผนที่ หน่วยเมตร */
function nearestAirportMeters(): number {
    if (!pose) return Infinity;
    const player = meters(pose.lat, pose.lon);
    let best = Infinity;
    for (const emitter of emitters) {
        if (emitter.kind !== 'airport') continue;
        const point = meters(emitter.lat, emitter.lon);
        const dx = point.x - player.x;
        const dz = point.z - player.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < best) best = dist;
    }
    return best;
}

/** เสียงเครื่องบินสำรอง เผื่อไฟล์ของผู้ใช้ยังโหลดไม่เสร็จ ใช้เสียงสังเคราะห์แทนชั่วคราว */
function jetBuffer(context: AudioContext): AudioBuffer {
    const cached = clipBuffers.get('flyover');
    if (cached) return cached;
    const buffer = makeNoise(context, 8);
    clipBuffers.set('flyover', buffer);
    return buffer;
}

/** เรียกเครื่องบินให้บินผ่านหัวเดี๋ยวนี้ ใช้ทั้งจากเหตุการณ์ปกติและจากเมนูทดสอบ */
export function triggerFlyover(): boolean {
    if (!ctx || !master || !pose) return false;
    if (flyover) return false;
    const context = ctx;
    const player = meters(pose.lat, pose.lon);
    const custom = getSample('aircraft-flyover' as any);
    const buffer = custom ? custom.buffer : jetBuffer(context);
    if (!buffer) return false;
    if (typeof document !== 'undefined') document.documentElement.dataset.flyoverSource = custom ? 'file' : 'synth';

    // ทิศบินสุ่ม ระยะห่างจากหัวรถตอนใกล้ที่สุดสุ่ม เพื่อไม่ให้ฟังซ้ำเดิมทุกครั้ง
    const dirRad = Math.random() * Math.PI * 2;
    const dirX = Math.sin(dirRad);
    const dirZ = -Math.cos(dirRad);
    const perpX = -dirZ;
    const perpZ = dirX;
    const closest = 140 + Math.random() * 620;
    const side = Math.random() < 0.5 ? 1 : -1;
    const cx = player.x + perpX * closest * side;
    const cz = player.z + perpZ * closest * side;
    const half = 820;
    const altitude = 260 + Math.random() * 220;

    const rate = 0.9;
    const duration = Math.max(3, buffer.duration / rate);
    const panner = context.createPanner();
    panner.panningModel = 'equalpower';
    panner.distanceModel = 'inverse';
    panner.refDistance = 320;
    panner.maxDistance = 8000;
    panner.rolloffFactor = 1.1;
    const gain = context.createGain();
    gain.gain.value = 0.0001;
    const src = context.createBufferSource();
    src.buffer = buffer;
    src.loop = false;
    src.playbackRate.value = rate;
    src.connect(gain);
    gain.connect(panner);
    panner.connect(master);

    const t = context.currentTime;
    const ax = cx - dirX * half;
    const az = cz - dirZ * half;
    panner.positionX.value = ax;
    panner.positionY.value = altitude;
    panner.positionZ.value = az;
    try {
        src.start(t);
    } catch {
        return false;
    }
    flyover = {
        startedAt: t,
        duration,
        ax,
        az,
        bx: cx + dirX * half,
        bz: cz + dirZ * half,
        altitude,
        gain,
        panner,
        src,
    };
    if (typeof document !== 'undefined') {
        document.documentElement.dataset.flyover = `start ${Math.round(closest)} ${Math.round(altitude)} ${windowOpen ? 'open' : 'closed'}`;
    }
    return true;
}

function endFlyover(now: number): void {
    if (!flyover) return;
    const dead = flyover;
    flyover = null;
    try {
        if (ctx) dead.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.2);
    } catch {
        // ปรับไม่ได้ก็ปล่อยไว้
    }
    window.setTimeout(() => {
        try {
            dead.src?.stop();
        } catch {
            // หยุดไม่ได้ก็ปล่อยไว้
        }
        try {
            dead.panner.disconnect();
            dead.gain.disconnect();
        } catch {
            // ตัดสายไม่ได้ก็ปล่อยไว้
        }
    }, 900);
    if (typeof document !== 'undefined') {
        document.documentElement.dataset.flyover = 'done';
    }
    nextFlyoverAt = now + 1000;
}

/** เรียกทุกเฟรมจาก update() คุมตำแหน่งบนฟ้าและความดังตลอดการบินผ่าน */
function updateFlyover(now: number): void {
    if (!ctx) return;
    if (ctx.state === 'suspended') {
        // เบราว์เซอร์บางตัวกันเสียงไว้จนกว่าจะมีการกดจริง ปลดล็อกทุกครั้งที่ยังถูกกันอยู่
        { try { const r = ctx.resume(); if (r && r.catch) r.catch((e: any) => console.warn('resume', e && e.name)); } catch { /* ไม่เป็นไร */ } }
    }
    const t = ctx.currentTime;
    if (flyover) {
        const f = flyover;
        const k = (t - f.startedAt) / f.duration;
        if (k >= 1) {
            endFlyover(now);
            return;
        }
        const x = f.ax + (f.bx - f.ax) * k;
        const z = f.az + (f.bz - f.az) * k;
        f.panner.positionX.setTargetAtTime(x, t, 0.08);
        f.panner.positionY.setTargetAtTime(f.altitude, t, 0.08);
        f.panner.positionZ.setTargetAtTime(z, t, 0.08);
        const fadeIn = Math.min(1, k / 0.14);
        const fadeOut = Math.min(1, (1 - k) / 0.3);
        const level = 0.9 * fadeIn * fadeOut * windowLevel() * currentDuck() * dayNightLevel();
        f.gain.gain.setTargetAtTime(Math.max(0.0001, level), t, 0.18);
        if (typeof document !== 'undefined') {
            const player = pose ? meters(pose.lat, pose.lon) : null;
            const side = player ? Math.round(x - player.x) : 0;
            const behind = player ? Math.round(z - player.z) : 0;
            document.documentElement.dataset.flyover = `pass ${Math.round(k * 100)} ${Math.round(level * 100)} ${side} ${behind} ${Math.round(f.altitude)}`;
        }
        return;
    }
    if (!pose) return;
    if (nextFlyoverAt === 0) {
        nextFlyoverAt = now + 20000 + Math.random() * 20000;
        return;
    }
    if (now < nextFlyoverAt) return;
    const near = airportNear || nearestAirportMeters() < 2500;
    nextFlyoverAt = now + (near ? 16000 + Math.random() * 16000 : 45000 + Math.random() * 45000);
    const chance = near ? 0.5 : 0.18;
    if (Math.random() < chance) triggerFlyover();
}

export function stopAmbience(): void {
    started = false;
    pose = null;
    flyover = null;
    nextFlyoverAt = 0;
    announce = null;
    announceNextAt = 0;
    rainLayer = null;
    rainOn = false;
    birdLayer = null;
    if (ctx) {
        try {
            ctx.close();
        } catch {
            // ปิดไม่ได้ก็ปล่อยไว้
        }
    }
    ctx = null;
    master = null;
    voices = [];
}

/** ช่วงเวลาของวัน ใช้เลือกเสียงถนนให้ตรงกับนาฬิกา */
export type TimePhase = 'morning' | 'day' | 'evening' | 'night';

let phase: TimePhase = 'day';
let phaseLevel = 1;
/** โซนพิเศษที่แทนเสียงถนนทั้งช่วงเวลา เช่น ชายทะเล */
let zoneBed: 'beach' | null = null;

/** โซนน้ำตอนกลางวันมีคนเล่น กลางคืนกับเช้ามืดเงียบ */
function waterSlot(): 'amb-water' | 'amb-water-empty' {
    return phase === 'night' || phase === 'morning' ? 'amb-water-empty' : 'amb-water';
}

function applyWaterClip(): void {
    if (!ctx || zoneBed !== 'beach') return;
    const voice = voices.find((item) => item.kind === 'water');
    if (!voice) return;
    const slot = waterSlot();
    if (typeof document !== 'undefined') document.documentElement.dataset.waterClip = slot;
    const buffer = clipBuffers.get(slot === 'amb-water-empty' ? 'waterEmpty' : 'water');
    if (!buffer) return;
    const now = ctx.currentTime;
    voice.gain.gain.setTargetAtTime(0.0001, now, 0.6);
    window.setTimeout(() => {
        try {
            startClip(voice, buffer);
        } catch {
            // เปลี่ยนไม่ได้ก็ใช้เสียงเดิม
        }
    }, 900);
}

function bedSlot(): string {
    if (zoneBed === 'beach') return 'amb-beach';
    return phase === 'morning' ? 'amb-morning' : phase === 'day' ? 'amb-day' : phase === 'evening' ? 'amb-evening' : 'amb-night';
}

/** ตั้งโซนเสียงแทนเสียงถนน เช่น ถึงหาดแล้วให้เป็นเสียงทะเล จนกว่าจะออกจากโซน */
export function setZoneBed(next: 'beach' | null): void {
    if (zoneBed === next) return;
    zoneBed = next;
    // โซนเล่นน้ำอยู่เลยจุดที่จอดรถไปทางหนึ่ง ใช้เลเยอร์เดียวกับโซนร้านอาหารในสนามบิน
    if (next === 'beach' && pose) {
        emitters = emitters.filter((item) => item.kind !== 'water');
        emitters.push({
            id: 'beach-water',
            name: 'โซนเล่นน้ำ',
            kind: 'water',
            lat: pose.lat + 0.0011,
            lon: pose.lon + 0.0014,
            level: 1,
        });
        applyWaterClip();
    } else if (!next) {
        emitters = emitters.filter((item) => item.kind !== 'water');
    }
    if (typeof document !== 'undefined') document.documentElement.dataset.zoneBed = next || 'none';
    if (!ctx) return;
    const voice = voices.find((item) => item.kind === 'traffic');
    if (!voice) return;
    const custom = getSample(bedSlot() as any);
    const buffer = custom ? custom.buffer : clipBuffers.get('traffic');
    if (!buffer) return;
    const now = ctx.currentTime;
    voice.gain.gain.setTargetAtTime(0.0001, now, 0.35);
    window.setTimeout(() => {
        try {
            startClip(voice, buffer);
            voice.filter.frequency.setTargetAtTime(700, now, 0.6);
        } catch {
            // เปลี่ยนไม่ได้ก็ใช้เสียงเดิม
        }
    }, 620);
}

/** เสียงถนนตามช่วงเวลา เช้า กลางวัน เย็น กลางคืน สลับกันแบบหรี่ลงแล้วค่อยดังขึ้น ไม่ตัดฉับ */
export function setTimePhase(next: TimePhase): void {
    phaseLevel = next === 'night' ? 0.6 : next === 'evening' ? 0.85 : next === 'morning' ? 0.95 : 1;
    if (typeof document !== 'undefined') document.documentElement.dataset.phase = next;
    if (!ctx) {
        phase = next;
        return;
    }
    if (phase === next) return;
    phase = next;
    const voice = voices.find((item) => item.kind === 'traffic');
    if (!voice) return;
    if (zoneBed === 'beach') applyWaterClip();
    const slot = bedSlot();
    const custom = getSample(slot as any);
    // ตอนเย็นยังใช้เสียงกลางวัน แต่หรี่ลงและทึบขึ้น ให้ต่างจากกลางวันชัด
    const buffer = custom ? custom.buffer : clipBuffers.get('traffic');
    if (!buffer) return;
    const now = ctx.currentTime;
    voice.gain.gain.setTargetAtTime(0.0001, now, 0.35);
    window.setTimeout(() => {
        try {
            startClip(voice, buffer);
            voice.filter.frequency.setTargetAtTime(next === 'evening' ? 520 : 700, now, 0.6);
        } catch {
            // เปลี่ยนไม่ได้ก็ใช้เสียงเดิม
        }
    }, 620);
}

/** คงชื่อเดิมไว้ให้ที่เรียกเก่ายังทำงานได้ */
export function setNightAmbience(night: boolean): void {
    setTimePhase(night ? 'night' : 'day');
}

let duckUntil = 0;
let duckLevel = 1;

/** หรี่เสียงบรรยากาศลงชั่วคราวตอนเกมพูด จะได้ยินเสียงนำทางชัด */
export function duck(seconds = 2.4): void {
    if (!ctx) return;
    duckUntil = ctx.currentTime + seconds;
    duckLevel = 0.25;
}

/** ระดับเสียงบรรยากาศตามช่วงเวลา กลางวันดัง กลางคืนเบาลง */
export function setDayNightLevel(night: boolean): void {
    if (!ctx) return;
    dayNight = night ? 0.6 : 1;
}

let dayNight = 1;

export function currentDuck(): number {
    if (!ctx) return 1;
    if (ctx.currentTime > duckUntil) return 1;
    return duckLevel;
}

export function dayNightLevel(): number {
    return dayNight * phaseLevel;
}
