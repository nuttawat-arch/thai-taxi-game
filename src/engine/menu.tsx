// เมนูรายการแบบเกมร้านกาแฟ หนึ่งบรรทัดต่อหนึ่งรายการ ขึ้นต้นด้วยเลขเสมอ
// โหมด sr ใช้ปุ่มจริงและย้ายโฟกัสจริง โปรแกรมอ่านหน้าจอจึงอ่านเองตามปกติ
// โหมด tts ใช้ข้อความธรรมดา เพราะเกมพูดเองอยู่แล้ว จะได้ไม่พูดซ้ำสองรอบ
import React, { useEffect, useId, useRef } from 'react';
import { announce } from './voice';
import * as audio from './audio';

export type MenuRow = { text: string; detail: string; key?: string };

type Props = {
    title: string;
    rows: MenuRow[];
    sel: number;
    srMode: boolean;
    onSel: (index: number) => void;
    onPick: (index: number) => void;
};

export function Menu({ title, rows, sel, srMode, onSel, onPick }: Props) {
    const titleId = useId();
    const refs = useRef<(HTMLButtonElement | null)[]>([]);
    const moving = useRef(false);

    // เสียงเปิดเมนู ทุกครั้งที่เมนูใหม่ขึ้น
    useEffect(() => {
        try { audio.uiOpen(); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
    }, [title]);

    // จำว่าก่อนเมนูเปิด โฟกัสอยู่ที่ไหน แล้วคืนให้ตอนเมนูปิด
    const boxRef = useRef<HTMLDivElement | null>(null);
    const prevFocus = useRef<HTMLElement | null>(null);
    useEffect(() => {
        prevFocus.current = (typeof document !== 'undefined' ? document.activeElement : null) as HTMLElement | null;
        return () => {
            const prev = prevFocus.current;
            if (prev && typeof document !== 'undefined' && document.body.contains(prev)) {
                try { prev.focus(); return; } catch { /* คืนไม่ได้ก็ไปโฟกัสเกม */ }
            }
            const game = document.querySelector('.taxi-app') as HTMLElement | null;
            try { game?.focus(); } catch { /* ไม่เป็นไร */ }
        };
    }, []);

    useEffect(() => {
        const target = refs.current[sel];
        if (!target) return;
        moving.current = true;
        try {
            target.focus();
        } finally {
            moving.current = false;
        }
        // ถ้าย้ายโฟกัสไม่ได้จริง และอยู่ในโหมดอ่านหน้าจอ ให้ประกาศผ่านช่องเสียงแทน
        if (srMode && document.activeElement !== target) {
            announce(rows[sel]?.text ?? '');
        }
    }, [sel, srMode, rows.length]);

    // Tab ต้องวนอยู่ในเมนูนี้เท่านั้น ไม่หลุดไปปุ่มข้างหลัง
    const trapTab = (e: React.KeyboardEvent) => {
        if (e.key !== 'Tab') return;
        const nodes = refs.current.filter(Boolean) as HTMLButtonElement[];
        if (!nodes.length) return;
        e.preventDefault();
        const here = nodes.indexOf(document.activeElement as HTMLButtonElement);
        const next = e.shiftKey
            ? (here <= 0 ? nodes.length - 1 : here - 1)
            : (here === -1 || here === nodes.length - 1 ? 0 : here + 1);
        try { nodes[next].focus(); } catch { /* ไม่เป็นไร */ }
    };

    return (
        <div className="taxi-menu" role="group" aria-labelledby={titleId} ref={boxRef} onKeyDown={trapTab}>
            <h2 className="taxi-menu-title" id={titleId}>{title}</h2>
            <ul className="taxi-rows">
                {rows.map((row, index) => (
                    <li key={`${index}-${row.text}`}>
                        {/* ทุกโหมดต้องเป็นปุ่มจริง ไม่งั้นบนมือถือแตะไม่ได้ และ TalkBack ก็สั่งงานไม่ได้ */}
                        <button
                            type="button"
                            className="taxi-row"
                            ref={(el) => { refs.current[index] = el; }}
                            tabIndex={index === sel ? 0 : -1}
                            onFocus={() => { if (srMode && !moving.current) { try { audio.uiMove(); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ } onSel(index); } }}
                            onClick={() => onPick(index)}
                        >
                            {row.text}
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    );
}
