// แทนที่ของเดิมจาก @instinct/files ด้วยของในโปรเจกต์เอง เพื่อให้รันบนเว็บธรรมดาได้
import React, { useCallback, useEffect, useRef, useState } from 'react';

export function FileCard({ children }: { children: React.ReactNode }) {
    return <div className="host-card">{children}</div>;
}

export function Header({ title, fact, intro }: { title: string; fact?: string; intro?: string }) {
    return (
        <header className="host-header">
            <h1>{title}</h1>
            {fact ? <p className="host-fact">{fact}</p> : null}
            {intro ? <p className="host-intro">{intro}</p> : null}
        </header>
    );
}

export function Group({ label, heading, children }: { label: string; heading?: boolean; children: React.ReactNode }) {
    return (
        <section className="host-group" aria-label={label}>
            {heading ? <h2>{label}</h2> : null}
            {children}
        </section>
    );
}

export function Closing({ children }: { children: React.ReactNode }) {
    return <footer className="host-closing">{children}</footer>;
}

type SavedState = { ready: boolean; error?: string };

/** ที่เก็บค่าแบบง่าย: ใช้ localStorage ถ้าใช้ได้ ถ้าไม่ได้ก็เก็บในหน่วยความจำ */
export function useLocalState(key: string, initial: string): [string, (next: string) => void, SavedState] {
    const [value, setValue] = useState(initial);
    const [ready, setReady] = useState(false);
    const memory = useRef<string>(initial);
    const storageOk = useRef(true);

    useEffect(() => {
        try {
            const stored = window.localStorage.getItem(key);
            if (stored !== null) {
                memory.current = stored;
                setValue(stored);
            }
        } catch {
            storageOk.current = false;
        }
        setReady(true);
    }, [key]);

    const set = useCallback((next: string) => {
        memory.current = next;
        setValue(next);
        if (!storageOk.current) return;
        try {
            window.localStorage.setItem(key, next);
        } catch {
            storageOk.current = false;
        }
    }, [key]);

    return [value, set, { ready }];
}
