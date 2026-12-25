// @ts-nocheck
import { thaiDistance, thaiNumber, thaiBaht, thaiSpeed } from './thai';
  var WORD = { left: "ซ้าย", right: "ขวา", start: "ตรง", straight: "ตรง" };
  var CUES = [400, 200, 100, 50, 20];
  export class Drive {
    legs;
    leg = 0;
    along = 0;
    speed = 0;
    throttle = false;
    throttleLevel = 0;
    brakeLevel = 0;
    /** คันเร่งถูกล็อกไว้หรือไม่ ใช้ฟื้นคันเร่งเองถ้ามีอะไรไปรีเซ็ตมัน */
    hold = false;
    braking = 0;
    cues = 0;
    tickAcc = 0;
    arrived = false;
    hornDone = false;
    ev;
    maxSpeed;
    drowsy = false;
    drowseAcc = 0;
    drowseSay = 0;
    indicator = null;
    light = "none";
    /** เบรกมือขึ้นอยู่ รถจะไม่ยอมวิ่ง */
    handbrake = false;
    /** เกียร์ปัจจุบัน R ถอย N ว่าง D ขับ */
    gear = 'D';
    /** ขับตอนกลางคืน มองเห็นช้ากว่า */
    night = false;
    /** วินาทีที่ไฟแดงยังเหลือ ใช้บอกเขาว่าต้องรออีกนานแค่ไหน */
    lightLeft = 0;
    lightWarned = false;
    lightWait = 0;
    lightCleared = false;
    crashWait = 0;
    incidentAt = 0;
    incident = null;
    speedSay = 0;
    lastSaidSpeed = -1;
    warnText = "";
    /** ชื่อผู้โดยสารที่อยู่บนรถตอนนี้ (null = ยังไม่มีใครบนรถ) และจุดหมายของช่วงนี้ */
    passenger = null;
    dest = "จุดรับ";
    elapsed = 0;
    constructor(legs, ev, maxSpeed2 = 90) {
      this.legs = legs.length ? legs : [{ dir: "start", meters: 100, road: "ถนน", junction: "ที่หมาย", from: "a", to: "b" }];
      this.ev = ev;
      this.maxSpeed = maxSpeed2;
      this.newLegLight();
      this.incidentAt = 30 + Math.random() * 15;
      this.announceLegStart();
    }
    get current() {
      return this.legs[Math.min(this.leg, this.legs.length - 1)];
    }
    get next() {
      return this.leg + 1 < this.legs.length ? this.legs[this.leg + 1] : null;
    }
    get toTurn() {
      return this.current.meters - this.along;
    }
    get totalLeft() {
      let sum = this.toTurn;
      for (let i = this.leg + 1; i < this.legs.length; i += 1) sum += this.legs[i].meters;
      return Math.max(0, sum);
    }
    get node() {
      return this.current.to;
    }
    setDrowsy(value) {
      if (value && !this.drowsy) {
        this.drowseSay = 0;
        this.ev.speak("เริ่มง่วง หาร้านกาแฟแวะพักก่อน", true);
      }
      this.drowsy = value;
    }
    /** ที่ทางแยกปลายช่วงนี้มีไฟแดงหรือไม่ ประมาณครึ่งหนึ่งของทางแยก */
    newLegLight() {
      const hasNext = this.next !== null;
      this.light = hasNext && Math.random() < 0.85 ? "red" : "none";
      this.lightLeft = 12 + Math.round(Math.random() * 10);
      this.lightWarned = false;
      this.lightWait = 0;
      this.lightCleared = false;
    }
    announceLegStart() {
      const next = this.next;
      if (!next) {
        this.ev.speak(`ตรงไป ${thaiDistance(this.toTurn)} ถึงที่หมาย`);
        return;
      }
      if (next.dir === "straight") {
        this.ev.speak(`ตรงไป ${thaiDistance(this.toTurn)} ผ่าน${this.current.junction}`);
        return;
      }
      this.ev.speak(`ตรงไป ${thaiDistance(this.toTurn)} แล้วเลี้ยว${WORD[next.dir]}ที่${this.current.junction}`);
    }
    press() {
      if (this.arrived) return;
      this.hold = true;
      this.throttle = true;
      this.throttleLevel = 1;
      this.brakeLevel = 0;
      this.braking = 0;
    }
    release() {
      this.hold = false;
      this.throttle = false;
      this.throttleLevel = 0;
      this.brakeLevel = 0;
    }
    /** คันเร่งตามระยะที่ลากขึ้น 0 ถึง 1 ตรงตามนิ้วทันที ไม่มีหน่วง */
    setThrottle(level) {
      if (this.arrived) return;
      if (level > 0) this.hold = true;
      this.throttleLevel = Math.max(0, Math.min(1, level));
      this.throttle = this.throttleLevel > 0;
      if (this.throttleLevel > 0) this.brakeLevel = 0;
    }
    /** เบรกตามระยะที่ลากลง 0 ถึง 1 ตรงตามนิ้วทันที */
    setBrake(level) {
      if (this.arrived) return;
      this.brakeLevel = Math.max(0, Math.min(1, level));
      if (this.brakeLevel > 0) {
        this.hold = false;
        this.throttleLevel = 0;
        this.throttle = false;
      }
    }
    /** ปัดลง = เบรกหนึ่งจังหวะ และใช้หลบรถที่ตัดหน้าได้ด้วย */
    brake() {
      if (this.arrived) return;
      this.hold = false;
      this.throttle = false;
      this.speed = Math.max(0, this.speed - 18);
      this.braking = 0.7;
      if (this.incident) {
        this.incident = null;
        this.warnText = "";
        this.ev.speak("หลบทันแล้ว ดีมาก", true);
        return;
      }
      this.ev.speak(this.speed < 5 ? "หยุดรถแล้ว" : `ความเร็ว ${thaiSpeed(this.speed)}`, true);
    }
    /** ล็อกหรือปล่อยคันเร่งอัตโนมัติ ด้วยการดับเบิลแตะสองครั้ง */
    setHold(on2) {
      if (this.arrived) return;
      if (on2) {
        this.press();
      } else {
        this.release();
      }
    }
    /** ปุ่มชะลอรถ: ผ่อนความเร็วลงหนึ่งจังหวะ และยกเลิกคันเร่งอัตโนมัติ */
    slowDown() {
      if (this.arrived) return;
      this.hold = false;
      this.throttle = false;
      this.throttleLevel = 0;
      this.brakeLevel = 0;
      this.speed = Math.max(0, this.speed - 24);
      this.braking = 1;
      if (this.incident) {
        this.incident = null;
        this.warnText = "";
        this.ev.speak("หลบทันแล้ว ดีมาก", true);
        return;
      }
      this.ev.speak(this.speed < 5 ? "หยุดรถแล้ว" : `ชะลอรถแล้ว ความเร็ว ${thaiSpeed(this.speed)}`, true);
    }
    brakeHold() {
      this.throttle = false;
      this.braking = 1.2;
    }
    /** กลับรถ: ต้องชะลอและเปิดไฟเลี้ยวก่อน แล้ววิ่งกลับไปทางเดิม */
    uTurn(dir) {
      if (this.arrived) return;
      if (this.speed > 25) {
        this.ev.speak("ชะลอรถก่อนกลับรถ", true);
        return;
      }
      if (this.indicator !== dir) {
        this.ev.speak(`เปิดไฟเลี้ยว${WORD[dir]}ก่อนกลับรถ`, true);
        return;
      }
      this.indicator = null;
      this.ev.indicator();
      this.ev.speak(`กลับรถทาง${WORD[dir]}แล้ว วิ่งกลับไปทางเดิม`, true);
      const from = this.current.to;
      const to2 = this.legs[this.legs.length - 1].to;
      const legs = this.ev.reroute ? this.ev.reroute(from, to2) : [];
      if (legs.length) {
        this.legs = legs;
        this.leg = 0;
        this.along = 0;
        this.cues = 0;
        this.hornDone = false;
        this.newLegLight();
        this.announceLegStart();
      }
    }
    /** โค้งกว้าง: ชะลอก่อน ไม่ต้องเปิดไฟเลี้ยว เพราะไม่ใช่ทางแยก */
    curve(dir) {
      if (this.arrived) return;
      if (this.speed > 45) {
        this.ev.speak("ชะลอรถก่อนเข้าโค้ง", true);
        return;
      }
      const next = this.next;
      if (!next) {
        this.ev.speak("ยังไม่ต้องเข้าโค้ง ขับตรงไปก่อน", true);
        return;
      }
      if (next.dir !== dir) {
        this.ev.speak(`ทางนี้ไม่ใช่ ต้องเลี้ยว${WORD[next.dir]}`, true);
        return;
      }
      this.leg += 1;
      this.along = 0;
      this.cues = 0;
      this.hornDone = false;
      this.newLegLight();
      this.ev.speak(`โค้งกว้างทาง${WORD[dir]}แล้ว ไปต่อ`, true);
      this.announceLegStart();
    }
    /** ไฟเลี้ยว เปิดหรือปิด */
    setIndicator(dir) {
      if (this.arrived) return;
      if (this.indicator === dir) {
        this.indicator = null;
        this.ev.speak(`ปิดไฟเลี้ยว${WORD[dir]}แล้ว`, true);
        return;
      }
      this.indicator = dir;
      this.ev.indicator();
      this.ev.speak(`ไฟเลี้ยว${WORD[dir]}เปิด`, true);
    }
    turn(dir, fromDrag = false) {
      if (this.arrived) return;
      if (this.incident) {
        const away = this.incident.side === "left" ? "right" : "left";
        if (dir === away) {
          this.incident = null;
          this.warnText = "";
          this.ev.speak("หลบแล้ว ดีมาก", true);
        } else {
          this.ev.speak(`ต้องหักไปทาง${WORD[away]}`, true);
        }
        return;
      }
      const next = this.next;
      if (!next) {
        this.ev.speak("ยังไม่ต้องเลี้ยว ขับตรงไปก่อน", true);
        return;
      }
      if (!fromDrag && this.speed > 25) {
        this.ev.speak("ชะลอรถก่อนเลี้ยว", true);
        return;
      }
      if (!fromDrag && next.dir !== "straight" && this.indicator !== dir) {
        this.ev.speak(`เปิดไฟเลี้ยว${WORD[dir]}ก่อนเลี้ยว`, true);
        return;
      }
      if (next.dir === "straight") {
        this.ev.speak("ตรงไปต่อ ไม่ต้องเลี้ยว", true);
        return;
      }
      if (next.dir !== dir) {
        this.ev.speak(`ทางนี้ไม่ใช่ ต้องเลี้ยว${WORD[next.dir]}`, true);
        return;
      }
      const gap = this.toTurn;
      if (gap > (this.night ? 72 : 120)) {
        this.ev.speak(`อีก ${thaiDistance(gap)} เลี้ยว${WORD[dir]}ที่${this.current.junction}`, true);
        return;
      }
      if (gap < -70) {
        this.speakPassed();
        return;
      }
      if (this.indicator !== dir) {
        this.crash(`ชน เพราะไม่ได้เปิดไฟเลี้ยว${WORD[dir]}`, 100);
        return;
      }
      this.ev.indicator();
      this.leg += 1;
      this.along = 0;
      this.cues = 0;
      this.indicator = null;
      this.newLegLight();
      this.hornDone = false;
      if (!this.next) this.ev.speak(`เลี้ยว${WORD[dir]}แล้ว ตรงไป ${thaiDistance(this.toTurn)} ถึงที่หมาย`, true);
      else this.ev.speak(`เลี้ยว${WORD[dir]}แล้ว ตรงไป ${thaiDistance(this.toTurn)} ตาม${this.current.road}`, true);
    }
    crash(reason, cost) {
      this.hold = false;
      this.throttle = false;
      this.throttleLevel = 0;
      try {
        this.ev.screech();
      } catch {
      }
      this.speed = Math.min(this.speed, 12);
      this.braking = 0.6;
      this.crashWait = 0.8;
      try {
        this.ev.penalty(cost, reason);
        this.ev.speak(`${reason} เสีย ${thaiBaht(cost)}`, true);
      } catch {
      }
    }
    speakPassed() {
      this.ev.speak("เลยทางแยกแล้ว กดเลี้ยวสองครั้งเพื่อกลับรถ", true);
      this.along = Math.max(0, this.current.meters - 30);
      this.speed = Math.min(this.speed, 10);
      this.cues = 0;
    }
    /** บอกว่ามีผู้โดยสารอยู่บนรถไหม และเหลืออีกกี่กิโลเมตรถึงจุดหมาย */
    setContext(passenger, dest) {
      this.passenger = passenger;
      this.dest = dest;
    }
    /** เติมข้อความน้ำมันท้ายประโยคสถานะ ถ้าเกมส่งมา */
    fuelNote: (() => string) | null = null;
    status() {
      const extra = this.fuelNote ? ` ${this.fuelNote()}` : "";
      if (this.arrived) {
        this.ev.speak(`ถึงที่หมายแล้ว${extra}`, true);
        return;
      }
      const left = thaiDistance(Math.max(0, this.totalLeft));
      if (this.passenger) {
        this.ev.speak(`มีผู้โดยสาร ${this.passenger} อยู่บนรถ เหลืออีก ${left} ถึง${this.dest}${extra}`, true);
        return;
      }
      this.ev.speak(`ยังไม่มีผู้โดยสาร เหลืออีก ${left} ถึง${this.dest}${extra}`, true);
    }
    /** ออบเจกต์ snapshot ก้อนเดียว ใช้ซ้ำทุกติ๊กเพื่อลดงานของ garbage collector บนเครื่องช้า */
    snap = {
      speed: 0,
      toTurn: 0,
      nextDir: null,
      leg: 1,
      legs: 1,
      arrived: false,
      distanceLeft: 0,
      label: "ตรงไป",
      junction: "",
      node: "",
      indicator: null,
      light: "none",
      warning: "",
      throttle: 0,
      hold: false
    };
    snapshot() {
      const next = this.next;
      const out = this.snap;
      out.speed = this.speed;
      out.toTurn = this.toTurn;
      out.nextDir = next ? next.dir : null;
      out.leg = this.leg + 1;
      out.legs = this.legs.length;
      out.arrived = this.arrived;
      out.distanceLeft = this.totalLeft;
      out.label = next ? next.dir === "straight" ? "ตรงไป" : `เลี้ยว${WORD[next.dir]}` : "ถึงที่หมาย";
      out.junction = this.current.junction;
      out.node = this.current.to;
      out.indicator = this.indicator;
      out.light = this.light;
      out.warning = this.warnText;
      out.throttle = this.throttleLevel;
      out.hold = this.hold;
      return out;
    }
    get isArrived() {
      return this.arrived;
    }
    update(dt3) {
      if (this.arrived) return;
      const step = Math.min(dt3, 0.12);
      this.elapsed += step;
      if (this.crashWait > 0) this.crashWait -= step;
      if (this.hold && this.brakeLevel <= 0 && this.crashWait <= 0) {
        this.throttleLevel = 1;
        this.throttle = true;
      }
      if (this.handbrake) {
        this.speed = Math.max(0, this.speed - 80 * step);
        this.throttleLevel = 0;
      } else if (this.gear === 'N') {
        // เกียร์ว่าง เร่งได้แต่รถไม่ไปไหน
        this.speed = Math.max(0, this.speed - 40 * step);
        this.throttleLevel = 0;
      } else if (this.gear === 'R') {
        // เกียร์ถอย ถอยหลังได้ช้า ๆ ตามระยะที่เลยมา
        if (this.throttleLevel > 0) this.speed -= 12 * this.throttleLevel * step;
        else this.speed += 20 * step;
        this.speed = Math.max(-12, Math.min(0, this.speed));
        this.along = Math.max(0, this.along + this.speed / 3.6 * step);
      } else if (this.crashWait <= 0) {
        if (this.throttleLevel > 0) this.speed += 26 * this.throttleLevel * step;
        else if (this.brakeLevel > 0) this.speed -= 60 * this.brakeLevel * step;
        else if (this.braking > 0) {
          this.braking -= step;
          this.speed -= 46 * step;
        } else this.speed -= 4 * step;
      }
      this.speed = Math.max(0, Math.min(this.maxSpeed, this.speed));
      this.along += this.speed / 3.6 * step;
      const next = this.next;
      if (!next) {
        if (this.toTurn <= 0) {
          this.arrived = true;
          this.hold = false;
          this.throttle = false;
          this.throttleLevel = 0;
          this.ev.arrive();
          return;
        }
      } else if (next.dir === "straight" && this.toTurn <= 0) {
        this.leg += 1;
        this.along = 0;
        this.cues = 0;
        this.newLegLight();
        this.announceLegStart();
      } else if (next.dir !== "straight" && this.toTurn < -45) {
        this.speakPassed();
      }
      if (this.throttle && this.speed > 8) {
        this.speedSay += step;
        const bucket = Math.round(this.speed / 10) * 10;
        if (this.speedSay > 3.5 && bucket !== this.lastSaidSpeed) {
          this.speedSay = 0;
          this.lastSaidSpeed = bucket;
          this.ev.speak(`ความเร็ว ${thaiSpeed(this.speed)}`);
        }
      } else {
        this.speedSay = 0;
        this.lastSaidSpeed = -1;
      }
      this.lightCheck(step);
      this.incidentCheck(step);
      this.drowsyCheck(step);
      this.cueCheck();
      this.tickCheck(step);
      if (!this.hornDone && this.speed > 58 && next && next.dir !== "straight" && this.toTurn < 95 && this.toTurn > 20) {
        this.hornDone = true;
        this.ev.horn(-0.2);
      }
    }
    /** ไฟแดง: เตือนล่วงหน้า ต้องชะลอและหยุด ฝ่าไปมีค่าปรับ */
    lightCheck(step) {
      if (this.light === "none") return;
      const gap = this.toTurn;
      const next = this.next;
      const turnWord = next && next.dir !== "straight" ? `แล้วเลี้ยว${WORD[next.dir]}` : "";
      if (this.light === "red") {
        if (gap <= 260) this.lightLeft = Math.max(0, this.lightLeft - step);
        if (!this.lightWarned && gap < (this.night ? 130 : 220) && gap > 30) {
          this.lightWarned = true;
          this.ev.light("red");
          const secs = Math.max(1, Math.ceil(this.lightLeft));
          const ind = next && next.dir !== "straight" && this.indicator !== next.dir ? ` ชะลอรถเพื่อเปิดไฟเลี้ยว${WORD[next.dir]}` : " ชะลอรถแล้วหยุด";
          this.ev.speak(`อีก ${thaiDistance(gap)} ไฟแดง เหลือแดงอีก ${thaiNumber(secs)} วินาที${ind}`, true);
          this.warnText = "ไฟแดง";
        }
        if (this.lightLeft <= 0) {
          this.light = "green";
          this.ev.light("green");
          this.ev.speak(`ไฟเขียว ไปได้เลย${turnWord}`, true);
          this.warnText = "";
        }
      }
      if (gap <= 0 && !this.lightCleared) {
        this.lightCleared = true;
        if (this.light === "red" && this.speed > 45) {
          this.ev.penalty(100, "ฝ่าไฟแดง");
          this.ev.speak(`ฝ่าไฟแดง เสีย ${thaiBaht(100)}`, true);
          this.ev.horn(-0.4);
        }
      }
    }
    /** รถคันอื่นในเลนซ้ายขวาและรถที่ตัดหน้า เตือนให้ทันหลบ */
    incidentCheck(step) {
      if (this.incident) {
        this.incident.left -= step;
        if (this.incident.left <= 0) {
          const side2 = this.incident.side;
          this.incident = null;
          this.warnText = "";
          if (this.speed > 45) this.crash(`ชนรถทาง${WORD[side2]}`, 100);
          else this.ev.speak("เฉียดไปได้ ขับระวัง ๆ", true);
        }
        return;
      }
      if (this.speed < 25 || this.crashWait > 0) return;
      if (this.elapsed < this.incidentAt) return;
      this.incidentAt = this.elapsed + 35 + Math.random() * 25;
      const side = Math.random() < 0.5 ? "left" : "right";
      const away = side === "left" ? "right" : "left";
      this.incident = { side, left: 9 };
      this.warnText = `รถทาง${WORD[side]} เลี้ยว${WORD[away]}นิดหนึ่ง`;
      this.ev.horn(side === "left" ? -0.95 : 0.95);
      this.ev.traffic(side === "left" ? -0.95 : 0.95);
      this.ev.speak(`ระวังรถทาง${WORD[side]} เลี้ยว${WORD[away]}นิดหนึ่ง`, true);
    }
    drowsyCheck(step) {
      if (!this.drowsy) return;
      this.drowseAcc += step;
      this.drowseSay += step;
      if (this.drowseAcc > 4.5) {
        this.drowseAcc = 0;
        this.speed *= 0.78;
        this.ev.drowsyPulse();
      }
      if (this.drowseSay > 42) {
        this.drowseSay = 0;
        this.ev.speak("ยังง่วงอยู่ หาร้านกาแฟแวะพัก", true);
      }
    }
    cueCheck() {
      const next = this.next;
      if (!next || next.dir === "straight") return;
      const gap = this.toTurn;
      while (this.cues < CUES.length && gap <= CUES[this.cues]) {
        const at3 = CUES[this.cues];
        this.cues += 1;
        if (at3 === 20) this.ev.speak(`อีก 20 เมตร เลี้ยว${WORD[next.dir]}ตอนนี้`, true);
        else if (at3 === 400) this.ev.speak(`อีก ${thaiDistance(at3)} เลี้ยว${WORD[next.dir]}ที่${this.current.junction}`);
        else if (at3 === 200) {
          if (this.indicator !== next.dir) this.ev.speak(`อีก ${thaiDistance(at3)} เลี้ยว${WORD[next.dir]} ชะลอรถเพื่อเปิดไฟเลี้ยว${WORD[next.dir]}`, true);
          else this.ev.speak(`อีก ${thaiDistance(at3)} เลี้ยว${WORD[next.dir]}`);
        } else if (at3 === 50) {
          if (this.indicator !== next.dir) this.ev.speak(`อีก 50 เมตร เปิดไฟเลี้ยว${WORD[next.dir]}ก่อนเลี้ยว`);
          else this.ev.speak(`อีก 50 เมตร เลี้ยว${WORD[next.dir]}`);
        } else this.ev.speak(`อีก ${thaiDistance(at3)} เลี้ยว${WORD[next.dir]}`);
      }
    }
    tickCheck(dt3) {
      const next = this.next;
      if (!next || next.dir === "straight") return;
      const gap = this.toTurn;
      if (gap > 320 || gap < 0) return;
      const urgency = Math.max(0, Math.min(1, (320 - gap) / 300));
      const interval = 1.6 - 1.4 * urgency;
      this.tickAcc += dt3;
      if (this.tickAcc >= interval) {
        this.tickAcc = 0;
        this.ev.tick(urgency);
      }
    }
  }
