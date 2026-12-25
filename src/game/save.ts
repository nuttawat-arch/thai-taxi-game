// การแปลงเซฟเก่าให้เป็นรุ่นปัจจุบัน รวมถึงการอ่านและห่อเซฟ
// ส่วนนี้เป็นของเกม ไม่ใช่ของแกนกลาง จึงอยู่ใน game/
import { Profile, newProfile } from './profile';
import { SAVE_SCHEMA, SaveRecord, ReadResult } from '../engine/storage';

export { SAVE_SCHEMA } from '../engine/storage';
export type { SaveRecord, ReadResult } from '../engine/storage';

/** เซฟรุ่นแรกสุดคือตัว Profile เปล่า ๆ ที่ไม่มีเลขรุ่น */
function schemaOf(raw: any): number {
    if (!raw || typeof raw !== 'object') return 0;
    if (typeof raw.schema === 'number') return raw.schema;
    return 1;
}

/** อัปเกรดเซฟรุ่นเก่าให้เป็นรุ่นปัจจุบัน ทีละขั้น เพื่อให้เซฟเก่ายังเล่นได้ */
export function migrate(raw: any): { profile: Profile; fromSchema: number; migrated: boolean } {
    const fromSchema = schemaOf(raw);
    let body: any = raw && raw.profile ? raw.profile : raw;
    if (!body || typeof body !== 'object') {
        return { profile: newProfile(''), fromSchema, migrated: false };
    }
    body = { ...body };
    // รุ่น 1 ไม่มีรายการรถที่ถืออยู่ และไม่มีจำนวนที่นั่ง ต้องเติมให้ครบ
    if (fromSchema < 2) {
        const owned: string[] = Array.isArray(body.owned) ? body.owned.slice() : [];
        const base = typeof body.carId === 'string' ? body.carId : 'wave';
        if (owned.indexOf(base) < 0) owned.push(base);
        // เติมเวฟฟรีให้เซฟรุ่นเก่าโดยไม่ลบรถที่ผู้เล่นมีอยู่
        if (owned.indexOf('wave') < 0) owned.push('wave');
        body.owned = owned;
    }
    const atNode = typeof body.atNode === 'string' ? body.atNode : '';
    const profile: Profile = { ...newProfile(atNode), ...body };
    return { profile, fromSchema, migrated: fromSchema !== SAVE_SCHEMA };
}

/** อ่านข้อความเซฟแล้วแปลงเป็น Profile พร้อมใช้ */
export function applySave(text: string | null): ReadResult {
    if (!text) return { record: null, fromSchema: 0, migrated: false };
    try {
        const parsed = JSON.parse(text);
        const raw = parsed && parsed.profile ? parsed.profile : parsed;
        if (!raw || typeof raw.money !== 'number' || typeof raw.atNode !== 'string' || !Array.isArray(raw.bag)) {
            return { record: null, fromSchema: schemaOf(parsed), migrated: false, error: 'ไฟล์เซฟไม่ครบถ้วน' };
        }
        const { profile, fromSchema, migrated } = migrate(parsed);
        const savedAt = parsed && typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString();
        return { record: { schema: SAVE_SCHEMA, savedAt, profile }, fromSchema, migrated };
    } catch {
        return { record: null, fromSchema: 0, migrated: false, error: 'อ่านเซฟไม่สำเร็จ' };
    }
}

/** ห่อ Profile ให้เป็นเซฟรุ่นปัจจุบัน */
export function toRecord(profile: Profile): SaveRecord {
    return { schema: SAVE_SCHEMA, savedAt: new Date().toISOString(), profile };
}

