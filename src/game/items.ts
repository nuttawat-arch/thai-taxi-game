// ของในกระเป๋าและของในร้าน ทุกชิ้นมีคำอธิบายเสมอ บางชิ้นใช้ได้ บางชิ้นดูได้อย่างเดียว
export type ItemDef = {
    id: string;
    name: string;
    price: number;
    /** ใช้ได้หรือไม่ ถ้าใช้ไม่ได้ Enter จะอ่านคำอธิบายแทน */
    usable: boolean;
    desc: string;
    hunger?: number;
    thirst?: number;
    energy?: number;
    /** กาแฟแก้่วงนอน */
    wake?: boolean;
};

export const ITEMS: ItemDef[] = [
    {
        id: 'water',
        name: 'น้ำเปล่า',
        price: 15,
        usable: true,
        desc: 'น้ำเปล่าขวดเล็ก ดื่มแล้วหายกระหาย',
        thirst: 40,
    },
    {
        id: 'coffee',
        name: 'กาแฟ',
        price: 45,
        usable: true,
        desc: 'กาแฟร้อนแก้วเล็ก ดื่มแล้วตาสว่าง หายง่วง',
        thirst: 20,
        energy: 20,
        wake: true,
    },
    {
        id: 'rice',
        name: 'ข้าวกล่อง',
        price: 60,
        usable: true,
        desc: 'ข้าวกล่องไก่ผัดกระเพรา อิ่มท้อง',
        hunger: 40,
    },
    {
        id: 'noodle',
        name: 'ก๋วยเตี๋ยว',
        price: 55,
        usable: true,
        desc: 'ก๋วยเตี๋ยวน้ำใสชามเล็ก อิ่มแต่กระหายน้ำตาม',
        hunger: 35,
        thirst: -5,
    },
    {
        id: 'map',
        name: 'แผนที่พับ',
        price: 0,
        usable: false,
        desc: 'แผนที่กระดาษพับของกรุงเทพ เปิดดูได้ แต่ในเกมใช้จีพีเอสแทน',
    },
    {
        id: 'license',
        name: 'ใบขับขี่',
        price: 0,
        usable: false,
        desc: 'ใบขับขี่ของคุณ ใช้ยืนยันตัวตนกับตำรวจ',
    },
];

export function itemById(id: string): ItemDef | null {
    return ITEMS.find((item) => item.id === id) ?? null;
}

export function shopItems(): ItemDef[] {
    return ITEMS.filter((item) => item.price > 0);
}
