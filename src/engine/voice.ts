// ชั้นเสียงพูดของเกม ทุกประโยคที่เกมพูดต้องผ่านที่นี่ที่เดียว
// สองโหมด โหมด tts ใช้เสียงพูดไทยของเบราว์เซอร์ โหมด sr ปล่อยให้โปรแกรมอ่านหน้าจออ่านผ่านช่องประกาศ
import * as audio from './audio';

export type VoiceMode = 'tts' | 'sr';

type Sinks = {
    /** เขียนข้อความลงช่องประกาศของโปรแกรมอ่านหน้าจอ */
    live: (text: string, urgent: boolean) => void;
    /** เก็บข้อความไว้ให้หน้าจอแสดงเป็นบันทึกเสียงพูด */
    log: (text: string) => void;
};

let mode: VoiceMode = 'sr';
let sinks: Sinks = { live: () => {}, log: () => {} };
let thaiVoice: SpeechSynthesisVoice | null = null;
let synthOk = false;
let logLines: { text: string; at: number }[] = [];
let pending = 0;
let duckTimer = 0;

function supported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

function pickVoice(): void {
    if (!supported()) {
        synthOk = false;
        return;
    }
    const list = window.speechSynthesis.getVoices();
    if (!list.length) return;
    const exact = list.find((v) => /^th[-_]TH/i.test(v.lang));
    const loose = list.find((v) => /^th/i.test(v.lang));
    thaiVoice = exact || loose || null;
    synthOk = thaiVoice !== null;
}

export function initVoice(): void {
    if (!supported()) {
        synthOk = false;
        return;
    }
    pickVoice();
    window.speechSynthesis.addEventListener('voiceschanged', pickVoice);
    window.setTimeout(pickVoice, 600);
    window.setTimeout(pickVoice, 1800);
}

export function voiceReady(): boolean {
    return synthOk;
}

export function setMode(next: VoiceMode): void {
    mode = next;
    if (mode !== 'tts') {
        stopSpeaking();
    }
}

export function getMode(): VoiceMode {
    return mode;
}

export function configure(next: Sinks): void {
    sinks = next;
}

function duck(on: boolean): void {
    try {
        audio.duck(on);
    } catch {
        // ไม่มีเสียงเอฟเฟกต์ก็ไม่เป็นไร
    }
    if (typeof window === 'undefined') return;
    window.clearTimeout(duckTimer);
    if (on) duckTimer = window.setTimeout(() => duck(false), 7000);
}

function important(line: string, urgent: boolean): boolean {
    if (urgent) return true;
    return ['เลี้ยว', 'ไฟแดง', 'ไฟเขียว', 'ระวัง', 'ชะลอ', 'กลับรถ'].some((word) => line.indexOf(word) >= 0);
}

function pushLog(line: string): void {
    logLines.push({ text: line, at: Date.now() });
    if (logLines.length > 60) logLines.shift();
    if (typeof window !== 'undefined') {
        (window as any).__taxiVoiceLog = logLines;
    }
    if (typeof document !== 'undefined') {
        const root = document.documentElement;
        const count = Number(root.dataset.voiceCount || '0') + 1;
        root.dataset.voiceCount = String(count);
        root.dataset.voiceLast = line.slice(0, 60);
    }
    try {
        sinks.log(line);
    } catch {
        // หน้าจอบันทึกเสียงพูดพังก็ไม่เป็นไร
    }
}

/** พูดประโยคหนึ่ง ประโยคสำคัญตัดคำพูดเดิมทิ้งก่อน */
export function say(text: string, urgent = false): void {
    const line = String(text || '').trim();
    if (!line) return;
    pushLog(line);
    if (mode !== 'tts') {
        try {
            sinks.live(line, urgent);
        } catch {
            // ช่องประกาศพังก็ไม่ทำให้เกมหยุด
        }
        return;
    }
    if (!supported()) {
        try {
            sinks.live(line, urgent);
        } catch {
            // ช่องประกาศพังก็ไม่ทำให้เกมหยุด
        }
        return;
    }
    if (duckTimer) {
        window.clearTimeout(duckTimer);
        duckTimer = 0;
    }
    if (important(line, urgent)) duck(true);
    const synth = window.speechSynthesis;
    if (pending) {
        window.clearTimeout(pending);
        pending = 0;
    }
    const speakNow = () => {
        pending = 0;
        const utter = new SpeechSynthesisUtterance(line);
        utter.lang = 'th-TH';
        if (thaiVoice) utter.voice = thaiVoice;
        utter.rate = 1.15;
        utter.pitch = 1;
        utter.volume = 1;
        utter.onend = () => duck(false);
        utter.onerror = () => duck(false);
        try {
            synth.speak(utter);
        } catch {
            duck(false);
        }
    };
    if (urgent) {
        try {
            synth.cancel();
        } catch {
            // ไม่มีอะไรให้ยกเลิก
        }
        pending = window.setTimeout(speakNow, 90);
    } else {
        speakNow();
    }
}

/** บอกข้อความของรายการเมนู เก็บลงบันทึกเสมอ แต่พูดเองเฉพาะโหมด tts เพราะโหมด sr ให้โฟกัสเป็นตัวอ่าน */
export function sayRow(text: string): void {
    const line = String(text || '').trim();
    if (!line) return;
    if (mode === 'tts') {
        say(line, false);
        return;
    }
    pushLog(line);
}

/** บอกข้อความผ่านช่องประกาศตรง ๆ ใช้เมื่อย้ายโฟกัสไม่ได้จริง */
export function announce(text: string): void {
    const line = String(text || '').trim();
    if (!line) return;
    try {
        sinks.live(line, true);
    } catch {
        // ช่องประกาศพังก็ไม่ทำให้เกมหยุด
    }
}

export function stopSpeaking(): void {
    if (pending) {
        window.clearTimeout(pending);
        pending = 0;
    }
    if (!supported()) return;
    try {
        window.speechSynthesis.cancel();
    } catch {
        // ไม่มีอะไรให้ยกเลิก
    }
    duck(false);
}

export function voiceLog(): { text: string; at: number }[] {
    return logLines.slice();
}
