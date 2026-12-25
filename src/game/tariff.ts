// อัตราค่าโดยสารมิเตอร์จริงของกรุงเทพฯ ตามประกาศกระทรวงคมนาคม พ.ศ. 2565
// เริ่มใช้ 13 มกราคม 2566 เงินตก 40 บาทสำหรับรถเก๋งและแวน 35 บาทสำหรับรถประเภทอื่น
// แล้วคิดตามช่วงกิโลเมตร บวกค่าอยู่กับที่ตอนรถวิ่งช้ากว่าหกกิโลเมตรต่อชั่วโมง

export const FLAG_FALL_SEDAN = 40;
export const FLAG_FALL_OTHER = 35;
export const WAITING_BAHT_PER_MINUTE = 3;
export const WAITING_SPEED_LIMIT = 6;
export const AIRPORT_SURCHARGE = 50;
export const DISPATCH_SURCHARGE = 20;

const BANDS: { from: number; to: number | null; perKm: number }[] = [
    { from: 1, to: 10, perKm: 6.5 },
    { from: 10, to: 20, perKm: 7 },
    { from: 20, to: 40, perKm: 8 },
    { from: 40, to: 60, perKm: 8.5 },
    { from: 60, to: 80, perKm: 9 },
    { from: 80, to: null, perKm: 10.5 },
];

/** ค่าโดยสารตามระยะทาง ยังไม่ปัดเศษ ไม่รวมค่าอยู่กับที่และค่าบริการอื่น */
export function meterFareExact(km: number, flagFall: number): number {
    const distance = Math.max(0, km);
    let fare = flagFall;
    let cursor = 1;
    if (distance <= 1) return fare;
    for (const band of BANDS) {
        const end = band.to === null ? distance : Math.min(distance, band.to);
        if (end > cursor) {
            fare += (end - cursor) * band.perKm;
            cursor = end;
        }
        if (band.to !== null && distance <= band.to) break;
    }
    return fare;
}

/** ค่าโดยสารที่มิเตอร์แสดง ปัดเป็นจำนวนเต็มบาท */
export function meterFare(km: number, flagFall: number): number {
    return Math.round(meterFareExact(km, flagFall));
}

/** ค่าอยู่กับที่ คิดนาทีละสามบาท เศษนาทีไม่คิด */
export function waitingCharge(slowSeconds: number): number {
    return Math.floor(Math.max(0, slowSeconds) / 60) * WAITING_BAHT_PER_MINUTE;
}

export function flagFallFor(body: 'sedan' | 'other'): number {
    return body === 'other' ? FLAG_FALL_OTHER : FLAG_FALL_SEDAN;
}

/** ท่าอากาศยานที่คิดค่าคิวเพิ่ม */
export const AIRPORT_NODES = ['suwannaphum', 'donmueang'];
