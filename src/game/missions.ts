// ตัวสร้างภารกิจแบบแม่แบบ: ชื่อคน ความสัมพันธ์ จุดหมาย เหตุผล เวลา เงื่อนไข และโบนัส
// ผสมกันได้หลายร้อยแบบ และจำภารกิจล่าสุดไว้ไม่ให้ซ้ำเร็ว

export type GoalKind = 'time' | 'smooth' | 'calm' | 'rain';

export type Story = {
    id: string;
    who: string;
    why: string;
    goal: GoalKind;
    /** เงื่อนไขที่สอง ใช้กับระดับสูงขึ้น */
    second?: GoalKind;
    goalLine: string;
    failLine: string;
    minutes: number;
    bonus: number;
    trust: number;
    smoothNeed?: number;
    level: number;
    /** ช่วงเวลาที่งานนี้รับได้จริง หลังตัดกับเวลาทำการของสถานที่แล้ว */
    allowed?: Array<[number, number]>;
    /** จำนวนผู้โดยสาร ใช้คิดที่นั่งและค่าโดยสาร */
    party: number;
};

type Person = { name: string; rel: string };
type Situation = {
    id: string;
    /** ภารกิจที่เกิดเฉพาะกลางคืน */
    night?: boolean;
    /** ช่วงเวลาที่งานนี้สมเหตุสมผล หน่วยเป็นนาทีนับจากเที่ยงคืน รองรับช่วงที่ข้ามเที่ยงคืน */
    window?: [number, number];
    /** เวลาทำการของสถานที่ในงานนี้ เมื่อเรื่องของงานบอกไว้ชัดกวาตารางตามหมวด */
    hoursOverride?: [number, number];
    why: string;
    dest: string;
    goal: GoalKind;
    goalLine: string;
    failLine: string;
    /** จำนวนผู้โดยสารของงานนี้ ต้องมีที่นั่งพอจึงจะรับได้ */
    party?: number;
};

const PEOPLE: Person[] = [
    { name: 'ลุงสมชาย', rel: 'ลุง' },
    { name: 'ป้ามะลี', rel: 'ป้า' },
    { name: 'น้าสมพร', rel: 'น้า' },
    { name: 'พี่อร', rel: 'พี่สาว' },
    { name: 'ลุงประเสริฐ', rel: 'ลุง' },
    { name: 'ป้าจิ๋ม', rel: 'ป้า' },
    { name: 'น้องฟ้า', rel: 'น้องสาว' },
    { name: 'คุณแนน', rel: 'เพื่อนบ้าน' },
    { name: 'พี่ตั้ม', rel: 'พี่ชาย' },
    { name: 'น้าอ้อย', rel: 'น้า' },
    { name: 'คุณวิภา', rel: 'เจ้านาย' },
    { name: 'ลุงบุญมี', rel: 'ลุง' },
];

const SITUATIONS: Situation[] = [
    {
        id: 'hospital-visit',
        why: 'ลูกนอนอยู่โรงพยาบาล ต้องไปถึงก่อนหมดเวลาเยี่ยม',
        window: [480, 1200],
        dest: 'โรงพยาบาล',
        goal: 'time',
        goalLine: 'ต้องถึงโรงพยาบาลก่อนหมดเวลาเยี่ยม',
        failLine: 'ไปถึงช้า เขาไม่ได้เข้าเยี่ยมลูก',
    },
    {
        id: 'accident-child',
        party: 2,
        why: 'ลูกถูกรถชน ต้องพาไปส่งโรงพยาบาลให้เร็วและนุ่มที่สุด',
        dest: 'โรงพยาบาล',
        goal: 'smooth',
        goalLine: 'ต้องขับนุ่ม ไม่กระแทก ไม่ชน และถึงเร็ว',
        failLine: 'ขับกระแทกเกินไป เด็กเจ็บมากขึ้น',
    },
    {
        id: 'train',
        party: 2,
        why: 'ต้องไปขึ้นรถไฟ รถออกอีกไม่นาน',
        window: [300, 1380],
        dest: 'สถานีรถไฟ',
        goal: 'time',
        goalLine: 'ต้องถึงสถานีก่อนรถออก',
        failLine: 'ไปถึงสถานีไม่ทัน รถไฟออกไปแล้ว',
    },
    {
        id: 'market-close',
        party: 3,
        why: 'ต้องเอาของไปส่งที่ตลาดก่อนร้านปิด',
        window: [300, 1140],
        dest: 'ตลาด',
        goal: 'time',
        goalLine: 'ต้องถึงตลาดก่อนร้านปิด',
        failLine: 'ไปถึงช้า ของขายไม่ทัน',
    },
    {
        id: 'interview',
        why: 'ต้องไปสัมภาษณ์งาน ครั้งแรกในชีวิต',
        window: [480, 1020],
        dest: 'ที่ทำงาน',
        goal: 'time',
        goalLine: 'ต้องถึงก่อนเวลานัด',
        failLine: 'ไปถึงสาย เขาไม่ได้เข้าสัมภาษณ์',
    },
    {
        id: 'school-pickup',
        party: 3,
        why: 'ต้องไปรับหลานที่โรงเรียนก่อนครูกลับ',
        window: [900, 1140],
        dest: 'โรงเรียน',
        goal: 'time',
        goalLine: 'ต้องถึงโรงเรียนก่อนครูกลับ',
        failLine: 'ไปถึงช้า หลานรออยู่คนเดียว',
    },
    {
        id: 'complain',
        why: 'ต้องไปธุระด่วน แต่บ่นทุกอย่างตั้งแต่ขึ้นรถ',
        window: [510, 990],
        dest: 'ที่ว่าการอำเภอ',
        goal: 'calm',
        goalLine: 'ต้องทนบ่นให้ได้ตลอดทาง และตั้งรถให้ตรงใจเขาจนได้อย่างน้อยสามดาว',
        failLine: 'เขาบ่นหนักขึ้นและให้ไม่ถึงสามดาว',
    },
    {
        id: 'rain-delivery',
        why: 'ต้องเอาของไปส่งให้ทันเวลา แต่วันนี้ฝนตกหนักมาก',
        dest: 'ตลาด',
        goal: 'rain',
        goalLine: 'ฝนตกถนนลื่น ต้องขับช้าลงแต่ยังถึงก่อนเวลา',
        failLine: 'ไปถึงช้า ของขายไม่ทัน',
    },
    {
        id: 'night-patient',
        night: true,
        why: 'ต้องไปรับคนไข้ที่โรงพยาบาลตอนตีสอง ญาติรออยู่หน้าห้องฉุกเฉิน',
        window: [0, 300],
        dest: 'โรงพยาบาล',
        goal: 'time',
        goalLine: 'ต้องไปถึงโรงพยาบาลภายในเวลาที่ให้ คนไข้รออยู่',
        failLine: 'ไปถึงช้า ญาติต้องรอต่อ',
    },
    {
        id: 'night-club',
        party: 4,
        night: true,
        why: 'เลิกงานดึก ต้องกลับบ้านอีกฝั่งเมืองตอนดึกมาก',
        window: [1230, 240],
        dest: 'บ้าน',
        goal: 'smooth',
        goalLine: 'ถนนมืดและว่าง ต้องขับนุ่มและไม่ประมาท',
        failLine: 'ขับกระแทกหรือประมาทเกินไป',
    },
    {
        id: 'night-shift',
        party: 5,
        night: true,
        hoursOverride: [1320, 90],
        why: 'ต้องเข้ากะดึก เริ่มงานเที่ยงคืน',
        window: [1320, 90],
        dest: 'ที่ทำงาน',
        goal: 'time',
        goalLine: 'ต้องถึงที่ทำงานก่อนเริ่มกะ',
        failLine: 'ไปถึงสาย เข้าผิดกะ',
    },
    {
        id: 'mother-medicine',
        why: 'ต้องเอาธุระไปให้แม่ที่บ้านอีกฝั่งเมือง',
        window: [420, 1080],
        dest: 'บ้าน',
        goal: 'time',
        goalLine: 'ต้องถึงบ้านแม่ก่อนมืด',
        failLine: 'ไปถึงช้า แม่รออยู่',
    },
    {
        id: 'tour-group',
        party: 7,
        why: 'กรุ๊ปทัวร์ทั้งคณะต้องไปขึ้นเครื่องให้ทัน เที่ยวบินออกอีกไม่นาน',
        window: [300, 1200],
        dest: 'สนามบิน',
        goal: 'time',
        goalLine: 'ต้องพาทั้งคณะถึงสนามบินก่อนเครื่องออก และสัมภาระต้องครบ',
        failLine: 'ไปถึงช้า คณะขึ้นเครื่องไม่ทัน',
    },
    {
        id: 'factory-shift',
        party: 12,
        why: 'พนักงานกะเช้าทั้งทีมต้องไปเข้าเวรพร้อมกัน สายไม่ได้',
        window: [270, 480],
        dest: 'นิคมอุตสาหกรรม',
        goal: 'time',
        goalLine: 'ต้องพาทีมถึงนิคมก่อนเริ่มกะ',
        failLine: 'ไปถึงสาย ทั้งทีมโดนหักเงิน',
    },
    {
        id: 'school-trip',
        party: 20,
        why: 'โรงเรียนพาเด็กไปทัศนศึกษาต้องถึงก่อนเปิดพิพิธภัณฑ์',
        window: [420, 900],
        dest: 'พิพิธภัณฑ์',
        goal: 'smooth',
        goalLine: 'เด็กทั้งคัน ต้องขับนุ่มและถึงตามเวลา',
        failLine: 'ขับกระแทก เด็กเมารถ และไปถึงช้า',
    },
];

function level1Goal(situation: Situation): GoalKind {
    return situation.goal === 'smooth' || situation.goal === 'calm' ? 'time' : situation.goal;
}

/** สร้างภารกิจหนึ่งงานตามระดับของผู้เล่น และเลี่ยงงานที่เพิ่งเล่นไป */

/** เวลาทำการของสถานที่แต่ละประเภท ใช้กรองภารกิจตามเวลาจริงของเกม
 *  ข้อมูลสถานที่ในเกมมีหมวดของแต่ละที่อยู่แล้ว แต่ไม่มีช่องเวลาเปิดปิด
 *  ตารางนี้จึงยึดเวลาทำการจริงตามหมวดนั้น และตัดกับเวลาที่เรื่องของภารกิจบอกไว้ */
const DEST_HOURS: Record<string, [number, number]> = {
    'โรงพยาบาล': [0, 1440],
    'สถานีรถไฟ': [300, 1410],
    'ตลาด': [240, 1140],
    'ที่ทำงาน': [480, 1020],
    'โรงเรียน': [450, 1080],
    'ที่ว่าการอำเภอ': [510, 990],
    'สนามบิน': [0, 1440],
    'นิคมอุตสาหกรรม': [0, 1440],
    'พิพิธภัณฑ์': [540, 1080],
};

function inWindow(window: [number, number] | undefined, minutes: number | undefined): boolean {
    if (!window) return true;
    if (typeof minutes !== 'number' || !Number.isFinite(minutes)) return true;
    const now = ((Math.round(minutes) % 1440) + 1440) % 1440;
    const [from, to] = window;
    return from <= to ? now >= from && now <= to : now >= from || now <= to;
}


function scanWindows(windows: Array<[number, number] | undefined>): Array<[number, number]> {
    const ok: number[] = [];
    for (let m = 0; m < 1440; m += 5) {
        if (windows.every((w) => inWindow(w, m))) ok.push(m);
    }
    const spans: Array<[number, number]> = [];
    if (!ok.length) return spans;
    let start = ok[0];
    let prev = ok[0];
    for (const m of ok.slice(1)) {
        if (m - prev === 5) {
            prev = m;
        } else {
            spans.push([start, prev]);
            start = m;
            prev = m;
        }
    }
    spans.push([start, prev]);
    return spans;
}

function clockText(minutes: number): string {
    const m = ((minutes % 1440) + 1440) % 1440;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** ข้อความช่วงเวลาที่งานนี้รับได้ เอาไว้พูดและโชว์ในรายการ */
export function windowText(spans: Array<[number, number]> | undefined): string {
    if (!spans || !spans.length) return 'รับได้ตลอดเวลา';
    if (spans.length === 1) return `รับได้ ${clockText(spans[0][0])} ถึง ${clockText(spans[0][1])}`;
    return `รับได้ ${spans.map((span) => `${clockText(span[0])} ถึง ${clockText(span[1])}`).join(' และ ')}`;
}

/** งานที่ตอนนี้ยังไม่เปิด พร้อมเหตุผลว่าเปิดเมื่อไร ใช้พูดให้ผู้เล่นรู้ว่ามีงานอยู่แต่ยังไม่ถึงเวลา */
export function closedMissions(night: boolean, minutes?: number): Array<{ id: string; why: string; window: string }> {
    const out: Array<{ id: string; why: string; window: string }> = [];
    for (const item of SITUATIONS) {
        const spans = scanWindows([item.window, item.hoursOverride ?? DEST_HOURS[item.dest]]);
        if (!spans.length) continue;
        const openNow = typeof minutes === 'number' && inWindow(item.window, minutes) && inWindow(item.hoursOverride ?? DEST_HOURS[item.dest], minutes);
        if (openNow) continue;
        if (item.night && !night) continue;
        out.push({ id: item.id, why: item.why, window: windowText(spans) });
    }
    return out;
}

export function generateMission(level: number, recent: string[] = [], night = false, clockMinutes?: number, seats = 4): Story {
    const lv = Math.max(1, Math.min(4, level));
    // ภารกิจกลางคืนมีเฉพาะตอนกลางคืน และภารกิจกลางวันไม่โผล่ตอนกลางคืน
    // แล้วกรองตามเวลาของเกมอีกชั้น งานรับหลานที่โรงเรียนต้องเป็นช่วงบ่ายถึงเย็นเท่านั้น
    const room = Math.max(1, seats);
    // รถคันเล็กได้เฉพาะงานที่คนไม่เกินจำนวนที่นั่ง รถใหญ่จึงได้งานที่รถเล็กทำไม่ได้
    const byTime = SITUATIONS.filter((item) => (item.night ? night : !night)
        && (item.party ?? 1) <= room
        && inWindow(item.window, clockMinutes)
        && inWindow(item.hoursOverride ?? DEST_HOURS[item.dest], clockMinutes));
    const pool = byTime.filter((item) => recent.indexOf(item.id) < 0);
    const fallback = SITUATIONS.filter((item) => (item.party ?? 1) <= room);
    const list = pool.length ? pool : byTime.length ? byTime : (fallback.length ? fallback : SITUATIONS);
    const situation = list[Math.floor(Math.random() * list.length)];
    const party = situation.party ?? 1;
    const person = PEOPLE[Math.floor(Math.random() * PEOPLE.length)];

    let goal: GoalKind = lv === 1 ? level1Goal(situation) : situation.goal;
    let second: GoalKind | undefined;
    if (lv === 2) {
        second = goal === 'smooth' ? 'time' : 'smooth';
    } else if (lv >= 3) {
        second = goal === 'rain' ? 'time' : 'rain';
        if (goal === 'calm') second = 'time';
    }

    const baseMinutes = lv === 1 ? 32 : lv === 2 ? 26 : lv === 3 ? 22 : 20;
    const minutes = baseMinutes + Math.floor(Math.random() * 5);
    const baseBonus = (lv === 1 ? 80 : lv === 2 ? 120 : lv === 3 ? 170 : 220) + Math.floor(Math.random() * 5) * 10;
    // ยิ่งไปกันหลายคน ค่าตอบแทนยิ่งสูงขึ้นตามจำนวนคน
    const bonus = Math.round(baseBonus * (1 + 0.7 * (party - 1)));

    const goalLine = lv === 1
        ? situation.goalLine
        : `${situation.goalLine} และ ${lv >= 3 ? 'ต้องทำได้ท่ามกลางฝนตกหนัก' : 'ต้องขับให้ นุ่มนวล ไปด้วย'}`;

    return {
        id: situation.id,
        who: `${person.name}`,
        why: situation.why,
        goal,
        second,
        goalLine,
        failLine: situation.failLine,
        minutes,
        bonus,
        trust: lv === 1 ? 3 : lv === 2 ? 4 : lv === 3 ? 5 : 6,
        smoothNeed: 2,
        level: lv,
        allowed: scanWindows([situation.window, situation.hoursOverride ?? DEST_HOURS[situation.dest]]),
        party,
    };
}

/** งานเก่าที่เคยมีในเกม ยังใช้เป็นตัวอย่างในหน้าความช่วยเหลือได้ */
export const STORIES: Story[] = SITUATIONS.map((situation, index) => ({
    id: situation.id,
    who: PEOPLE[index % PEOPLE.length].name,
    why: situation.why,
    goal: situation.goal,
    goalLine: situation.goalLine,
    failLine: situation.failLine,
    minutes: 24,
    bonus: 120,
    trust: 4,
    level: 1,
    party: situation.party ?? 1,
}));

export function pickStory(): Story {
    return generateMission(1, []);
}

export function goalLabel(goal: GoalKind): string {
    if (goal === 'time') return 'งานจับเวลา';
    if (goal === 'smooth') return 'งานที่ต้องขับนุ่ม';
    if (goal === 'calm') return 'งานที่ต้องรับมือคนบ่น';
    return 'งานท่ามกลางฝนตกหนัก';
}

export function conditionLine(story: Story): string {
    const parts = [goalLabel(story.goal)];
    if (story.second) parts.push(goalLabel(story.second));
    return parts.join(' และ ');
}
