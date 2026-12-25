// รวมข้อผิดพลาดทั้งหมดไว้ที่เดียว: เก็บรายละเอียดไว้บนหน้าเว็บและพูดสั้น ๆ ให้ผู้เล่นรู้
// ต้องติดตั้งก่อนโค้ดเกมทำงาน เพื่อจับข้อผิดพลาดตั้งแต่จังหวะแรก

type Action = { at: string; text: string };

const actions: Action[] = [];
let speakLine: ((text: string) => void) | null = null;
let installed = false;
let reported = 0;

/** บอกระบบว่าฟังก์ชันพูดอยู่ที่ไหน ใช้พูดบรรทัดสั้นเมื่อเกิดข้อผิดพลาด */
export function setErrorSpeaker(fn: (text: string) => void): void {
    speakLine = fn;
}

/** จำการกระทำล่าสุดไว้ ไม่เกินสิบรายการ ใช้ประกอบรายงาน */
export function noteAction(text: string): void {
    try {
        actions.push({ at: new Date().toISOString(), text: String(text).slice(0, 120) });
        if (actions.length > 10) actions.shift();
    } catch { /* จำไม่ได้ก็ไม่เป็นไร */ }
}

function publish(kind: string, detail: string): void {
    if (typeof document === 'undefined') return;
    reported += 1;
    const payload = {
        kind,
        detail,
        at: new Date().toISOString(),
        count: reported,
        href: typeof location !== 'undefined' ? location.href : '',
        ua: typeof navigator !== 'undefined' ? navigator.userAgent : '',
        actions: actions.slice(),
    };
    const text = JSON.stringify(payload, null, 2);
    const root = document.documentElement;
    root.dataset.errorReport = text.slice(0, 4000);
    root.dataset.errorCount = String(reported);
    try {
        let box = document.getElementById('taxi-error-report');
        if (!box) {
            box = document.createElement('pre');
            box.id = 'taxi-error-report';
            box.setAttribute('aria-label', 'รายละเอียดข้อผิดพลาดล่าสุด');
            box.style.cssText = 'white-space:pre-wrap;font-size:12px;opacity:0.85;padding:8px;border:1px solid #888;margin:8px 0';
            document.body.appendChild(box);
        }
        box.textContent = text;
    } catch { /* ใส่ไม่ได้ก็ยังมี dataset */ }
    try {
        if (speakLine) speakLine('เกิดข้อผิดพลาดในเกม รายละเอียดอยู่บนหน้าเว็บแล้ว');
    } catch { /* พูดไม่ได้ก็ไม่เป็นไร */ }
}

/** ติดตั้งตัวจับข้อผิดพลาดทั้งหมด เรียกครั้งเดียวตอนเริ่มโปรแกรม */
export function installErrorReporting(): void {
    if (installed || typeof window === 'undefined') return;
    installed = true;
    window.addEventListener('error', (event) => {
        const error: any = (event as any).error;
        const where = `${event.filename || 'ไม่ทราบไฟล์'}:${event.lineno || 0}:${event.colno || 0}`;
        const detail = error && error.stack ? String(error.stack) : `${event.message || 'ข้อผิดพลาดไม่ทราบสาเหตุ'} ที่ ${where}`;
        publish('window.error', detail);
    });
    window.addEventListener('unhandledrejection', (event) => {
        const reason: any = (event as any).reason;
        const detail = reason && reason.stack ? String(reason.stack) : String(reason);
        publish('unhandledrejection', detail);
    });
    // ข้อผิดพลาดที่หลุดมาจาก React boundary
    window.addEventListener('taxi-react-error', (event: any) => {
        const detail = event && event.detail ? String(event.detail) : 'ข้อผิดพลาดในองค์ประกอบ';
        publish('react.boundary', detail);
    });
}

/** เรียกจาก error boundary ของ React */
export function reportReactError(error: any, info?: any): void {
    const stack = error && error.stack ? String(error.stack) : String(error);
    const extra = info && info.componentStack ? `\ncomponentStack:${info.componentStack}` : '';
    publish('react.boundary', stack + extra);
}
