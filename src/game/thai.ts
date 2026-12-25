// @ts-nocheck
  var DIG = ["ศูนย์", "หนึ่ง", "สอง", "สาม", "สี่", "ห้า", "หก", "เจ็ด", "แปด", "เก้า"];
  var POS = ["", "สิบ", "ร้อย", "พัน", "หมื่น", "แสน"];
  function under100(n) {
    if (n < 10) return DIG[n];
    const t = Math.floor(n / 10);
    const u = n % 10;
    const tens = t === 1 ? "สิบ" : t === 2 ? "ยี่สิบ" : DIG[t] + "สิบ";
    if (u === 0) return tens;
    if (u === 1) return tens + "เอ็ด";
    return tens + DIG[u];
  }
  export function thaiNumber(value) {
    let n = Math.max(0, Math.round(value));
    if (n === 0) return "ศูนย์";
    let out = "";
    if (n >= 1e6) {
      const millions = Math.floor(n / 1e6);
      out += thaiNumber(millions) + "ล้าน";
      n = n % 1e6;
      if (n === 0) return out;
    }
    if (n < 100) return out + under100(n);
    const s = String(n);
    for (let i = 0; i < s.length; i += 1) {
      const d = Number(s[i]);
      const pos = s.length - 1 - i;
      if (!d) continue;
      if (pos === 1) out += d === 1 ? "สิบ" : d === 2 ? "ยี่สิบ" : DIG[d] + "สิบ";
      else if (pos === 0) out += d === 1 && s.length > 1 ? "เอ็ด" : DIG[d];
      else out += DIG[d] + POS[pos];
    }
    return out;
  }
  export function thaiDistance(meters2) {
    const v = Math.max(0, meters2 >= 1e3 ? Math.round(meters2 / 100) * 100 : Math.round(meters2 / 10) * 10);
    if (v >= 1e3) {
      const km = Math.floor(v / 1e3);
      const rest = v % 1e3;
      let text = thaiNumber(km) + " กิโลเมตร";
      if (rest >= 100) text += " " + thaiNumber(rest) + " เมตร";
      return text;
    }
    return thaiNumber(v) + " เมตร";
  }
  export function thaiBaht(value) {
    return thaiNumber(Math.max(0, Math.round(value))) + " บาท";
  }
  export function thaiSpeed(kmh) {
    return thaiNumber(Math.max(0, Math.round(kmh / 5) * 5));
  }
  export function digits(value) {
    return String(Math.max(0, Math.round(value)));
  }
