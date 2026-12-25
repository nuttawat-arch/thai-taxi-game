// จีพีเอส อ่านรายการเลี้ยวข้างหน้าจากสถานะของรถ
import { thaiDistance, thaiNumber, thaiSpeed } from './thai';

const WORD: Record<string, string> = { left: 'ซ้าย', right: 'ขวา', straight: 'ตรง', start: 'ตรง' };

export type GpsRow = { text: string; detail: string };

export function gpsRows(drive: any, dest: string): GpsRow[] {
    const rows: GpsRow[] = [];
    if (!drive) {
        return [{ text: 'ยังไม่มีเส้นทาง จีพีเอสว่างอยู่', detail: 'เริ่มงานก่อน แล้วจีพีเอสจะบอกทางเป็นช่วง ๆ' }];
    }
    const legs = drive.legs as any[];
    const leg = Math.min(drive.leg, legs.length - 1);
    const left = Math.max(0, drive.totalLeft);
    rows.push({
        text: `ถึงที่หมายในอีก ${thaiDistance(left)}`,
        detail: `เหลืออีก ${thaiNumber(legs.length - leg)} ช่วงทาง รวม ${thaiDistance(left)} ถึง${dest}`,
    });
    for (let i = leg; i < legs.length; i += 1) {
        const current = legs[i];
        const next = i + 1 < legs.length ? legs[i + 1] : null;
        const meters = i === leg ? Math.max(0, current.meters - drive.along) : current.meters;
        let text: string;
        if (!next) {
            text = `ช่วงสุดท้าย ตรงไป ${thaiDistance(meters)} ถึง${dest}`;
        } else if (next.dir === 'straight') {
            text = `ช่วงที่ ${thaiNumber(i - leg + 1)} ตรงไป ${thaiDistance(meters)} ผ่าน${current.junction}`;
        } else {
            text = `ช่วงที่ ${thaiNumber(i - leg + 1)} ตรงไป ${thaiDistance(meters)} แล้วเลี้ยว${WORD[next.dir]}ที่${current.junction}`;
        }
        rows.push({
            text,
            detail: `ถนน${current.road} ถึง${current.junction} ระยะ ${thaiDistance(meters)}${next ? ` ต่อไปเลี้ยว${WORD[next.dir]}` : ''}`,
        });
    }
    const minutes = Math.max(1, Math.round(left / 1000 / 30 * 60));
    rows.push({
        text: `เวลาถึงโดยประมาณ ${thaiNumber(minutes)} นาที`,
        detail: `คิดที่ความเร็วเฉลี่ย ${thaiSpeed(30)} กิโลเมตรต่อชั่วโมง ถ้ารถติดหรือฝ่าไฟแดงจะช้ากว่านี้`,
    });
    return rows;
}
