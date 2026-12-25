// บัญชีผู้เล่น: ชื่อเล่นกับรหัสผ่าน ใช้แทนการพิมพ์ชื่อคนขับทุกครั้ง
// ตัวบัญชีกับชื่อที่เกมเรียกเขาต้องแยกกัน เลขบัญชีไม่ผูกกับชื่อเล่น เผื่อเขาเปลี่ยนชื่อภายหลัง
import { SaveRecord } from '../engine/storage';

export type AccountRow = {
    /** เลขบัญชีถาวร สร้างครั้งเดียวตอนสมัคร ไม่เปลี่ยนแม้เขาเปลี่ยนชื่อเล่น */
    id: string;
    /** ชื่อที่ใช้เข้าสู่ระบบ ใช้ค้นหาบัญชี */
    login: string;
    /** ชื่อที่เกมเรียกเขา เปลี่ยนได้โดยไม่กระทบบัญชี */
    displayName: string;
    salt: string;
    hash: string;
    createdAt: string;
};

export type AccountRef = { id: string; login: string; displayName: string };

export type AuthError = 'no-account' | 'wrong-password' | 'login-taken' | 'empty-login' | 'empty-password' | 'short-password' | 'backend';

export type AuthResult = { ok: true; account: AccountRef } | { ok: false; error: AuthError };

/** ที่เก็บบัญชีและเซฟของแต่ละบัญชี สลับไปคลาวด์ได้โดยไม่ต้องแก้เกม */
export type AccountBackend = {
    findAccount(login: string): Promise<AccountRow | null>;
    createAccount(row: AccountRow): Promise<void>;
    readSave(accountId: string): Promise<SaveRecord | null>;
    writeSave(accountId: string, record: SaveRecord): Promise<void>;
};

export const MIN_PASSWORD = 4;

function bytesToHex(buffer: ArrayBuffer): string {
    const view = new Uint8Array(buffer);
    let out = '';
    for (let i = 0; i < view.length; i += 1) out += view[i].toString(16).padStart(2, '0');
    return out;
}

function randomId(): string {
    const bytes = new Uint8Array(12);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(bytes);
    else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    return 'acc-' + bytesToHex(bytes.buffer);
}

async function hashPassword(password: string, salt: string): Promise<string> {
    const text = `${salt}:${password}`;
    if (typeof crypto !== 'undefined' && crypto.subtle && crypto.subtle.digest) {
        const data = new TextEncoder().encode(text);
        const digest = await crypto.subtle.digest('SHA-256', data);
        return bytesToHex(digest);
    }
    // ถ้าเครื่องไม่มี crypto.subtle ก็ยังเข้าสู่ระบบได้ แต่การเก็บรหัสจะอ่อนลง
    let h = 0;
    for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) | 0;
    return `weak-${(h >>> 0).toString(16)}`;
}

function cleanLogin(login: string): string {
    return String(login || '').trim().toLowerCase();
}

/** สมัครบัญชีใหม่ เลขบัญชีสร้างแยกจากชื่อเล่นเสมอ */
export async function createAccount(backend: AccountBackend, login: string, password: string, displayName?: string): Promise<AuthResult> {
    const name = cleanLogin(login);
    if (!name) return { ok: false, error: 'empty-login' };
    if (!password) return { ok: false, error: 'empty-password' };
    if (password.length < MIN_PASSWORD) return { ok: false, error: 'short-password' };
    try {
        const taken = await backend.findAccount(name);
        if (taken) return { ok: false, error: 'login-taken' };
        const salt = randomId().slice(4);
        const hash = await hashPassword(password, salt);
        const row: AccountRow = {
            id: randomId(),
            login: name,
            displayName: String(displayName || login).trim() || login,
            salt,
            hash,
            createdAt: new Date().toISOString(),
        };
        await backend.createAccount(row);
        return { ok: true, account: { id: row.id, login: row.login, displayName: row.displayName } };
    } catch {
        return { ok: false, error: 'backend' };
    }
}

/** เข้าสู่ระบบด้วยชื่อเล่นกับรหัสผ่าน */
export async function signIn(backend: AccountBackend, login: string, password: string): Promise<AuthResult> {
    const name = cleanLogin(login);
    if (!name) return { ok: false, error: 'empty-login' };
    if (!password) return { ok: false, error: 'empty-password' };
    try {
        const row = await backend.findAccount(name);
        if (!row) return { ok: false, error: 'no-account' };
        const hash = await hashPassword(password, row.salt);
        if (hash !== row.hash) return { ok: false, error: 'wrong-password' };
        return { ok: true, account: { id: row.id, login: row.login, displayName: row.displayName } };
    } catch {
        return { ok: false, error: 'backend' };
    }
}

/** ข้อความบอกข้อผิดพลาดแบบพูดได้ ใช้ทั้งหน้าเข้าสู่ระบบและเสียงประกาศ */
export function authErrorLine(error: AuthError): string {
    if (error === 'no-account') return 'ยังไม่มีบัญชีชื่อนี้ สมัครใหม่ได้ด้วยปุ่มสร้างบัญชี';
    if (error === 'wrong-password') return 'รหัสผ่านไม่ถูกต้อง ลองพิมพ์ใหม่';
    if (error === 'login-taken') return 'ชื่อเล่นนี้มีคนใช้แล้ว เลือกชื่ออื่น';
    if (error === 'empty-login') return 'ยังไม่ได้พิมพ์ชื่อเล่น';
    if (error === 'empty-password') return 'ยังไม่ได้พิมพ์รหัสผ่าน';
    if (error === 'short-password') return `รหัสผ่านต้องยาวอย่างน้อย ${MIN_PASSWORD} ตัวอักษร`;
    return 'ต่อที่เก็บบัญชีไม่ได้ ลองอีกครั้ง';
}
