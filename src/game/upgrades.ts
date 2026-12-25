// อัปเกรดรถคันเดิม มีห้าระบบ แต่ละระบบมีสามระดับ แต่ละระดับมีผลจริง
// เครื่องแรงขึ้นทำให้วิ่งเร็วขึ้น ช่วงล่างดีขึ้นทำให้คะแนนความนุ่มนวลดีขึ้น
// แอร์แรงขึ้นทำให้ผู้โดยสารที่ร้อนง่ายพอใจได้ง่ายขึ้น เบาะดีขึ้นทำให้ได้ทิปมากขึ้น
// ถังใหญ่ขึ้นทำให้ค่าน้ำมันต่อเที่ยวถูกลง
import { thaiNumber } from './thai';

export type UpgradeId = 'engine' | 'suspension' | 'ac' | 'seats' | 'tank';

export type UpgradeLevel = {
    price: number;
    /** ผลที่ได้ อ่านออกเสียงได้ */
    effect: string;
};

export type Upgrade = {
    id: UpgradeId;
    name: string;
    /** คำอธิบายว่าอัปเกรดนี้ช่วยอะไร */
    desc: string;
    levels: UpgradeLevel[];
};

export const UPGRADES: Upgrade[] = [
    {
        id: 'engine',
        name: 'เครื่องยนต์',
        desc: 'เครื่องแรงขึ้น วิ่งเร็วขึ้น ถึงที่หมายไวขึ้น',
        levels: [
            { price: 900, effect: 'ความเร็วสูงสุดเพิ่มขึ้น หก กิโลเมตรต่อชั่วโมง' },
            { price: 1800, effect: 'ความเร็วสูงสุดเพิ่มขึ้นอีก หก กิโลเมตรต่อชั่วโมง' },
            { price: 3200, effect: 'ความเร็วสูงสุดเพิ่มขึ้นอีก หก กิโลเมตรต่อชั่วโมง' },
        ],
    },
    {
        id: 'suspension',
        name: 'ช่วงล่างและยาง',
        desc: 'รถนุ่มขึ้น ขับผ่านหลุมแล้วผู้โดยสารไม่สะเทือน',
        levels: [
            { price: 700, effect: 'คะแนนความนุ่มนวลเพิ่ม หนึ่ง ระดับ' },
            { price: 1500, effect: 'คะแนนความนุ่มนวลเพิ่มอีก หนึ่ง ระดับ' },
            { price: 2600, effect: 'คะแนนความนุ่มนวลเพิ่มอีก หนึ่ง ระดับ' },
        ],
    },
    {
        id: 'ac',
        name: 'แอร์',
        desc: 'แอร์เย็นแรงขึ้น ผู้โดยสารที่ร้อนง่ายพอใจได้ง่ายขึ้น',
        levels: [
            { price: 600, effect: 'แอร์แรงขึ้นครึ่งระดับ' },
            { price: 1300, effect: 'แอร์แรงขึ้นอีกครึ่งระดับ' },
            { price: 2200, effect: 'แอร์แรงขึ้นอีกครึ่งระดับ' },
        ],
    },
    {
        id: 'seats',
        name: 'เบาะและภายใน',
        desc: 'เบาะนุ่มขึ้น ห้องโดยสารเงียบขึ้น ผู้โดยสารให้ทิปมากขึ้น',
        levels: [
            { price: 800, effect: 'ทิปเพิ่มขึ้น สิบ บาท' },
            { price: 1700, effect: 'ทิปเพิ่มขึ้นอีก สิบ บาท' },
            { price: 2900, effect: 'ทิปเพิ่มขึ้นอีก สิบ บาท' },
        ],
    },
    {
        id: 'tank',
        name: 'ถังน้ำมัน',
        desc: 'ถังใหญ่ขึ้น เติมน้อยลง ค่าน้ำมันต่อเที่ยวถูกลง',
        levels: [
            { price: 500, effect: 'ค่าน้ำมันต่อเที่ยวลดลง สอง สตางค์ต่อกิโลเมตร' },
            { price: 1100, effect: 'ค่าน้ำมันต่อเที่ยวลดลงอีก สอง สตางค์ต่อกิโลเมตร' },
            { price: 1900, effect: 'ค่าน้ำมันต่อเที่ยวลดลงอีก สอง สตางค์ต่อกิโลเมตร' },
        ],
    },
];

export type Upgrades = Record<UpgradeId, number>;

export function newUpgrades(): Upgrades {
    return { engine: 0, suspension: 0, ac: 0, seats: 0, tank: 0 };
}

export function upgradeById(id: string): Upgrade | null {
    return UPGRADES.find((item) => item.id === id) ?? null;
}

export function levelOf(upgrades: Upgrades, id: UpgradeId): number {
    return Math.max(0, Math.min(3, upgrades[id] ?? 0));
}

/** ความเร็วสูงสุดที่ได้จากเครื่องที่อัปเกรดแล้ว */
export function engineBonus(upgrades: Upgrades): number {
    return levelOf(upgrades, 'engine') * 6;
}

/** คะแนนความนุ่มนวลจากการขับ 0 ถึง 3 บวกของรถ */
export function smoothBonus(upgrades: Upgrades): number {
    return levelOf(upgrades, 'suspension');
}

/** แอร์แรงขึ้นครึ่งระดับต่อหนึ่งระดับ */
export function acPower(upgrades: Upgrades): number {
    return 1 + levelOf(upgrades, 'ac') * 0.5;
}

/** ทิปเพิ่มขึ้นระดับละสิบบาท */
export function seatBonus(upgrades: Upgrades): number {
    return levelOf(upgrades, 'seats') * 10;
}

/** ค่าน้ำมันต่อกิโลเมตร ถูกถังใหญ่ขึ้น */
export function fuelPerKm(upgrades: Upgrades): number {
    return Math.max(0.2, 1.2 - levelOf(upgrades, 'tank') * 0.2);
}

export function upgradeLine(upgrade: Upgrade, level: number): string {
    if (level >= upgrade.levels.length) return `${upgrade.name} อัปเกรดครบทุกขั้นแล้ว`;
    const next = upgrade.levels[level];
    return `${upgrade.name} ระดับ ${thaiNumber(level)} ต่อไประดับ ${thaiNumber(level + 1)} ราคา ${thaiNumber(next.price)} บาท ${next.effect}`;
}
