import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// ตั้ง base เป็น './' เพื่อให้ทุกพาธเป็นแบบสัมพันธ์ ใช้ได้ใต้ /thai-taxi-game/
export default defineConfig({
    base: './',
    plugins: [react()],
    build: {
        outDir: 'dist',
        assetsDir: 'bundles',
    },
});
