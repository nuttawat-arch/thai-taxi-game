// ข้อมูลคนขับ รถ และของกิน ต่อจากเกมต้นแบบ ปรับเวลาให้อ่านเป็นคำไทย
import { thaiNumber } from './thai';
import { Upgrades, engineBonus, newUpgrades } from './upgrades';

export type Car = { id: string; name: string; price: number; level: number; maxSpeed: number; comfort: number; blurb: string; body: 'sedan' | 'other'; kind: string; seats: number; noDoors?: boolean };

// รถเจ็ดแบบที่ขายจริงในไทย เรียงตามลำดับที่ซื้อได้
export const CARS: Car[] = [
    { id: 'corolla', name: 'โตโยต้า โคโรลล่า อัลติส', price: 2200, level: 2, maxSpeed: 96, comfort: 2, blurb: 'รถซีดานเกียร์อัตโนมัติ เงียบและนุ่มพอใช้', body: 'sedan', kind: 'sedan', seats: 4 },
    { id: 'wave', name: 'ฮอนด้า เวฟ', price: 0, level: 1, maxSpeed: 74, comfort: 0, blurb: 'มอเตอร์ไซค์รับจ้าง คล่องตัวที่สุดในซอย แต่รับได้คนเดียวและต้องตกลงราคากัน', body: 'other', kind: 'motorcycle', seats: 1, noDoors: true },
    { id: 'city', name: 'ฮอนด้า ซิตี้', price: 1800, level: 2, maxSpeed: 88, comfort: 1, blurb: 'รถเล็กประหยัดน้ำมัน จอดง่าย กินน้ำมันน้อย', body: 'sedan', kind: 'ecocar', seats: 3 },
    { id: 'dmax', name: 'อีซูซุ ดีแมคซ์', price: 4800, level: 3, maxSpeed: 100, comfort: 1, blurb: 'กระบะตอนเดียว ทนและแรง แต่กระเทือนกว่าซีดาน', body: 'other', kind: 'pickup', seats: 2 },
    { id: 'revo', name: 'โตโยต้า ไฮลักซ์ รีโว', price: 6400, level: 3, maxSpeed: 104, comfort: 2, blurb: 'กระบะยกสูง นั่งสบายขึ้น มองเห็นถนนไกลขึ้น', body: 'other', kind: 'pickup-high', seats: 4 },
    { id: 'taxi5', name: 'แท็กซี่ห้าที่นั่ง', price: 8500, level: 3, maxSpeed: 92, comfort: 3, blurb: 'แท็กซี่ขนาดใหญ่ รับผู้โดยสารห้าคน เหมาะกับงานรับส่งแบบกลุ่ม', body: 'other', kind: 'van', seats: 5 },
    { id: 'hiace', name: 'โตโยต้า ไฮเอซ', price: 11000, level: 4, maxSpeed: 92, comfort: 3, blurb: 'รถตู้โดยสาร นั่งได้หลายคน ผู้โดยสารชอบเวลามากันเป็นกลุ่ม', body: 'other', kind: 'van', seats: 9 },
    { id: 'ofbus', name: 'เมอร์เซเดส-เบนซ์ โอเอฟ', price: 26000, level: 5, maxSpeed: 80, comfort: 3, blurb: 'รถบัสโดยสาร คันใหญ่ที่สุด รับคนได้มาก แต่ช้าและเลี้ยวยาก', body: 'other', kind: 'bus', seats: 30 },
];

export type BagEntry = { id: string; qty: number };

export type Profile = {
    driverName: string;
    level: number;
    money: number;
    carId: string;
    /** รถทุกคันที่เขามี ใช้เลือกคันที่จะออกรถได้ */
    owned: string[];
    trips: number;
    atNode: string;
    hunger: number;
    thirst: number;
    energy: number;
    day: number;
    minutes: number;
    earned: number;
    drowsy: boolean;
    bag: BagEntry[];
    /** สถานะรถ ผูกกับความพอใจของผู้โดยสาร */
    ac: number;
    windowOpen: boolean;
    meterOn: boolean;
    stars: number;
    /** กุญแจและเครื่องยนต์ off = ยังไม่ใส่กุญแจ key = ใส่แล้วยังไม่สตาร์ท running = เครื่องติด */
    ignition: 'off' | 'key' | 'running';
    upgrades: Upgrades;
    /** ลูกค้าประจำ จำชื่อ จำนวนเที่ยว และความชอบไว้ */
    regulars: { name: string; rides: number; pref: string }[];
    /** จำนวนงานราชการที่ปฏิเสธต่อเนื่อง */
    govDeclined: number;
    /** ความไว้ใจสะสม 0 ถึง 100 มาจากดาวที่ผู้โดยสารให้ */
    trust: number;
    /** น้ำมันในถัง 0 ถึง 100 */
    fuel: number;
    /** ฝนตกหนักอยู่หรือไม่ ใช้กับงานที่กำหนดให้ฝนตก */
    rain: boolean;
    /** รหัสภารกิจที่เพิ่งเล่นไป กันไม่ให้ซ้ำเร็ว */
    storyHistory: string[];
    /** ประตูล็อกอยู่หรือไม่ ผู้โดยสารขึ้นไม่ได้ถ้าล็อก */
    doorsLocked: boolean;
    /** คาดเข็มขัดนิรภัยแล้วหรือยัง */
    seatbelt: boolean;
    /** เบรกมือขึ้นอยู่หรือไม่ */
    handbrake: boolean;
    /** ออนดิวตี้รับงานอยู่หรือไม่ */
    onDuty: boolean;
    /** สามดาวติดกันกี่เที่ยว */
    starStreak: number;
    /** งานกลางคืนที่ทำสำเร็จ */
    nightTrips: number;
    /** งานราชการที่ทำสำเร็จ */
    govDone: number;
    /** รหัสความสำเร็จที่ประกาศไปแล้ว */
    achievements: string[];
    /** จุดหมายที่เคยไปส่งแล้ว ไม่นับซ้ำ */
    visited: string[];
    /** เกียร์ R ถอย N ว่าง D ขับ */
    gear: 'R' | 'N' | 'D';
    /** ระดับเสียง 0 ถึง 1 */
    volume: number;
    /** รีวิวล่าสุด เก็บไว้ให้ฟังย้อนหลัง */
    reviews: { stars: number; text: string }[];
};

export const REGULAR_AFTER = 3;

export function newProfile(atNode: string): Profile {
    return {
        driverName: 'คนขับ',
        level: 1,
        money: 1000,
        carId: 'wave',
        owned: ['wave'],
        trips: 0,
        atNode,
        hunger: 80,
        thirst: 80,
        energy: 90,
        day: 1,
        minutes: 7 * 60,
        earned: 0,
        drowsy: false,
        ac: 2,
        windowOpen: false,
        meterOn: true,
        stars: 0,
        ignition: 'off',
        upgrades: newUpgrades(),
        regulars: [],
        govDeclined: 0,
        trust: 50,
        fuel: 80,
        rain: false,
        storyHistory: [],
        doorsLocked: true,
        seatbelt: false,
        handbrake: true,
        onDuty: true,
        starStreak: 0,
        nightTrips: 0,
        govDone: 0,
        achievements: [],
        visited: [],
        gear: 'D',
        volume: 0.7,
        reviews: [],
        bag: [
            { id: 'water', qty: 1 },
            { id: 'map', qty: 1 },
            { id: 'license', qty: 1 },
        ],
    };
}

/** เลือกจำนวนผู้โดยสารของเที่ยวหนึ่ง ตามจำนวนที่นั่งของรถคันนั้น */
export function pickRiders(seats: number): number {
    const room = Math.max(1, Math.min(30, seats));
    if (room === 1) return 1;
    const roll = Math.random();
    if (roll < 0.6) return 1;
    if (roll < 0.85) return Math.min(2, room);
    if (roll < 0.95) return Math.min(3, room);
    return Math.max(1, Math.min(room, 2 + Math.floor(Math.random() * (room - 1))));
}

/** ค่าโดยสารเมื่อมีผู้โดยสารหลายคน: คนแรกเต็มราคา คนต่อไปคิดเจ็ดสิบเปอร์เซ็นต์ */
export function groupMultiplier(riders: number): number {
    const n = Math.max(1, riders);
    return 1 + 0.7 * (n - 1);
}

export function carOf(profile: Profile): Car {
    return CARS.find((car) => car.id === profile.carId) ?? CARS[0];
}

export function maxSpeed(profile: Profile): number {
    const car = carOf(profile);
    let limit = car.maxSpeed + engineBonus(profile.upgrades);
    if (profile.energy < 25) limit -= 18;
    if (profile.hunger < 25) limit -= 12;
    if (profile.thirst < 25) limit -= 12;
    return Math.max(40, limit);
}

export function withTrust(profile: Profile, delta: number): Profile {
    return { ...profile, trust: Math.max(0, Math.min(100, profile.trust + delta)) };
}

export function withReview(profile: Profile, stars: number, text: string): Profile {
    return { ...profile, reviews: [{ stars, text }, ...profile.reviews].slice(0, 20) };
}

export function trustLine(profile: Profile): string {
    if (profile.trust >= 80) return 'ความไว้ใจสูงมาก ลูกค้าเรียกเข้ามาไม่ขาด';
    if (profile.trust >= 60) return 'ความไว้ใจดี ลูกค้าเรียกสม่ำเสมอ';
    if (profile.trust >= 40) return 'ความไว้ใจปานกลาง';
    if (profile.trust >= 20) return 'ความไว้ใจต่ำ ลูกค้าเริ่มน้อยลง';
    return 'ความไว้ใจต่ำมาก แทบไม่มีคนเรียก';
}

export function regularOf(profile: Profile, name: string): { name: string; rides: number; pref: string } | null {
    return profile.regulars.find((item) => item.name === name) ?? null;
}

/** เพิ่มเที่ยวให้ลูกค้า ถ้าถึงเกณฑ์ก็กลายเป็นลูกค้าประจำ */
export function afterRide(profile: Profile, name: string, pref: string): Profile {
    const list = profile.regulars.map((item) => ({ ...item }));
    const found = list.find((item) => item.name === name);
    if (found) {
        found.rides += 1;
        found.pref = pref;
    } else {
        list.push({ name, rides: 1, pref });
    }
    return { ...profile, regulars: list };
}

export function needsNote(profile: Profile): string {
    const parts: string[] = [];
    if (profile.energy < 25) parts.push('ง่วงนอน');
    if (profile.hunger < 25) parts.push('หิวข้าว');
    if (profile.thirst < 25) parts.push('กระหายน้ำ');
    return parts.join(' ');
}

/** เวลาในเกมเป็นนาฬิกา อ่านเป็นคำไทยล้วน เช่น สิบเอ็ดนาฬิกา สี่สิบห้านาที */
export function thaiClock(minutes: number): string {
    const total = Math.max(0, Math.round(minutes));
    const hour = Math.floor((total % 1440) / 60);
    const minute = total % 60;
    if (minute === 0) return `${thaiNumber(hour)} นาฬิกา`;
    return `${thaiNumber(hour)} นาฬิกา ${thaiNumber(minute)} นาที`;
}

export function afterTrip(profile: Profile, minutes: number): Profile {
    const next: Profile = {
        ...profile,
        trips: profile.trips + 1,
        minutes: profile.minutes + minutes,
        hunger: Math.max(0, profile.hunger - 10),
        thirst: Math.max(0, profile.thirst - 14),
        energy: Math.max(0, profile.energy - 9),
    };
    const progress = next.trips + Math.floor(next.stars / 6) + Math.floor(next.trust / 20);
    const level = 1 + Math.floor(progress / 5);
    next.level = Math.max(next.level, level);
    return next;
}

/** กลางคืนหรือไม่ คิดจากนาฬิกาในเกม เริ่มมืดหกโมงเย็นถึงหกโมงเช้า */
export function isNight(minutes: number): boolean {
    const hour = Math.floor((Math.max(0, minutes) % 1440) / 60);
    return hour >= 18 || hour < 6;
}
