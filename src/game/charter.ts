// งานเหมาข้ามจังหวัด ใช้เส้นทางจริงสิบเส้นจากข้อมูลที่ค้นมา
// ราคาเหมาไม่ใช้มิเตอร์ ใช้วิธีตกลงราคา ซึ่งทำได้ตามกฎหมายเมื่อออกนอกกรุงเทพฯ และหกจังหวัดข้างเคียง
// ช่วงราคาคิดจากระยะทางจริง กิโลเมตรละเก้าถึงสิบสองบาท และใช้ราคาตลาดที่ค้นไว้เมื่อมี
import { thaiNumber } from './thai';

export type CharterRoad = { name: string; km: number };
export type CharterRoute = {
    id: string;
    /** ปลายทางเป็นชายทะเล ใช้เสียงทะเลตอนถึง */
    beach?: boolean;
    /** ปลายทางเป็นสนามบิน ใช้เสียงบรรยากาศสนามบินตอนถึง */
    airport?: boolean;
    name: string;
    province: string;
    km: number;
    minutes: number;
    toll: number;
    roads: CharterRoad[];
};

export const CHARTER_ROUTES: CharterRoute[] = [
    {
        id: 'ayutthaya',
        name: 'อยุธยา',
        province: 'พระนครศรีอยุธยา',
        km: 74.4,
        minutes: 64,
        toll: 130,
        roads: [
            { name: 'ทางยกระดับอุตราภิมุข', km: 28.4 },
            { name: 'ถนนพหลโยธิน', km: 17.1 },
            { name: 'ถนนสายเอเชีย', km: 17.7 },
            { name: 'ถนนโรจนะ', km: 3.1 },
        ],
    },
    {
        id: 'kanchanaburi',
        name: 'กาญจนบุรี',
        province: 'กาญจนบุรี',
        km: 135.2,
        minutes: 102,
        toll: 150,
        roads: [
            { name: 'ทางยกระดับอุตราภิมุข', km: 8.7 },
            { name: 'ถนนงามวงศ์วาน', km: 15.1 },
            { name: 'ทางหลวงพิเศษสายบางใหญ่-กาญจนบุรี', km: 95.6 },
            { name: 'ถนนอู่ทอง', km: 8.0 },
            { name: 'ถนนแสงชูโต', km: 2.3 },
        ],
    },
    {
        id: 'huahin',
        name: 'หัวหิน',
        province: 'ประจวบคีรีขันธ์',
        km: 198.4,
        minutes: 164,
        toll: 0,
        roads: [
            { name: 'ทางพิเศษศรีรัช', km: 9.6 },
            { name: 'ทางพิเศษเฉลิมมหานคร', km: 6.2 },
            { name: 'ถนนพระรามที่สอง', km: 81.4 },
            { name: 'ถนนเพชรเกษม', km: 97.8 },
        ],
    },
    {
        id: 'pattaya',
        name: 'พัทยา',
        province: 'ชลบุรี',
        km: 143.8,
        minutes: 115,
        toll: 105,
        roads: [
            { name: 'ทางพิเศษศรีรัช', km: 11.6 },
            { name: 'มอเตอร์เวย์กรุงเทพฯ-ชลบุรี', km: 78.6 },
            { name: 'มอเตอร์เวย์ชลบุรี-พัทยา', km: 47.4 },
            { name: 'ถนนสุขุมวิท', km: 5.6 },
        ],
    },
    {
        id: 'khaoyai',
        name: 'เขาใหญ่',
        province: 'นครราชสีมา',
        km: 171.6,
        minutes: 154,
        toll: 130,
        roads: [
            { name: 'ทางยกระดับอุตราภิมุข', km: 28.4 },
            { name: 'ถนนพหลโยธิน', km: 72.0 },
            { name: 'ถนนมิตรภาพ', km: 46.6 },
            { name: 'ทางหลวงชนบทนครราชสีมา', km: 23.6 },
            { name: 'ถนนธนะรัชต์', km: 3.3 },
        ],
    },
    {
        id: 'suphan',
        name: 'สุพรรณบุรี',
        province: 'สุพรรณบุรี',
        km: 106.8,
        minutes: 100,
        toll: 0,
        roads: [
            { name: 'ทางยกระดับอุตราภิมุข', km: 13.4 },
            { name: 'ถนนแจ้งวัฒนะ', km: 10.3 },
            { name: 'ถนนชัยพฤกษ์', km: 8.2 },
            { name: 'ถนนบางบัวทอง-สุพรรณบุรี', km: 68.5 },
            { name: 'ถนนมาลัยแมน', km: 2.5 },
        ],
    },
    {
        id: 'chachoengsao',
        name: 'ฉะเชิงเทรา',
        province: 'ฉะเชิงเทรา',
        km: 76.3,
        minutes: 73,
        toll: 30,
        roads: [
            { name: 'ทางพิเศษศรีรัช', km: 11.6 },
            { name: 'มอเตอร์เวย์กรุงเทพฯ-ชลบุรี', km: 45.8 },
            { name: 'ถนนสิริโสธร', km: 13.2 },
            { name: 'ถนนเทพคุณากร', km: 2.4 },
        ],
    },
    {
        id: 'nakhonnayok',
        name: 'นครนายก',
        province: 'นครนายก',
        km: 106.8,
        minutes: 100,
        toll: 130,
        roads: [
            { name: 'ทางยกระดับอุตราภิมุข', km: 26.2 },
            { name: 'ถนนรังสิต-นครนายก', km: 74.3 },
        ],
    },
    {
        id: 'nakhonpathom',
        name: 'นครปฐม',
        province: 'นครปฐม',
        km: 56.3,
        minutes: 61,
        toll: 0,
        roads: [
            { name: 'ถนนราชวิถี', km: 8.5 },
            { name: 'ถนนบรมราชชนนี', km: 31.5 },
            { name: 'ถนนเพชรเกษม', km: 12.1 },
            { name: 'ถนนเทศา', km: 2.6 },
        ],
    },
    {
        id: 'ratchaburi',
        name: 'ราชบุรี',
        province: 'ราชบุรี',
        km: 100.1,
        minutes: 93,
        toll: 0,
        roads: [
            { name: 'ถนนราชวิถี', km: 8.5 },
            { name: 'ถนนบรมราชชนนี', km: 31.5 },
            { name: 'ถนนเพชรเกษม', km: 57.2 },
        ],
    },
];

/** ราคาตลาดที่ค้นไว้จริง ใช้แทนสูตรเมื่อมี */
const MARKET: Record<string, { low: number; high: number }> = {
    huahin: { low: 1600, high: 1800 },
    pattaya: { low: 1500, high: 1700 },
};


// สนามบินภูมิภาค ใช้เป็นจุดหมายเหมาคัน ระยะทางถนนจริงจากกรุงเทพฯ
const AIRPORT_ROUTES: CharterRoute[] = [
    { id: 'airport-chiangmai', airport: true, name: 'สนามบินเชียงใหม่', province: 'เชียงใหม่', km: 695, minutes: 540, toll: 0, roads: [{ name: 'ถนนพหลโยธิน', km: 300 }, { name: 'ถนนสายเอเชีย', km: 395 }] },
    { id: 'airport-chiangrai', airport: true, name: 'สนามบินเชียงราย', province: 'เชียงราย', km: 830, minutes: 660, toll: 0, roads: [{ name: 'ถนนพหลโยธิน', km: 420 }, { name: 'ถนนเชียงราย', km: 410 }] },
    { id: 'airport-udon', airport: true, name: 'สนามบินอุดรธานี', province: 'อุดรธานี', km: 560, minutes: 450, toll: 0, roads: [{ name: 'ถนนมิตรภาพ', km: 380 }, { name: 'ถนนอุดรธานี', km: 180 }] },
    { id: 'airport-khonkaen', airport: true, name: 'สนามบินขอนแก่น', province: 'ขอนแก่น', km: 445, minutes: 360, toll: 0, roads: [{ name: 'ถนนมิตรภาพ', km: 400 }, { name: 'ถนนขอนแก่น', km: 45 }] },
    { id: 'airport-ubon', airport: true, name: 'สนามบินอุบลราชธานี', province: 'อุบลราชธานี', km: 630, minutes: 500, toll: 0, roads: [{ name: 'ถนนมิตรภาพ', km: 300 }, { name: 'ถนนอุบลราชธานี', km: 330 }] },
    { id: 'airport-hatyai', airport: true, name: 'สนามบินหาดใหญ่', province: 'สงขลา', km: 950, minutes: 780, toll: 0, roads: [{ name: 'ถนนเพชรเกษม', km: 900 }, { name: 'ถนนหาดใหญ่', km: 50 }] },
    { id: 'airport-phuket', airport: true, name: 'สนามบินภูเก็ต', province: 'ภูเก็ต', km: 840, minutes: 690, toll: 0, roads: [{ name: 'ถนนเพชรเกษม', km: 780 }, { name: 'ถนนเทพกระษัตรี', km: 60 }] },
    { id: 'airport-surat', airport: true, name: 'สนามบินสุราษฎร์ธานี', province: 'สุราษฎร์ธานี', km: 640, minutes: 520, toll: 0, roads: [{ name: 'ถนนเพชรเกษม', km: 600 }, { name: 'ถนนสุราษฎร์ธานี', km: 40 }] },
    { id: 'airport-korat', airport: true, name: 'สนามบินนครราชสีมา', province: 'นครราชสีมา', km: 260, minutes: 210, toll: 0, roads: [{ name: 'ถนนมิตรภาพ', km: 250 }, { name: 'ถนนนครราชสีมา', km: 10 }] },
    { id: 'airport-phitsanulok', airport: true, name: 'สนามบินพิษณุโลก', province: 'พิษณุโลก', km: 380, minutes: 300, toll: 0, roads: [{ name: 'ถนนพหลโยธิน', km: 370 }, { name: 'ถนนพิษณุโลก', km: 10 }] },
    { id: 'airport-nakhonsi', airport: true, name: 'สนามบินนครศรีธรรมราช', province: 'นครศรีธรรมราช', km: 780, minutes: 630, toll: 0, roads: [{ name: 'ถนนเพชรเกษม', km: 700 }, { name: 'ถนนนครศรีธรรมราช', km: 80 }] },
    { id: 'airport-ubonratchathani2', airport: true, name: 'สนามบินสกลนคร', province: 'สกลนคร', km: 650, minutes: 510, toll: 0, roads: [{ name: 'ถนนมิตรภาพ', km: 400 }, { name: 'ถนนสกลนคร', km: 250 }] },
];

export function priceRange(route: CharterRoute): { low: number; high: number } {
    const market = MARKET[route.id];
    if (market) return market;
    const low = Math.max(400, Math.round(route.km * 9 / 50) * 50);
    const high = Math.round(route.km * 12 / 50) * 50;
    return { low, high };
}

/** สี่ขั้นราคาให้เลือก ตั้งแต่ต่ำสุดถึงสูงสุดของช่วงที่สมเหตุสมผล */
export function priceOptions(route: CharterRoute): number[] {
    const { low, high } = priceRange(route);
    const step = Math.max(50, Math.round((high - low) / 3 / 50) * 50);
    const options: number[] = [];
    for (let price = low; price <= high; price += step) options.push(price);
    if (options[options.length - 1] !== high) options.push(high);
    return options.slice(0, 4);
}

/** ระยะทางในเกมย่นลงแปดเท่า เพื่อให้ขับจบในเวลาเล่นจริง ทางจริงยังบอกครบ */
// ชายทะเลใกล้กรุงเทพฯ ใช้เป็นจุดหมายเหมาคัน ระยะทางถนนจริง
const BEACH_ROUTES: CharterRoute[] = [
    { id: 'beach-bangsan', beach: true, name: 'หาดบางแสน', province: 'ชลบุรี', km: 100, minutes: 90, toll: 0, roads: [{ name: 'ถนนสุขุมวิท', km: 65 }, { name: 'ถนนบางแสน', km: 35 }] },
    { id: 'beach-pattaya', beach: true, name: 'หาดพัทยา', province: 'ชลบุรี', km: 150, minutes: 130, toll: 60, roads: [{ name: 'ทางหลวงหมายเลข 7', km: 120 }, { name: 'ถนนพัทยาใต้', km: 30 }] },
    { id: 'beach-huahin', beach: true, name: 'หาดหัวหิน', province: 'ประจวบคีรีขันธ์', km: 200, minutes: 170, toll: 0, roads: [{ name: 'ถนนเพชรเกษม', km: 160 }, { name: 'ถนนหัวหิน', km: 40 }] },
    { id: 'beach-chaam', beach: true, name: 'หาดชะอำ', province: 'เพชรบุรี', km: 170, minutes: 150, toll: 0, roads: [{ name: 'ถนนเพชรเกษม', km: 140 }, { name: 'ถนนชะอำ', km: 30 }] },
];

export const CHARTER_SCALE = 8;

export function charterLegs(route: CharterRoute): any[] {
    return route.roads.map((road, index) => ({
        dir: 'straight',
        meters: Math.max(150, Math.round(road.km * 1000 / CHARTER_SCALE / 10) * 10),
        road: road.name,
        junction: road.name,
        from: index === 0 ? 'bangkok' : route.roads[index - 1].name,
        to: road.name,
    }));
}

export function routeLabel(route: CharterRoute): string {
    return `เหมาไป${route.name} จังหวัด${route.province} ทางจริงยาว ${thaiNumber(Math.round(route.km))} กิโลเมตร`;
}

CHARTER_ROUTES.push(...AIRPORT_ROUTES);
CHARTER_ROUTES.push(...BEACH_ROUTES);
