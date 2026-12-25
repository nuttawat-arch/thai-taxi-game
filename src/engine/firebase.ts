// ที่เก็บเซฟบนคลาวด์ ใช้ Firebase ผ่าน REST ตรง ๆ ไม่ต้องโหลด SDK
// ทุกคำสั่งทำงานในกรอบของหน้าเว็บได้ เพราะยิง fetch ธรรมดา
import { SaveRecord } from './storage';

export const FIREBASE = {
    apiKey: 'AIzaSyByLRZDpM77KVnNTI7Ziyxu73OOV9g0cWg',
    authDomain: 'taxi-game-save.firebaseapp.com',
    projectId: 'taxi-game-save',
    storageBucket: 'taxi-game-save.firebasestorage.app',
    messagingSenderId: '1087786095658',
    appId: '1:1087786095658:web:a8acf954e17ed432305f53',
};

const IDENTITY = 'https://identitytoolkit.googleapis.com/v1/accounts';
const TOKEN = 'https://securetoken.googleapis.com/v1/token';
const FIRESTORE = `https://firestore.googleapis.com/v1/projects/${FIREBASE.projectId}/databases/(default)/documents`;

/** เอกสารเซฟหนึ่งใบต่อหนึ่งบัญชี ใหญ่ได้ไม่เกิน 1 MiB */
export const MAX_SAVE_BYTES = 1024 * 1024;

export type CloudSession = {
    uid: string;
    email: string;
    idToken: string;
    refreshToken: string;
    /** เวลาหมดอายุของ idToken เป็นวินาที Unix */
    expiresAt: number;
};

export type CloudError = 'email-exists' | 'wrong-password' | 'no-account' | 'weak-password' | 'invalid-email' | 'network' | 'too-large' | 'denied' | 'unknown';

export type CloudResult<T> = { ok: true; value: T } | { ok: false; error: CloudError; detail?: string };

function mapError(code: string): CloudError {
    if (code === 'EMAIL_EXISTS') return 'email-exists';
    if (code === 'INVALID_PASSWORD' || code === 'INVALID_LOGIN_CREDENTIALS') return 'wrong-password';
    if (code === 'EMAIL_NOT_FOUND') return 'no-account';
    if (code === 'WEAK_PASSWORD') return 'weak-password';
    if (code === 'INVALID_EMAIL') return 'invalid-email';
    return 'unknown';
}

async function postJson(url: string, body: any): Promise<{ ok: boolean; status: number; data: any }> {
    const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    let data: any = null;
    try {
        data = await res.json();
    } catch {
        data = null;
    }
    return { ok: res.ok, status: res.status, data };
}

function sessionFrom(data: any): CloudSession {
    const expiresIn = Number(data && data.expiresIn ? data.expiresIn : 3600);
    return {
        uid: data.localId,
        email: data.email,
        idToken: data.idToken,
        refreshToken: data.refreshToken,
        expiresAt: Math.floor(Date.now() / 1000) + Math.max(60, expiresIn - 60),
    };
}

/** สมัครบัญชีใหม่ด้วยอีเมลและรหัสผ่าน */
export async function cloudSignUp(email: string, password: string): Promise<CloudResult<CloudSession>> {
    try {
        const res = await postJson(`${IDENTITY}:signUp?key=${FIREBASE.apiKey}`, { email, password, returnSecureToken: true });
        if (!res.ok) {
            const code = res.data && res.data.error && res.data.error.message ? String(res.data.error.message).split(' ')[0] : '';
            return { ok: false, error: mapError(code), detail: code };
        }
        return { ok: true, value: sessionFrom(res.data) };
    } catch {
        return { ok: false, error: 'network' };
    }
}

/** เข้าสู่ระบบด้วยอีเมลและรหัสผ่าน */
export async function cloudSignIn(email: string, password: string): Promise<CloudResult<CloudSession>> {
    try {
        const res = await postJson(`${IDENTITY}:signInWithPassword?key=${FIREBASE.apiKey}`, { email, password, returnSecureToken: true });
        if (!res.ok) {
            const code = res.data && res.data.error && res.data.error.message ? String(res.data.error.message).split(' ')[0] : '';
            return { ok: false, error: mapError(code), detail: code };
        }
        return { ok: true, value: sessionFrom(res.data) };
    } catch {
        return { ok: false, error: 'network' };
    }
}

/** ต่ออายุ token จาก refresh token ที่เก็บไว้ */
export async function cloudRefresh(refreshToken: string): Promise<CloudResult<CloudSession>> {
    try {
        const res = await postJson(`${TOKEN}?key=${FIREBASE.apiKey}`, { grant_type: 'refresh_token', refresh_token: refreshToken });
        if (!res.ok || !res.data) return { ok: false, error: 'network' };
        return {
            ok: true,
            value: {
                uid: res.data.user_id,
                email: '',
                idToken: res.data.id_token,
                refreshToken: res.data.refresh_token || refreshToken,
                expiresAt: Math.floor(Date.now() / 1000) + Math.max(60, Number(res.data.expires_in || 3600) - 60),
            },
        };
    } catch {
        return { ok: false, error: 'network' };
    }
}

function docUrl(uid: string): string {
    return `${FIRESTORE}/saves/${encodeURIComponent(uid)}`;
}

/** อ่านเซฟของบัญชีนี้ คืน null เมื่อยังไม่เคยมีเซฟ */
export async function cloudReadSave(session: CloudSession): Promise<CloudResult<SaveRecord | null>> {
    try {
        const res = await fetch(docUrl(session.uid), {
            method: 'GET',
            cache: 'no-store',
            headers: { Authorization: `Bearer ${session.idToken}` },
        });
        if (res.status === 404) return { ok: true, value: null };
        if (res.status === 403 || res.status === 401) return { ok: false, error: 'denied' };
        if (!res.ok) return { ok: false, error: 'unknown' };
        const data = await res.json();
        const fields = data && data.fields ? data.fields : {};
        const json = fields.json && fields.json.stringValue ? fields.json.stringValue : '';
        if (!json) return { ok: true, value: null };
        const parsed = JSON.parse(json);
        return { ok: true, value: parsed as SaveRecord };
    } catch {
        return { ok: false, error: 'network' };
    }
}

/** เขียนเซฟทับเอกสารเดิมของบัญชีนี้ */
export async function cloudWriteSave(session: CloudSession, record: SaveRecord): Promise<CloudResult<true>> {
    const json = JSON.stringify(record);
    const bytes = new TextEncoder().encode(json).length;
    if (bytes > MAX_SAVE_BYTES) return { ok: false, error: 'too-large', detail: `${bytes} bytes` };
    try {
        const res = await fetch(`${docUrl(session.uid)}?updateMask.fieldPaths=json&updateMask.fieldPaths=schema&updateMask.fieldPaths=savedAt`, {
            method: 'PATCH',
            headers: { Authorization: `Bearer ${session.idToken}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
                fields: {
                    json: { stringValue: json },
                    schema: { integerValue: String(record.schema) },
                    savedAt: { stringValue: record.savedAt },
                },
            }),
        });
        if (res.status === 403 || res.status === 401) return { ok: false, error: 'denied' };
        if (!res.ok) return { ok: false, error: 'unknown', detail: String(res.status) };
        return { ok: true, value: true };
    } catch {
        return { ok: false, error: 'network' };
    }
}

/** ข้อความไทยของข้อผิดพลาดคลาวด์ ใช้พูดให้ผู้เล่นฟัง */
export function cloudErrorLine(error: CloudError): string {
    if (error === 'email-exists') return 'อีเมลนี้มีบัญชีอยู่แล้ว ลองเข้าสู่ระบบแทน';
    if (error === 'wrong-password') return 'รหัสผ่านไม่ถูกต้อง ลองพิมพ์ใหม่';
    if (error === 'no-account') return 'ยังไม่มีบัญชีอีเมลนี้ สมัครใหม่ได้ด้วยปุ่มสร้างบัญชี';
    if (error === 'weak-password') return 'รหัสผ่านสั้นเกินไป ต้องยาวอย่างน้อยหกตัวอักษร';
    if (error === 'invalid-email') return 'อีเมลยังไม่ถูกต้อง ต้องมีเครื่องหมายแอดและจุด';
    if (error === 'too-large') return 'เซฟใหญ่เกินหนึ่งเมกะไบต์ บันทึกขึ้นคลาวด์ไม่ได้';
    if (error === 'denied') return 'คลาวด์ไม่อนุญาตให้เข้าถึงเซฟนี้';
    if (error === 'network') return 'ต่อคลาวด์ไม่ได้ ตรวจสัญญาณแล้วลองอีกครั้ง';
    return 'คลาวด์ตอบกลับผิดปกติ ลองอีกครั้ง';
}
