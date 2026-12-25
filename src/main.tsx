import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { installErrorReporting, reportReactError } from './engine/errors';
import './style.css';

const SAVE_KEY = 'taxi-m0.v1';

// ติดตั้งตัวจับข้อผิดพลาดก่อนโค้ดเกมทั้งหมด
installErrorReporting();

/** กันเกมพังทั้งหน้า ถ้าเกิดข้อผิดพลาด ให้พูดเป็นภาษาไทยและเริ่มใหม่ได้ */
class Boundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    componentDidCatch(error: any, info: any) {
        try { reportReactError(error, info); } catch { /* ไม่เป็นไร */ }
        try {
            const line = 'เกมมีข้อผิดพลาด ต้องเริ่มใหม่';
            const node = document.createElement('div');
            node.setAttribute('aria-live', 'assertive');
            node.textContent = line;
            node.style.position = 'absolute';
            node.style.left = '-9999px';
            document.body.appendChild(node);
            const speech = window.speechSynthesis;
            if (speech) {
                const utter = new SpeechSynthesisUtterance('เกมมีข้อผิดพลาด กดปุ่มเริ่มใหม่เพื่อล้างข้อมูลที่บันทึกไว้แล้วเริ่มอีกครั้ง');
                utter.lang = 'th-TH';
                speech.speak(utter);
            }
        } catch {
            /* ถ้าพูดไม่ได้ก็ยังมีข้อความบนจอ */
        }
    }

    reset = () => {
        try {
            window.localStorage.removeItem(SAVE_KEY);
        } catch {
            /* ล้างไม่ได้ก็ข้ามไป */
        }
        window.location.reload();
    };

    render() {
        if (!this.state.failed) return this.props.children;
        return (
            <div className="taxi-app" role="application" aria-label="เกมมีข้อผิดพลาด">
                <h1>เกมมีข้อผิดพลาด</h1>
                <p>เกิดข้อผิดพลาดระหว่างเล่น ข้อมูลที่บันทึกไว้อาจทำให้เกมเปิดไม่ขึ้น กดปุ่มด้านล่างเพื่อล้างข้อมูลที่บันทึกไว้แล้วเริ่มใหม่ เงินและสถิติจะกลับไปเริ่มต้น</p>
                <button type="button" className="taxi-button" aria-label="ล้างข้อมูลที่บันทึกไว้แล้วเริ่มใหม่" onClick={this.reset}>
                    ล้างข้อมูลแล้วเริ่มใหม่
                </button>
            </div>
        );
    }
}

// เก็บข้อผิดพลาดที่หลุดมาจากเหตุการณ์ของผู้ใช้ (เช่น กดปุ่มเริ่ม) ไว้ให้ตรวจย้อนหลังได้
// และกันไม่ให้หน้าเกมพังทั้งหน้าเมื่อเกิดข้อผิดพลาดนอก React
try {
    window.addEventListener('error', (event) => {
        const message = String((event as any)?.message || (event as any)?.error || 'unknown');
        document.documentElement.dataset.lastError = message.slice(0, 300);
    });
    window.addEventListener('unhandledrejection', (event) => {
        const reason = (event as any)?.reason;
        const message = String((reason && reason.message) || reason || 'unknown');
        document.documentElement.dataset.lastError = ('promise: ' + message).slice(0, 300);
    });
} catch {
    /* ถ้าผูกไม่ได้ก็เล่นต่อ */
}

createRoot(document.getElementById('root')!).render(
    <Boundary>
    <><App /></>
    </Boundary>,
);
