// ความชอบของผู้โดยสารเรื่องแอร์กับหน้าต่าง และการคิดดาวจากความพอใจ
// ผู้โดยสารแต่ละคนชอบไม่เหมือนกัน ถ้าเซ็ตรถไม่ตรงใจ เขาจะให้ดาวน้อยลง

export type ComfortOpts = {
    /** แอร์แรงขึ้นจากของที่อัปเกรดแล้ว */
    acPower?: number;
    /** ความนุ่มนวลของการขับ 0 ถึง 3 */
    smooth?: number;
    /** เบาะดีขึ้น */
    seats?: number;
};

export type Pref = {
    id: string;
    /** ประโยคที่เกมบอกตอนผู้โดยสารขึ้นรถ */
    line: string;
    score: (ac: number, windowOpen: boolean) => number;
};

export const PREFS: Pref[] = [
    {
        id: 'carsick',
        line: 'ผู้โดยสารบอกว่ารถเมาง่าย ขอให้เปิดหน้าต่างและลดแอร์',
        score: (ac, windowOpen) => (windowOpen ? 0.6 : 0) + (ac === 0 ? 0.4 : ac === 1 ? 0.2 : 0),
    },
    {
        id: 'cold',
        line: 'ผู้โดยสารบอกว่าขี้หนาว ขอแอร์เบา ๆ',
        score: (ac) => (ac === 0 ? 0.7 : ac === 1 ? 1 : ac === 2 ? 0.4 : 0.1),
    },
    {
        id: 'hot',
        line: 'ผู้โดยสารบอกว่าร้อนง่าย ขอแอร์แรง ๆ',
        score: (ac) => (ac >= 3 ? 1 : ac === 2 ? 0.7 : ac === 1 ? 0.4 : 0.1),
    },
    {
        id: 'fussy',
        line: 'ผู้โดยสารคนนี้บ่นทุกเรื่องตั้งแต่ขึ้นรถ แอร์ หน้าต่าง เส้นทาง และราคา ต้องตั้งรถให้ตรงใจเขาจริง ๆ',
        score: (ac, windowOpen) => (ac === 2 && !windowOpen ? 1 : ac === 1 || ac === 3 ? 0.6 : 0.3),
    },
    {
        id: 'chatty',
        line: 'ผู้โดยสารคนนี้ชวนคุยตลอดทาง และชอบให้ขับเรื่อย ๆ ไม่ต้องรีบ',
        score: (ac) => (ac >= 1 && ac <= 2 ? 0.9 : 0.5),
    },
    {
        id: 'easy',
        line: 'ผู้โดยสารบอกว่าอะไรก็ได้ ขอให้ถึงที่หมายไว ๆ',
        score: (ac) => (ac >= 1 && ac <= 2 ? 1 : 0.6),
    },
];

export function pickPref(): Pref {
    return PREFS[Math.floor(Math.random() * PREFS.length)];
}

export function prefById(id: string): Pref {
    return PREFS.find((pref) => pref.id === id) ?? PREFS[3];
}

/** รีวิวสั้น ๆ ที่ผู้โดยสารเขียนให้หลังจบเที่ยว */
export function reviewText(prefId: string, stars: number): string {
    const pref = prefById(prefId);
    if (stars >= 3) return `ผู้โดยสารเขียนรีวิวว่า ขับดีมาก ตรงใจเรื่อง${pref.id === 'easy' ? 'ความสะดวก' : 'ความสบาย'} จะเรียกอีก`;
    if (stars === 2) return 'ผู้โดยสารเขียนรีวิว่า ใช้ได้ แต่ยังไม่ตรงใจเรื่องความสบาย';
    if (stars === 1) return 'ผู้โดยสารเขียนรีวิว่า ไม่ค่อยประทับใจ รถไม่ตรงกับที่ขอ';
    return 'ผู้โดยสารเขียนรีวิว่า แย่มาก จะไม่เรียกซ้ำ';
}

export function acLabel(ac: number): string {
    if (ac <= 0) return 'แอร์ปิด';
    if (ac === 1) return 'แอร์เบา';
    if (ac === 2) return 'แอร์กลาง';
    return 'แอร์แรง';
}

/** ให้ดาวศูนย์ถึงสามดวง พร้อมประโยคบอกเหตุผล */
export type ComfortDetail = {
    stars: number;
    line: string;
    /** คำอธิบายทุกเกณฑ์ทีละข้อ ใช้พูดให้ผู้เล่นฟังหลังจบเที่ยว */
    detail: string;
    /** คะแนนความพอใจเป็นเปอร์เซ็นต์ */
    percent: number;
};

export function rateComfort(prefId: string, ac: number, windowOpen: boolean, opts: ComfortOpts = {}): ComfortDetail {
    const pref = prefById(prefId);
    const power = opts.acPower ?? 1;
    const smooth = Math.max(0, Math.min(3, opts.smooth ?? 1));
    const seats = Math.max(0, Math.min(3, opts.seats ?? 0));
    // แอร์ที่แรงขึ้นทำให้ผู้โดยสารที่ร้อนง่ายหรือขี้หนาวพอใจได้ง่ายขึ้น
    const effective = prefId === 'hot' ? Math.min(3, ac + (power - 1)) : ac;
    let score = Math.max(0, Math.min(1, pref.score(effective, windowOpen)));
    // ขับนุ่มนวลและเบาะดีช่วยเพิ่มความพอใจ
    score = Math.min(1, score + (smooth - 1) * 0.12 + seats * 0.06);
    const stars = Math.round(score * 3);
    const windowLine = windowOpen ? 'หน้าต่างเปิด' : 'หน้าต่างปิด';
    const smoothLine = smooth >= 3 ? 'รถนุ่มมาก' : smooth === 2 ? 'รถนุ่มใช้ได้' : 'รถยังกระด้าง';
    // แยกให้เห็นว่าดาวมาจากอะไร แต่ละเกณฑ์ผ่านหรือไม่ และตกเพราะอะไร
    const prefScore = Math.max(0, Math.min(1, pref.score(effective, windowOpen)));
    const prefPass = prefScore >= 0.6;
    const smoothPass = smooth >= 2;
    const seatsPass = seats >= 1;
    const bits: string[] = [];
    bits.push(`คะแนนความพอใจ ${Math.round(score * 100)} จาก 100 ได้ ${stars} ดาว`);
    bits.push(`ข้อหนึ่ง ความตรงใจเรื่องแอร์กับหน้าต่าง ${prefPass ? 'ผ่าน' : 'ไม่ผ่าน'} เพราะตั้งไว้ ${acLabel(ac)} ${windowLine} ส่วนผู้โดยสารคนนี้${pref.line}`);
    bits.push(`ข้อสอง ความนุ่มนวลในการขับ ${smoothPass ? 'ผ่าน' : 'ไม่ผ่าน'} ระดับ ${smooth} จาก 3 ${smoothPass ? smoothLine : 'ขับกระแทกจนความนุ่มลดลง'}`);
    bits.push(`ข้อสาม เบาะโดยสาร ${seatsPass ? 'ผ่าน' : 'ไม่ผ่าน'} ${seatsPass ? `อัปเกรดแล้ว ${seats} ระดับ` : 'ยังไม่ได้อัปเกรดเบาะ จึงไม่ได้คะแนนส่วนนี้'}`);
    if (stars < 3) {
        const worst = !prefPass ? 'เรื่องแอร์กับหน้าต่าง' : !smoothPass ? 'เรื่องความนุ่มของการขับ' : !seatsPass ? 'เรื่องเบาะโดยสาร' : 'คะแนนรวมยังไม่ถึงสามดาว';
        bits.push(`สรุปที่ได้ไม่ถึงสามดาวเพราะ${worst}`);
    }
    const detail = bits.join(' ');
    if (stars >= 3) return { stars, line: `ผู้โดยสารพอใจมาก ได้ สาม ดาว ${acLabel(ac)} ${windowLine} ${smoothLine}`, detail, percent: Math.round(score * 100) };
    if (stars === 2) return { stars, line: `ผู้โดยสารพอใจพอใช้ ได้ สอง ดาว ${acLabel(ac)} ${windowLine} ${smoothLine}`, detail, percent: Math.round(score * 100) };
    if (stars === 1) return { stars, line: `ผู้โดยสารไม่ค่อยพอใจ ได้ หนึ่ง ดาว ${acLabel(ac)} ${windowLine} ${smoothLine}`, detail, percent: Math.round(score * 100) };
    return { stars, line: `ผู้โดยสารไม่พอใจเลย ไม่ได้ดาว ${acLabel(ac)} ${windowLine} ${smoothLine}`, detail, percent: Math.round(score * 100) };
}
