// ที่เก็บบัญชีและเซฟแบบในเครื่อง ใช้ชั่วคราวก่อนต่อคลาวด์
// รูปร่างคำสั่งเหมือนคลาวด์ทุกอย่าง สลับไป Firestore แล้วไม่ต้องแก้เกม
import { AccountBackend, AccountRow } from './auth';
import { SaveRecord } from '../engine/storage';

type Doc = {
    version: number;
    accounts: AccountRow[];
    saves: Record<string, SaveRecord>;
};

const EMPTY: Doc = { version: 1, accounts: [], saves: {} };

function parse(text: string | null): Doc {
    if (!text) return { ...EMPTY, accounts: [], saves: {} };
    try {
        const parsed = JSON.parse(text);
        if (parsed && Array.isArray(parsed.accounts) && parsed.saves && typeof parsed.saves === 'object') {
            return { version: parsed.version || 1, accounts: parsed.accounts, saves: parsed.saves };
        }
    } catch {
        // เอกสารเสียก็เริ่มใหม่ แต่ไม่ทำให้เกมพัง
    }
    return { ...EMPTY, accounts: [], saves: {} };
}

/** ที่เก็บแบบในเครื่อง หน่วงการเขียนและเขียนทั้งเอกสารทุกครั้ง */
export function createLocalAccountBackend(
    readText: () => string | null,
    writeText: (text: string) => void,
    debounceMs = 500,
): AccountBackend & { flush(): void } {
    let timer: number | null = null;
    let pendingDoc: Doc | null = null;
    const flushNow = (doc: Doc) => {
        try {
            writeText(JSON.stringify(doc));
        } catch {
            if (typeof document !== 'undefined') document.documentElement.dataset.saveError = 'เขียนบัญชีไม่สำเร็จ';
        }
    };
    const queue = (doc: Doc) => {
        pendingDoc = doc;
        if (timer !== null) window.clearTimeout(timer);
        timer = window.setTimeout(() => {
            timer = null;
            flushNow(doc);
        }, debounceMs);
    };
    return {
        async findAccount(login: string) {
            const doc = parse(readText());
            const found = doc.accounts.find((row) => row.login === login);
            return found || null;
        },
        async createAccount(row: AccountRow) {
            const doc = parse(readText());
            if (doc.accounts.some((item) => item.login === row.login)) throw new Error('login-taken');
            doc.accounts.push(row);
            queue(doc);
        },
        async readSave(accountId: string) {
            const doc = parse(readText());
            return doc.saves[accountId] || null;
        },
        async writeSave(accountId: string, record: SaveRecord) {
            const doc = parse(readText());
            doc.saves[accountId] = record;
            queue(doc);
        },
        flush() {
            if (timer !== null) {
                window.clearTimeout(timer);
                timer = null;
            }
            if (pendingDoc) {
                const doc = pendingDoc;
                pendingDoc = null;
                flushNow(doc);
            }
        },
    };
}
