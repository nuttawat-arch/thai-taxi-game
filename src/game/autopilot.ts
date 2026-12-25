// ขับอัตโนมัติ ใช้ได้กับงานรับส่งธรรมดาเท่านั้น
// มันใช้คำสั่งเดียวกับที่ผู้เล่นใช้ คือคันเร่ง เบรก ไฟเลี้ยว และการเลี้ยว
// เสียงเรียกชื่อทางจึงยังดังเหมือนตอนขับเอง ผู้เล่นฟังรู้เรื่องทุกจังหวะ

export function autopilotStep(drive: any): void {
    if (!drive || drive.isArrived) return;
    // มีรถตัดหน้า เบรกก่อนเลย
    if (drive.incident) {
        drive.brake();
        return;
    }
    const next = drive.next;
    const gap = drive.toTurn;
    // ไฟแดงข้างหน้า หยุดรอ
    if (drive.light === 'red' && gap < 240) {
        drive.setBrake(1);
        return;
    }
    if (!next || next.dir === 'straight') {
        drive.setBrake(0);
        drive.setThrottle(1);
        return;
    }
    if (gap > 260) {
        drive.setBrake(0);
        drive.setThrottle(1);
        return;
    }
    if (drive.speed > 20) {
        drive.setBrake(1);
        return;
    }
    drive.setBrake(0);
    if (drive.indicator !== next.dir) {
        drive.setIndicator(next.dir);
        return;
    }
    if (gap < 20) {
        drive.turn(next.dir);
        return;
    }
    drive.setThrottle(1);
}
