// ที่เก็บเซฟของเกม: ตอนนี้เก็บในเบราว์เซอร์ อีกวันหนึ่งสลับไปเก็บบนคลาวด์ได้โดยไม่ต้องรื้อเกม
// ทุกอย่างคุยผ่านสามคำสั่งเท่านั้น: read / write / apply

/** เลขรุ่นของรูปแบบเซฟ ต้องบวกหนึ่งทุกครั้งที่รูปทรงของเซฟเปลี่ยน */
export const SAVE_SCHEMA = 2;

export type SaveRecord = {
    schema: number;
    savedAt: string;
    /** รูปทรงของข้อมูลเกม เก็บแบบกว้าง ๆ เพื่อให้แกนกลางไม่ต้องรู้จักเกม */
    profile: any;
};

export type ReadResult = {
    record: SaveRecord | null;
    /** รุ่นของเซฟที่อ่านมา ก่อนอัปเกรด */
    fromSchema: number;
    /** true เมื่อเซฟเก่าถูกอัปเกรดขึ้นมารุ่นปัจจุบัน */
    migrated: boolean;
    error?: string;
};

export type SaveStorage = {
    /** อ่านเซฟดิบ ไม่แปลงรูปทรง */
    read(): Promise<{ text: string | null; error?: string }>;
    /** เขียนเซฟทั้งก้อนทับของเดิม */
    write(record: SaveRecord): Promise<{ ok: boolean; error?: string }>;
};

/** ที่เก็บเซฟแบบใดก็ได้ที่รับข้อความเข้าออก ใช้กับที่เก็บของหน้าเว็บหรือคลาวด์ */
export type SaveBackend = {
    readText(): string | null;
    writeText(text: string): void;
};

/** ห่อที่เก็บข้อความให้เป็นที่เก็บเซฟ พร้อมหน่วงการเขียนและไม่กลืนข้อผิดพลาด */
export function createSaveStorage(backend: SaveBackend, debounceMs = 600): SaveStorage & { flush(): void } {
    let timer: number | null = null;
    let pending: SaveRecord | null = null;
    const flushNow = (): { ok: boolean; error?: string } => {
        if (!pending) return { ok: true };
        const record = pending;
        pending = null;
        try {
            backend.writeText(JSON.stringify(record));
            return { ok: true };
        } catch (error: any) {
            // เขียนไม่สำเร็จต้องไม่ทำให้เซฟในหน่วยความจำหายไป
            if (typeof document !== 'undefined') {
                document.documentElement.dataset.saveError = String(error && error.message ? error.message : error);
            }
            return { ok: false, error: 'เขียนเซฟไม่สำเร็จ' };
        }
    };
    return {
        async read() {
            try {
                return { text: backend.readText() };
            } catch (error: any) {
                return { text: null, error: 'อ่านเซฟไม่สำเร็จ' };
            }
        },
        async write(record: SaveRecord) {
            pending = record;
            if (timer !== null) window.clearTimeout(timer);
            timer = window.setTimeout(() => {
                timer = null;
                flushNow();
            }, debounceMs);
            return { ok: true };
        },
        flush() {
            if (timer !== null) {
                window.clearTimeout(timer);
                timer = null;
            }
            flushNow();
        },
    };
}
