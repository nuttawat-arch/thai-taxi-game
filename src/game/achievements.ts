// ความสำเร็จในเกม แบ่งตามชนิดการเล่น เพื่อให้มีอะไรให้ทำหลายทาง
// บางอันได้เร็วในสองสามเที่ยวแรก ที่เหลือใช้เวลาเล่นนานขึ้น
import { Profile } from './profile';
import { levelOf } from './upgrades';

export type AchievementKind = 'skill' | 'reliable' | 'money' | 'care' | 'night' | 'explore';

export type Achievement = {
    id: string;
    name: string;
    line: string;
    kind: AchievementKind;
    done: (profile: Profile) => boolean;
};

const UPGRADE_IDS = ['engine', 'suspension', 'ac', 'seats', 'tank'];

export function kindLabel(kind: AchievementKind): string {
    if (kind === 'skill') return 'ฝีมือขับ';
    if (kind === 'reliable') return 'ความสม่ำเสมอ';
    if (kind === 'money') return 'การเงิน';
    if (kind === 'care') return 'การดูแลผู้โดยสาร';
    if (kind === 'night') return 'งานกลางคืน';
    return 'การสำรวจเส้นทาง';
}

export const ACHIEVEMENTS: Achievement[] = [
    {
        id: 'trips-3',
        name: 'เที่ยวแรก ๆ',
        kind: 'reliable',
        line: 'ส่งผู้โดยสารครบสามเที่ยวแล้ว',
        done: (p) => p.trips >= 3,
    },
    {
        id: 'trips-10',
        name: 'คนขับประจำถนน',
        kind: 'reliable',
        line: 'ส่งผู้โดยสารครบสิบเที่ยวแล้ว',
        done: (p) => p.trips >= 10,
    },
    {
        id: 'trips-50',
        name: 'คนขับมืออาชีพ',
        kind: 'reliable',
        line: 'ส่งผู้โดยสารครบห้าสิบเที่ยวแล้ว',
        done: (p) => p.trips >= 50,
    },
    {
        id: 'stars-3x3',
        name: 'สามดาวสามเที่ยวติด',
        kind: 'care',
        line: 'ได้สามดาวขึ้นไปสามเที่ยวติดกันแล้ว',
        done: (p) => (p.starStreak || 0) >= 3,
    },
    {
        id: 'trust-80',
        name: 'คนที่เขาไว้ใจ',
        kind: 'care',
        line: 'ความไว้ใจของผู้โดยสารถึงแปดสิบแล้ว',
        done: (p) => p.trust >= 80,
    },
    {
        id: 'regular-3',
        name: 'มีลูกค้าประจำ',
        kind: 'care',
        line: 'มีลูกค้าประจำครบสามคนแล้ว',
        done: (p) => Object.keys(p.regulars || {}).length >= 3,
    },
    {
        id: 'earn-5000',
        name: 'เงินก้อนแรก',
        kind: 'money',
        line: 'หาเงินได้ครบห้าพันบาทแล้ว',
        done: (p) => p.earned >= 5000,
    },
    {
        id: 'earn-30000',
        name: 'เก็บเงินได้จริงจัง',
        kind: 'money',
        line: 'หาเงินได้ครบสามหมื่นบาทแล้ว',
        done: (p) => p.earned >= 30000,
    },
    {
        id: 'all-upgrades',
        name: 'รถครบชุด',
        kind: 'money',
        line: 'อัปเกรดรถครบทั้งห้าระบบแล้ว',
        done: (p) => UPGRADE_IDS.every((id) => levelOf(p.upgrades, id as any) >= 1),
    },
    {
        id: 'first-night',
        name: 'คนขับกลางคืน',
        kind: 'night',
        line: 'ส่งงานกลางคืนได้เป็นครั้งแรกแล้ว',
        done: (p) => (p.nightTrips || 0) >= 1,
    },
    {
        id: 'night-10',
        name: 'กลางคืนคือบ้าน',
        kind: 'night',
        line: 'ส่งงานกลางคืนครบสิบเที่ยวแล้ว',
        done: (p) => (p.nightTrips || 0) >= 10,
    },
    {
        id: 'gov-10',
        name: 'มือขวาราชการ',
        kind: 'reliable',
        line: 'ทำงานราชการครบสิบงานแล้ว',
        done: (p) => (p.govDone || 0) >= 10,
    },
    {
        id: 'explore-10',
        name: 'รู้จักกรุงเทพ',
        kind: 'explore',
        line: 'ไปส่งผู้โดยสารครบสิบจุดหมายที่ต่างกันแล้ว',
        done: (p) => (p.visited || []).length >= 10,
    },
    {
        id: 'explore-30',
        name: 'ไม่หลงทาง',
        kind: 'explore',
        line: 'ไปส่งผู้โดยสารครบสามสิบจุดหมายที่ต่างกันแล้ว',
        done: (p) => (p.visited || []).length >= 30,
    },
];

/** คืนรายการความสำเร็จที่เพิ่งปลดล็อกและยังไม่เคยประกาศ */
export function checkAchievements(profile: Profile): Achievement[] {
    const have = profile.achievements || [];
    return ACHIEVEMENTS.filter((item) => have.indexOf(item.id) < 0 && item.done(profile));
}
