// ประกาศจากผู้ดูแลถึงผู้เล่นทุกคน และการตรวจว่าบัญชีนี้เป็นผู้ดูแลหรือไม่
// ฝ่ายเซิร์ฟเวอร์เป็นผู้ตัดสินทั้งหมด ไคลเอนต์ไม่ได้ตัดสินด้วยอีเมล
import { FIREBASE, CloudResult, CloudSession } from './firebase';

const FIRESTORE = `https://firestore.googleapis.com/v1/projects/${FIREBASE.projectId}/databases/(default)/documents`;

/** ช่วงเวลาที่ถามประกาศใหม่ในกรอบไฟล์ที่ใช้ SDK ไม่ได้ หนึ่งนาทีถือว่าเบาและทันพอ */
export const POLL_INTERVAL_MS = 60000;

export type Broadcast = { id: string; text: string; at: string };

/** อ่านเอกสาร admins/{uid} ถ้าอ่านได้แปลว่าบัญชีนี้เป็นผู้ดูแล */
export async function checkAdmin(session: CloudSession): Promise<CloudResult<boolean>> {
    try {
        const res = await fetch(`${FIRESTORE}/admins/${encodeURIComponent(session.uid)}`, {
            headers: { Authorization: `Bearer ${session.idToken}` },
        });
        if (res.ok) return { ok: true, value: true };
        if (res.status === 403 || res.status === 404) return { ok: true, value: false };
        return { ok: false, error: 'unknown' };
    } catch {
        return { ok: false, error: 'network' };
    }
}

function readFields(doc: any): Broadcast {
    const fields = doc && doc.fields ? doc.fields : {};
    const text = fields.text && fields.text.stringValue ? fields.text.stringValue : '';
    const at = fields.createdAt && fields.createdAt.stringValue ? fields.createdAt.stringValue : '';
    const id = doc && doc.name ? String(doc.name).split('/').pop() || '' : '';
    return { id, text, at };
}

/** ดึงประกาศล่าสุด ใช้ได้ทั้งกรอบไฟล์และหน้าเว็บจริง */
export async function listBroadcasts(session: CloudSession, limit = 10): Promise<CloudResult<Broadcast[]>> {
    try {
        const url = `${FIRESTORE}/broadcasts?pageSize=${limit}&orderBy=createdAt%20desc`;
        const res = await fetch(url, { headers: { Authorization: `Bearer ${session.idToken}` } });
        if (res.status === 403 || res.status === 401) return { ok: false, error: 'denied' };
        if (!res.ok) return { ok: false, error: 'unknown' };
        const data = await res.json();
        const docs = Array.isArray(data.documents) ? data.documents : [];
        return { ok: true, value: docs.map(readFields).filter((item) => item.text) };
    } catch {
        return { ok: false, error: 'network' };
    }
}

/** ส่งประกาศใหม่ ผู้ดูแลเท่านั้นที่เขียนได้ เพราะกฎฝั่งเซิร์ฟเวอร์บังคับไว้ */
export async function sendBroadcast(session: CloudSession, text: string): Promise<CloudResult<true>> {
    const clean = String(text || '').trim();
    if (!clean) return { ok: false, error: 'unknown' };
    try {
        const res = await fetch(`${FIRESTORE}/broadcasts`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${session.idToken}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
                fields: {
                    text: { stringValue: clean },
                    createdAt: { stringValue: new Date().toISOString() },
                },
            }),
        });
        if (res.status === 403 || res.status === 401) return { ok: false, error: 'denied' };
        if (!res.ok) return { ok: false, error: 'unknown' };
        return { ok: true, value: true };
    } catch {
        return { ok: false, error: 'network' };
    }
}
