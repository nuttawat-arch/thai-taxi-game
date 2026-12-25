import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Closing, FileCard, Group, Header, useLocalState } from './host';
import { Drive } from './game/drive';
import { BY_ID, NODES, applyOsmGraph, bearing, nearestCoffee, nodeName, pickTarget, randomNode, route, routeMeters } from './game/world';
import { CARS, Profile, REGULAR_AFTER, afterRide, afterTrip, carOf, groupMultiplier, isNight, maxSpeed, needsNote, newProfile, pickRiders, regularOf, thaiClock, trustLine, withReview, withTrust } from './game/profile';
import { UPGRADES, acPower, levelOf, newUpgrades, seatBonus, smoothBonus, upgradeLine } from './game/upgrades';
import { soundSourceReport } from './engine/samples';
import { noteAction } from './engine/errors';
import { POLL_INTERVAL_MS, checkAdmin, listBroadcasts, sendBroadcast } from './engine/broadcast';
import { createSaveStorage } from './engine/storage';
import { applySave, toRecord } from './game/save';
import { AccountRef, authErrorLine, createAccount, signIn } from './game/auth';
import { CloudSession, cloudErrorLine, cloudReadSave, cloudRefresh, cloudSignIn, cloudSignUp, cloudWriteSave } from './engine/firebase';
import { itemById, shopItems } from './game/items';
import { gpsRows } from './game/gps';
import { autopilotStep } from './game/autopilot';
import { AIRPORT_NODES, AIRPORT_SURCHARGE, DISPATCH_SURCHARGE, flagFallFor, meterFare, waitingCharge } from './game/tariff';
import { thaiBaht, thaiDistance, thaiNumber, thaiSpeed } from './game/thai';
import * as audio from './engine/audio';
import * as spatial from './engine/spatial';
import * as voice from './engine/voice';
import type { VoiceMode } from './engine/voice';
import { Menu, MenuRow } from './engine/menu';
import * as ambience from './game/ambience';
import { acLabel, pickPref, prefById, rateComfort, reviewText } from './game/comfort';
import { CHARTER_ROUTES, charterLegs, priceOptions, routeLabel } from './game/charter';
import { Story, closedMissions, conditionLine, generateMission, goalLabel, windowText } from './game/missions';
import { ACHIEVEMENTS, checkAchievements, kindLabel } from './game/achievements';
import type { CharterRoute } from './game/charter';
import { buildPlaceGraph } from './game/places';
import { FUEL_PRICE, Poi, driveTargets, fuelStations, garages, poiLabel, poisAt, randomSpawn } from './game/pois';

const SAVE_KEY = 'taxi-m0.v1';
buildPlaceGraph();
applyOsmGraph();
const RIDERS = ['คุณสมชาย', 'ป้าจิ๋ม', 'น้องฟ้า', 'ลุงบุญมี', 'คุณแนน', 'พี่ตั้ม', 'น้องมิ้น', 'คุณกอล์ฟ'];

// เมนูกาแฟ ชื่อและราคานำมาจากเกมตัวอย่างร้านกาแฟที่ผู้ใช้ส่งมา (cafe_wongsagron: DRINK_NAME / DRINK_PRICE)
// เก็บเฉพาะเครื่องดื่มที่ร้านกาแฟข้างถนนในกรุงเทพฯ ขายจริง และเก็บเก้าเมนูเพื่อให้กดด้วยตัวเลขหนึ่งถึงเก้าได้ครบ
const COFFEE_DRINKS = [
    { id: 'espresso', name: 'เอสเปรสโซ', price: 40 },
    { id: 'americano-hot', name: 'อเมริกาโน่ร้อน', price: 45 },
    { id: 'americano-iced', name: 'อเมริกาโน่เย็น', price: 50 },
    { id: 'latte-hot', name: 'ลาเต้ร้อน', price: 55 },
    { id: 'latte-iced', name: 'ลาเต้เย็น', price: 60 },
    { id: 'cappuccino-hot', name: 'คาปูชิโน่ร้อน', price: 55 },
    { id: 'mocha-hot', name: 'มอคค่าร้อน', price: 70 },
    { id: 'thai-tea-iced', name: 'ชาไทยเย็น', price: 50 },
    { id: 'green-tea-hot', name: 'ชาเขียวนมร้อน', price: 55 },
];
// ของเพิ่ม ใช้ชื่อวัตถุดิบจริงจากเกมตัวอย่าง (ING_NAME) เฉพาะที่ใส่ในแก้วได้
const COFFEE_ADDONS = [
    { id: 'milk', name: 'นมสด', price: 10 },
    { id: 'caramel', name: 'ไซรัปคาราเมล', price: 10 },
    { id: 'honey', name: 'น้ำผึ้ง', price: 5 },
    { id: 'pearl', name: 'ไข่มุก', price: 15 },
];
const COFFEE_SWEETS = [
    { id: 'none', name: 'ไม่หวาน', energy: 4, wake: 1, thirst: 30, line: 'ได้แรงน้อยที่สุด แต่แก้ง่วงได้เต็มที่และคลายกระหายได้มาก' },
    { id: 'less', name: 'หวานน้อย', energy: 9, wake: 0.8, thirst: 24, line: 'ได้แรงขึ้นเล็กน้อย ยังแก้ง่วงได้ดี' },
    { id: 'normal', name: 'หวานปกติ', energy: 15, wake: 0.55, thirst: 18, line: 'ได้แรงพอตัว แต่แก้ง่วงได้ราวครึ่งเดียว' },
    { id: 'extra', name: 'หวานมาก', energy: 24, wake: 0.3, thirst: 10, line: 'ได้แรงเยอะที่สุด แต่แก้ง่วงได้น้อยและคลายกระหายได้น้อย' },
];


const GUARD_MS = 1200;

type Overlay = null | 'app' | 'offer' | 'accepted' | 'inventory' | 'shop' | 'gps' | 'fare' | 'done' | 'garage' | 'rest' | 'coffee' | 'drive' | 'fuel' | 'showroom' | 'depot' | 'data' | 'help' | 'guide' | 'debug' | 'achv' | 'qty' | 'park' | 'missions' | 'admin';
type Trip = { kind: 'pickup' | 'drop' | 'coffee' | 'self'; target: string; par: number; meters: number; charter: boolean; legs: any[] };
type Job = { story: Story | null; deadline: number; rider: string; riders: number; seats?: ReturnType<typeof spatial.seatFor>[]; pickupNode: string; pickupMeters: number; pickupLegs: any[]; dropNode: string | null; dropMeters: number; dropLegs: any[]; pref: string; charter: CharterRoute | null; price: number; gov: boolean; bonus: number };
type MenuData = { title: string; rows: MenuRow[] };

// แป้นพิมพ์ไทย (เกดมันดี) ใช้แปลงตัวอักษรละตินที่กดให้เป็นตัวไทยตัวแรกของชื่อ
const THAI_KEYS: { [latin: string]: string } = {
    q: 'ๆ', w: 'ไ', e: 'ำ', r: 'พ', t: 'ะ', y: 'ั', u: 'ี', i: 'ร', o: 'น', p: 'ย',
    a: 'ฟ', s: 'ห', d: 'ก', f: 'ด', g: 'เ', h: '้', j: '่', k: 'า', l: 'ส',
    z: 'ผ', x: 'ป', c: 'แ', v: 'อ', b: 'ิ', n: 'ื', m: 'ท',
};

/** ชื่อรายการที่ใช้ค้นหา คือข้อความหลังคำบอกลำดับ เช่น หนึ่ง น้ำเปล่า */
function rowName(text: string): string {
    const cut = text.indexOf(' ');
    return cut >= 0 ? text.slice(cut + 1) : text;
}

/** แบ่งช่วงเวลาของวันตามนาฬิกาในเกม ใช้เลือกเสียงถนนและเสียงบรรยากาศ */
function timePhase(minutes: number): 'morning' | 'day' | 'evening' | 'night' {
    const hour = Math.floor((Math.max(0, minutes) % 1440) / 60);
    if (hour >= 5 && hour < 9) return 'morning';
    if (hour >= 9 && hour < 16) return 'day';
    if (hour >= 16 && hour < 18) return 'evening';
    return 'night';
}

function ignitionText(state: string): string {
    if (state === 'running') return 'เครื่องติด';
    if (state === 'key') return 'ใส่กุญแจแล้ว ยังไม่สตาร์ท';
    return 'ยังไม่ใส่กุญแจ';
}

function describePref(id: string, bike = false): string {
    if (bike) {
        if (id === 'fussy') return 'ผู้โดยสารขอให้ออกตัวนุ่ม ๆ และไม่เบรกกระชาก';
        if (id === 'carsick' || id === 'cold') return 'ผู้โดยสารขอให้ขับนุ่ม ๆ ไม่เร่งหรือชะลอกะทันหัน';
        return 'ผู้โดยสารขอให้ขับด้วยความเร็วสม่ำเสมอ';
    }
    return prefById(id).line;
}

/** จุดรับที่ใกล้ที่สุด สี่อันดับแรก สุ่มหนึ่ง เพื่อไม่ให้รับผู้โดยสารไกลเกินจริง */
function nearbyTarget(from: string): { node: string; legs: any[]; meters: number } {
    const list = NODES.filter((node) => node.id.indexOf('osm_') !== 0 && node.id !== from)
        .map((node) => {
            const legs = route(from, node.id);
            return { node: node.id, legs, meters: routeMeters(legs) };
        })
        .filter((candidate) => candidate.meters > 0);
    list.sort((a, b) => a.meters - b.meters);
    const pool = list.slice(0, 2);
    return pool[Math.floor(Math.random() * pool.length)] ?? { node: from, legs: [], meters: 0 };
}

// ร้านกาแฟบางร้านเป็นตู้หยอดเหรียญ และบางร้านมีของเพิ่ม กำหนดตายตัวจากชื่อจุด
function shopHash(node: string): number {
    let sum = 0;
    for (let i = 0; i < node.length; i += 1) sum += node.charCodeAt(i);
    return sum;
}

function coinCoffee(node: string): boolean {
    return shopHash(node) % 3 === 0;
}

function shopAddons(node: string): { id: string; name: string; price: number }[] {
    return shopHash(node) % 2 === 0 ? COFFEE_ADDONS : [];
}

function coffeePriceOf(
    order: { drink: string; addon: string; paid: boolean },
    node: string,
    coin: boolean,
): number {
    if (order.paid || coin) return 0;
    const drink = COFFEE_DRINKS.find((item) => item.id === order.drink);
    const addon = COFFEE_ADDONS.find((item) => item.id === order.addon);
    return (drink ? drink.price : 45) + (addon ? addon.price : 0);
}

function tradeQuote(profile: Profile, price: number) {
    const installed = UPGRADES.reduce((total, item) => total + item.levels.slice(0, levelOf(profile.upgrades, item.id)).reduce((sum, level) => sum + level.price, 0), 0);
    const credit = Math.min(price, Math.floor(carOf(profile).price * 0.5 + installed * 0.5));
    return { credit, due: price - credit };
}

function buildMenu(overlay: Overlay, profile: Profile, job: Job | null, trip: Trip | null, drive: any, lastBill: any = null, queuedBusy = false, pending: Job | null = null, qty: { id: string; count: number } | null = null, coffee: { step: 'coin' | 'drink' | 'sweet' | 'addon' | 'confirm'; drink: string; sweet: number; addon: string; paid: boolean } = { step: 'drink', drink: '', sweet: 2, addon: '', paid: false }, coinShop: (node: string) => boolean = () => false, missions: any[] = [], admin = false): MenuData | null {
    if (overlay === 'done') {
        const bill = lastBill;
        return {
            title: 'จบงาน',
            rows: [
                {
                    text: `${thaiNumber(1)} รับงานต่อไป`,
                    detail: 'กด Enter เพื่อเปิดแอปหาผู้โดยสารคนใหม่',
                },
                {
                    text: `${thaiNumber(2)} ฟังสรุปอีกครั้ง`,
                    detail: bill ? `ค่าโดยสาร ${thaiBaht(bill.fare)} รวมทั้งสิ้น ${thaiBaht(bill.total)}${bill.tip ? ` มีทิป ${thaiBaht(bill.tip)}` : ' ไม่มีทิป'} ได้ ${thaiNumber(bill.stars)} ดาว` : 'ยังไม่มีสรุปงาน',
                },
            ],
        };
    }
    if (overlay === 'app') {
        const resumeRow: MenuRow[] = job && job.dropNode
            ? [{ key: 'resume', text: `${thaiNumber(8)} กลับไปส่ง ${job.rider} ที่ ${nodeName(job.dropNode)}`, detail: 'ผู้โดยสารยังอยู่ในรถ กด Enter เพื่อออกรถไปส่งต่อจากจุดนี้' }]
            : [];
        return {
            title: 'แอปหาผู้โดยสาร',
            rows: [
                {
                    key: profile.onDuty ? 'offduty' : 'onduty',
                    text: `${thaiNumber(1)} ${profile.onDuty ? 'ออฟดิวตี้ พักรับงาน' : 'ออนดิวตี้ เริ่มรับงาน'}`,
                    detail: profile.onDuty
                        ? 'ตอนนี้ออนดิวตี้อยู่ มีงานเข้ามาเรื่อย ๆ กด Enter เพื่อออฟดิวตี้ จะไม่มีงานเข้ามา ขับไปเติมน้ำมัน เข้าอู่ หรือขับเล่นได้ตามใจ'
                        : 'ตอนนี้ออฟดิ้วตี้อยู่ ไม่มีงานเข้ามา กด Enter เพื่อออนดิวตี้และเริ่มรับงานอีกครั้ง',
                },
                {
                    key: 'drive',
                    text: `${thaiNumber(2)} ขับไปเอง ไปปั๊มน้ำมัน ร้านค้า อู่รถ หรือที่พัก`,
                    detail: 'กด Enter เพื่อเลือกจุดหมาย จะได้รายการสถานที่ที่ขับไปถึงได้',
                },
                {
                    key: 'coffee',
                    text: `${thaiNumber(3)} หาร้านกาแฟใกล้ ๆ`,
                    detail: 'กด Enter เพื่อขับไปร้านกาแฟที่ใกล้ที่สุด เมื่อถึงแล้วจะเปิดเมนูร้านกาแฟ ซื้อกาแฟดื่มแก้อาการง่วง',
                },
                ...((profile.owned || []).some((id) => id !== profile.carId) ? [{
                    key: 'depot',
                    text: `${thaiNumber(4)} สลับคันรถ`,
                    detail: `ตอนนี้ใช้ ${carOf(profile).name} รับได้ ${thaiNumber(carOf(profile).seats)} คน กด Enter เพื่อเลือกรถคันอื่นที่มีอยู่ในมือ`,
                }] : []),
                ...(admin ? [{
                    key: 'admin',
                    text: `${thaiNumber(9)} เมนูผู้ดูแล`,
                    detail: 'มีเฉพาะบัญชีผู้ดูแล ให้เงิน ตั้งระดับ และส่งประกาศถึงผู้เล่นทุกคน',
                }] : []),
                {
                    key: 'data',
                    text: `${thaiNumber(5)} ข้อมูลเกมและไฟล์เซฟ`,
                    detail: 'กด Enter เพื่อส่งออกเซฟเป็นไฟล์เก็บไว้ หรือนำเข้าเซฟจากไฟล์ ใช้ย้ายเครื่องและสำรองข้อมูล',
                },
                {
                    key: 'close',
                    text: `${thaiNumber(6)} ปิดแอป`,
                    detail: 'กด Enter หรือกด Escape เพื่อปิดแอป ระหว่างนี้จะไม่มีคนเรียก เปิดใหม่ได้ด้วยปุ่ม Enter',
                },
                {
                    key: 'achv',
                    text: `${thaiNumber(7)} ฟังความสำเร็จ`,
                    detail: 'กด Enter เพื่อฟังว่าปลดล็อกอะไรไปแล้วบ้าง และเหลืออะไรอีก',
                },
                ...resumeRow,
                ...(job?.dropNode ? [{ key: 'dropEarly', text: 'ขอให้ผู้โดยสารลงจากรถก่อนถึงปลายทาง', detail: 'จอดรถก่อน กด Enter เพื่อจบงานโดยไม่คิดค่าโดยสาร' }] : []),
            ].map((row, index) => ({ ...row, text: `${thaiNumber(index + 1)} ${rowName(row.text)}` })),
        };
    }
    if (overlay === 'accepted') {
        if (!job) return null;
        return {
            title: 'งานที่รับ',
            rows: [
                {
                    text: `${thaiNumber(1)} ออกรถไปรับผู้โดยสาร`,
                    detail: `ไปรับ ${job.rider} ที่ ${nodeName(job.pickupNode)} ห่าง ${thaiDistance(job.pickupMeters)} กด Enter เพื่อออกรถ`,
                },
                {
                    text: `${thaiNumber(2)} ยกเลิกงานนี้`,
                    detail: 'กด Enter หรือ Escape เพื่อยกเลิกงานนี้ แล้วกลับไปที่แอปหาผู้โดยสาร',
                },
            ],
        };
    }
    if (overlay === 'achv') {
        const have = profile.achievements || [];
        const rows: MenuRow[] = ACHIEVEMENTS.map((item, index) => ({
            key: item.id,
            text: `${thaiNumber(index + 1)} ${have.indexOf(item.id) >= 0 ? 'ได้แล้ว' : 'ยังไม่ได้'} ${item.name}`,
            detail: `${kindLabel(item.kind)} ${item.line}`,
        }));
        const got = ACHIEVEMENTS.filter((item) => have.indexOf(item.id) >= 0).length;
        rows.push({ key: 'credit', text: `${thaiNumber(rows.length + 1)} เครดิตแหล่งข้อมูลแผนที่`, detail: 'ข้อมูลถนนและตำแหน่งสถานที่ในเกมมาจาก OpenStreetMap ซึ่งสร้างโดยอาสาสมัครทั่วโลก ใช้ภายใต้สัญญาอนุญาต ODbL ของ OpenStreetMap Foundation' });
        rows.push({ key: 'credit-sound', text: `${thaiNumber(rows.length + 1)} เครดิตเสียงเอฟเฟกต์และเสียงบรรยากาศ`, detail: 'เสียงเอฟเฟกต์เมนูและเสียงบรรยากาศสวน ตลาด โรงพยาบาล และร้านค้า มาจาก Pixabay ชุดเสียงเครื่องยนต์ แตร ประตู เกียร์ ถอยหลัง เติมน้ำมัน เหรียญตู้ และอู่ มาจาก SoundDino ใช้ภายใต้สัญญาอนุญาตของทั้งสองเว็บ ซึ่งไม่ต้องระบุที่มา แต่เกมนี้ระบุให้' });
        rows.push({ key: 'close', text: `${thaiNumber(rows.length + 1)} ปิด`, detail: `ได้แล้ว ${thaiNumber(got)} จาก ${thaiNumber(ACHIEVEMENTS.length)} ความสำเร็จ` });
        return { title: `ความสำเร็จ ได้แล้ว ${thaiNumber(got)} จาก ${thaiNumber(ACHIEVEMENTS.length)}`, rows };
    }
    if (overlay === 'debug') {
        const hours = [6, 12, 17, 18, 20, 22, 2];
        const rows: MenuRow[] = hours.map((hour, index) => ({
            key: `h${hour}`,
            text: `${thaiNumber(index + 1)} ย้ายเวลาไป ${thaiClock(hour * 60)}`,
            detail: 'ปุ่มทดสอบสำหรับดูกลางคืนและกลางวัน กด Enter เพื่อย้ายเวลา',
        }));
        rows.push({ key: 'flyover', text: `${thaiNumber(rows.length + 1)} เรียกเครื่องบินผ่านหัว`, detail: 'ปุ่มทดสอบ ฟังเสียงเครื่องบินบินผ่าน ลองเปิดหรือปิดหน้าต่างแล้วฟังเทียบกัน' });
        rows.push({ key: 'donmueang', text: `${thaiNumber(rows.length + 1)} ย้ายไปสนามบินดอนเมือง`, detail: 'ปุ่มทดสอบ ย้ายรถไปจอดที่สนามบินดอนเมือง เพื่อฟังเสียงสนามบินและโซนร้านอาหาร' });
        rows.push({ key: 'rain', text: `${thaiNumber(rows.length + 1)} เปิดหรือปิดฝน`, detail: 'ปุ่มทดสอบ เปิดฝนเพื่อฟังเสียงฝนนอกรถ แล้วลองเปิดปิดหน้าต่างฟังเทียบกัน' });
        rows.push({ key: 'bangsaan', text: `${thaiNumber(rows.length + 1)} เหมาคันไปหาดบางแสน`, detail: 'ปุ่มทดสอบ เริ่มเหมาคันไปหาดบางแสนทันที เพื่อฟังเสียงทะเลและโซนเล่นน้ำ' });
        rows.push({ key: 'arrive', text: `${thaiNumber(rows.length + 1)} กระโดดไปถึงที่หมาย`, detail: 'ปุ่มทดสอบ พาเที่ยวที่วิ่งอยู่ไปถึงที่หมายทันที' });
        rows.push({ key: 'foodzone', text: `${thaiNumber(rows.length + 1)} ย้ายไปโซนร้านอาหารสนามบิน`, detail: 'ปุ่มทดสอบ ย้ายไปยืนในโซนร้านอาหารของสนามบินดอนเมือง เพื่อฟังเสียงโซนนั้น' });
        rows.push({ key: 'park', text: `${thaiNumber(rows.length + 1)} ย้ายไปสวนลุมพินี`, detail: 'ปุ่มทดสอบ ย้ายไปยืนที่สวนลุมพินี เพื่อฟังเสียงสวนและเสียงนก' });
        rows.push({ key: 'cafetest', text: `${thaiNumber(rows.length + 1)} ย้ายไปหน้าร้านกาแฟสีลม`, detail: 'ปุ่มทดสอบ ย้ายไปที่ร้านกาแฟสีลม แล้วเปิดเมนูสั่งกาแฟทันที' });
        rows.push({ key: 'engineset', text: `${thaiNumber(rows.length + 1)} สลับชุดเสียงเครื่องยนต์`, detail: 'ปุ่มทดสอบ สลับไปชุดเสียงเครื่องยนต์ชุดถัดไป เพื่อฟังว่าแต่ละชุดต่างกันจริง' });
        rows.push({ key: 'audiotest', text: `${thaiNumber(rows.length + 1)} ตรวจสถานะเสียงและสร้างเสียงใหม่`, detail: 'ปุ่มทดสอบ บอกว่าช่องเสียงอยู่ในสถานะใด แล้วสร้างกราฟเสียงใหม่ให้ทันที' });
        rows.push({ key: 'locktest', text: `${thaiNumber(rows.length + 1)} สลับชุดเสียงล็อกประตู`, detail: 'ปุ่มทดสอบ สลับเสียงล็อกและปลดล็อกไปชุดถัดไป ลองล็อกด้วยปุ่ม D แล้วฟังเทียบกัน' });
        rows.push({ key: 'sounds', text: `${thaiNumber(rows.length + 1)} อ่านแหล่งเสียงของทุกช่อง`, detail: 'บอกว่าช่องเสียงไหนใช้ไฟล์ของคุณ ช่องไหนใช้ของเกม และช่องไหนยังเป็นเสียงสังเคราะห์' });
        rows.push({ key: 'close', text: `${thaiNumber(rows.length + 1)} ปิด`, detail: 'กด Enter หรือ Escape เพื่อปิด' });
        return { title: 'ทดสอบเวลาและเสียง', rows };
    }
    if (overlay === 'poi') {
        const here = poisAt(profile.atNode);
        const rows: MenuRow[] = here.map((poi, index) => ({
            key: poi.id,
            text: `${thaiNumber(index + 1)} ${poi.name}`,
            detail: `กด Enter เพื่อเข้า${poi.name}`,
        }));
        rows.push({ text: `${thaiNumber(rows.length + 1)} เปิดแอปหาผู้โดยสาร`, detail: 'หาผู้โดยสาร หรือขับไปที่อื่น กด Enter เพื่อเปิดแอป' });
        if (!rows.length) rows.push({ text: `${thaiNumber(1)} ไม่มีร้านตรงนี้`, detail: 'ขับไปที่อื่นต่อ' });
        return { title: `ที่นี่มี ${nodeName(profile.atNode)}`, rows };
    }
    if (overlay === 'drive') {
        const rows: MenuRow[] = driveTargets(profile.atNode).map((item, index) => {
            const meters = item.meters;
            return {
                key: item.poi.id,
                text: `${thaiNumber(index + 1)} ${poiLabel(item.poi.kind)} ${nodeName(item.poi.nodeId)} ไกล ${thaiDistance(meters)}`,
                detail: `${item.poi.name} ห่างจากคุณ ${thaiDistance(meters)} กด Enter เพื่อขับไป`,
            };
        });
        if (!rows.length) rows.push({ text: `${thaiNumber(1)} ไม่มีจุดหมาย`, detail: 'ยังไม่มีสถานที่ให้ไป' });
        return { title: 'ขับไปเอง ไปที่ไหนดี', rows };
    }
    if (overlay === 'fuel') {
        return {
            title: `ปั๊มน้ำมัน ${nodeName(profile.atNode)}`,
            rows: [
                { text: `${thaiNumber(1)} เติมสามร้อยบาท`, detail: `น้ำมันลิตรละ ${thaiBaht(FUEL_PRICE)} เติมสามร้อยบาท ได้ประมาณแปดลิตร เงินในกระเป๋า ${thaiBaht(profile.money)}` },
                { text: `${thaiNumber(2)} เติมห้าร้อยบาท`, detail: `เติมห้าร้อยบาท ได้ประมาณสิบสามลิตร เงินในกระเป๋า ${thaiBaht(profile.money)}` },
                { text: `${thaiNumber(3)} เติมเต็มถัง เก้าร้อยบาท`, detail: `เติมเต็มถัง เงินในกระเป๋า ${thaiBaht(profile.money)}` },
                { text: `${thaiNumber(4)} ออกจากปั๊ม`, detail: 'กด Enter หรือ Escape เพื่อออก' },
            ],
        };
    }
    if (overlay === 'admin') {
        return {
            title: 'เมนูผู้ดูแล',
            rows: [
                { key: 'admin-money', text: `${thaiNumber(1)} ให้เงินเพิ่ม หนึ่งพันบาท`, detail: `เงินตอนนี้ ${thaiBaht(profile.money)} กด Enter เพื่อเพิ่มทันที` },
                { key: 'admin-level', text: `${thaiNumber(2)} ตั้งระดับขึ้นหนึ่ง`, detail: `ระดับตอนนี้ ${thaiNumber(profile.level)} กด Enter เพื่อตั้งระดับขึ้นหนึ่งขั้น` },
                { key: 'admin-send', text: `${thaiNumber(3)} ส่งประกาศถึงผู้เล่นทุกคน`, detail: 'พิมพ์ข้อความในช่องประกาศก่อน แล้วกด Enter เพื่อส่ง ทุกคนที่ออนไลน์จะได้ยิน' },
                { key: 'close', text: `${thaiNumber(4)} ปิด`, detail: 'กด Enter หรือ Escape เพื่อปิด' },
            ],
        };
    }
    if (overlay === 'data') {
        const p = profile;
        return {
            title: 'ข้อมูลเกมและไฟล์เซฟ',
            rows: [
                {
                    key: 'save-copy',
                    text: `${thaiNumber(1)} คัดลอกเซฟไปที่คลิปบอร์ด`,
                    detail: 'กด Enter เพื่อคัดลอกข้อความเซฟทั้งก้อน เอาไปวางเก็บในโน้ตหรือส่งเข้าตัวเองได้ ใช้สำรองข้อมูลหรือย้ายเครื่อง',
                },
                {
                    key: 'save-tab',
                    text: `${thaiNumber(2)} เปิดเซฟในแท็บใหม่เพื่อบันทึกเป็นไฟล์`,
                    detail: 'กด Enter เพื่อเปิดข้อความเซฟในแท็บใหม่ แล้วกด Control S ในแท็บนั้นเพื่อบันทึกเป็นไฟล์เก็บไว้',
                },
                {
                    key: 'save-in',
                    text: `${thaiNumber(3)} นำเข้าเซฟจากไฟล์`,
                    detail: 'กด Enter เพื่อเลือกไฟล์เซฟที่เคยบันทึกไว้ ระบบจะอ่านให้ฟังว่าไฟล์นั้นมีอะไร แล้วจึงใช้แทนเซฟปัจจุบัน',
                },
                {
                    key: 'close',
                    text: `${thaiNumber(4)} ปิด`,
                    detail: `ตอนนี้เซฟอยู่บนเครื่องนี้เท่านั้น เงิน ${thaiBaht(p.money)} ระดับ ${thaiNumber(p.level)} เที่ยว ${thaiNumber(p.trips)} ครั้ง กด Enter หรือ Escape เพื่อปิด`,
                },
            ],
        };
    }
    if (overlay === 'depot') {
        const owned = (profile.owned && profile.owned.length ? profile.owned : ['wave']);
        const rows: MenuRow[] = owned.map((id, index) => {
            const car = CARS.find((item) => item.id === id);
            const mine = id === profile.carId;
            return {
                key: `depot:${id}`,
                text: `${thaiNumber(index + 1)} ${mine ? 'ใช้อยู่' : 'ออกรถ'} ${car ? car.name : id}`,
                detail: car
                    ? `${car.blurb} รับผู้โดยสารได้ ${thaiNumber(car.seats)} คน ความเร็วสูงสุด ${thaiSpeed(car.maxSpeed)} กิโลเมตรต่อชั่วโมง${mine ? ' คันนี้คือคันที่คุณขับอยู่ตอนนี้' : ' กด Enter เพื่อสลับมาขับคันนี้'}` : '',
            };
        });
        rows.push({ key: 'close', text: `${thaiNumber(rows.length + 1)} ปิด`, detail: 'กด Enter หรือ Escape เพื่อปิด ไม่เปลี่ยนรถ' });
        return { title: 'เลือกคันรถ', rows };
    }
    if (overlay === 'showroom') {
        const owned = profile.owned && profile.owned.length ? profile.owned : ['wave'];
        const rows: MenuRow[] = CARS.map((car, index) => {
            const have = owned.indexOf(car.id) >= 0;
            const quote = tradeQuote(profile, car.price);
            return {
                text: `${thaiNumber(index + 1)} ${car.name} ${have ? 'มีอยู่แล้ว' : `ราคา ${thaiBaht(car.price)}`}`,
                key: car.id,
                detail: `${car.blurb} รับผู้โดยสารได้ ${thaiNumber(car.seats)} คน ความเร็วสูงสุด ${thaiSpeed(car.maxSpeed)} กิโลเมตรต่อชั่วโมง ความสบาย ${thaiNumber(car.comfort)} ระดับ เงินในกระเป๋า ${thaiBaht(profile.money)}${have ? ' คันนี้อยู่ในมือคุณแล้ว สลับไปขับได้ที่เมนูสลับคันรถ' : ` ต้องถึงระดับ ${thaiNumber(car.level)} ถึงจะซื้อได้${profile.level < car.level ? ' รถคันนี้ยังล็อกอยู่' : ''} เทิร์นรถคันปัจจุบันได้เครดิต ${thaiBaht(quote.credit)} จ่ายสุทธิ ${thaiBaht(quote.due)} รถเดิมและของแต่งจะถูกแลก`}`,
            };
        });
        rows.push({ text: `${thaiNumber(rows.length + 1)} ออกจากโชว์รูม`, detail: 'กด Enter หรือ Escape เพื่อออก' });
        return { title: 'โชว์รูมรถ', rows };
    }
    if (overlay === 'guide') {
        return { title: 'คู่มือเกมและปุ่มช่วยเหลือ', rows: [
            { text: 'เริ่มขับและรับงาน', detail: 'Shift T ใส่หรือถอดกุญแจ E ค้างเพื่อสตาร์ท E อีกครั้งเพื่อดับ N เปิดแอปรับงาน เลือกออนดิวตี้ แล้วกด Enter รับงาน หากต้องให้ผู้โดยสารลงก่อนถึง ให้จอดรถแล้วเลือกรายการในแอป' },
            { text: 'บังคับรถ', detail: 'ลูกศรขึ้นและลงเร่งและเบรก ลูกศรซ้ายและขวาเลี้ยว R ไฟเลี้ยวซ้าย L ไฟเลี้ยวขวา Space แตร B เบรกมือ Page Up และ Page Down เปลี่ยนเกียร์' },
            { text: 'อ่านสถานะและหาเส้นทาง', detail: 'S สถานะรถ C ตำแหน่งและเส้นทาง F น้ำมัน T เวลา G จีพีเอส I กระเป๋า Y ภารกิจ Shift A ความสำเร็จ A ออโตไพลอต' },
            { text: 'ตั้งค่ารถและค่าโดยสาร', detail: carOf(profile).noDoors ? 'M มิเตอร์ Shift M ตั้งค่าโดยสาร มอเตอร์ไซค์ไม่มีประตู เข็มขัด แอร์ หรือกระจก' : 'M มิเตอร์ Shift M ตั้งค่าโดยสาร D ประตู Shift B เข็มขัด V แอร์ X เพิ่มแอร์ Z ลดแอร์ W กระจก' + (profile.carId === 'taxi5' ? ' Shift Q กระจกคนขับ' : profile.carId === 'ofbus' ? ' Shift E ล็อกหรือปลดล็อกประตู' : '') },
            { text: 'เมนูและเสียง', detail: 'ลูกศรขึ้นลงเลือก Enter ยืนยัน Escape ปิดเมนู H เปิดคู่มือ Shift P หยุดชั่วคราว Home และ End ปรับระดับเสียง' },
        ] };
    }
    if (overlay === 'help') {
        const nearest = fuelStations()
            .map((poi) => ({ poi, meters: routeMeters(route(profile.atNode, poi.nodeId)) }))
            .sort((a, b) => a.meters - b.meters)[0];
        const far = nearest ? nearest.meters : 5000;
        const moto = 60 + Math.round(far / 1000) * 12;
        const tow = 300 + Math.round(far / 1000) * 20;
        const rows: MenuRow[] = [];
        if (far <= 600) {
            rows.push({ text: `${thaiNumber(1)} เดินไปซื้อน้ำมันที่ปั๊มใกล้ ๆ`, detail: `ปั๊มอยู่ห่าง ${thaiDistance(far)} เดินไปได้ ใช้เวลาสิบนาที ไม่เสียเงิน` });
        }
        rows.push({ text: `${thaiNumber(rows.length + 1)} เรียกมอเตอร์ไซค์รับจ้างไปซื้อน้ำมัน ${thaiBaht(moto)}`, detail: `ปั๊มที่ใกล้ที่สุดอยู่ห่าง ${thaiDistance(far)} ค่าจ้างมอเตอร์ไซค์ ${thaiBaht(moto)}` });
        rows.push({ text: `${thaiNumber(rows.length + 1)} เรียกรถยกไปปั๊ม ${thaiBaht(tow)}`, detail: `รถยกจะมาลากไปปั๊มที่ใกล้ที่สุด ค่าใช้จ่าย ${thaiBaht(tow)}` });
        return { title: 'น้ำมันหมด ต้องขอความช่วยเหลือ', rows };
    }
    if (overlay === 'coffee') {
        const order = coffee;
        const node = profile.atNode;
        const coin = coinShop(node);
        if (order.step === 'coin') {
            return {
                title: 'ตู้กาแฟหยอดเหรียญ',
                rows: [
                    { text: `${thaiNumber(1)} หยอดเหรียญ ${thaiBaht(10)}`, detail: `ตู้นี้ต้องหยอดเหรียญก่อน แล้วค่อยเลือกเมนู เงินในกระเป๋า ${thaiBaht(profile.money)}` },
                    { text: `${thaiNumber(2)} ไม่อยากหยอดเหรียญ`, detail: 'กด Enter หรือ Escape เพื่อกลับไปทำงานต่อ' },
                ],
            };
        }
        if (order.step === 'drink') {
            const rows: MenuRow[] = COFFEE_DRINKS.map((drink, index) => ({
                text: `${thaiNumber(index + 1)} ${drink.name} ${coin ? '' : thaiBaht(drink.price)}`.trim(),
                key: drink.id,
                detail: coin ? `${drink.name} เลือกแล้วไปเลือกระดับความหวานต่อ` : `${drink.name} ราคา ${thaiBaht(drink.price)} เลือกแล้วไปเลือกระดับความหวานต่อ`,
            }));
            rows.push({ text: `${thaiNumber(rows.length + 1)} ออกจากการสั่ง`, detail: 'กด Enter หรือ Escape เพื่อกลับไปทำงานต่อ' });
            return { title: coin ? 'ตู้กาแฟ เลือกเมนู' : 'ร้านกาแฟ เลือกเมนู', rows };
        }
        if (order.step === 'sweet') {
            const drink = COFFEE_DRINKS.find((item) => item.id === order.drink);
            const rows: MenuRow[] = COFFEE_SWEETS.map((sweet, index) => ({
                text: `${thaiNumber(index + 1)} ${sweet.name}`,
                key: sweet.id,
                detail: `${sweet.name} ${sweet.line} ได้แรงเพิ่ม ${thaiNumber(sweet.energy)} จากสิบ และคลายกระหายได้ ${thaiNumber(sweet.thirst)} เปอร์เซ็นต์`,
            }));
            rows.push({ text: `${thaiNumber(rows.length + 1)} ย้อนกลับไปเลือกเมนู`, detail: 'กด Enter เพื่อกลับไปเลือกเครื่องดื่มใหม่' });
            return { title: `${drink ? drink.name : 'กาแฟ'} หวานแค่ไหน`, rows };
        }
        if (order.step === 'addon') {
            const addons = shopAddons(node);
            const rows: MenuRow[] = addons.map((addon, index) => ({
                text: `${thaiNumber(index + 1)} เพิ่ม${addon.name} ${coin ? '' : thaiBaht(addon.price)}`.trim(),
                key: addon.id,
                detail: `เพิ่ม${addon.name} แล้วไปยืนยันการสั่ง`,
            }));
            rows.push({ text: `${thaiNumber(rows.length + 1)} ไม่เพิ่มอะไร`, detail: 'กด Enter เพื่อไปยืนยันการสั่ง' });
            rows.push({ text: `${thaiNumber(rows.length + 1)} ย้อนกลับไปเลือกความหวาน`, detail: 'กด Enter เพื่อกลับไปเลือกระดับความหวาน' });
            return { title: 'เพิ่มอะไรอีกไหม', rows };
        }
        const drink = COFFEE_DRINKS.find((item) => item.id === order.drink);
        const sweet = COFFEE_SWEETS[order.sweet] || COFFEE_SWEETS[2];
        const addon = shopAddons(node).find((item) => item.id === order.addon);
        const total = coffeePriceOf(order, node, coin);
        return {
            title: 'ยืนยันการสั่งกาแฟ',
            rows: [
                {
                    text: `${thaiNumber(1)} ยืนยันสั่ง ${drink ? drink.name : 'กาแฟ'} ${sweet.name}${addon ? ` เพิ่ม${addon.name}` : ''} ${coin ? '' : thaiBaht(total)}`.trim(),
                    detail: `กด Enter เพื่อยืนยัน เครื่องจะชงแล้วได้กาแฟหนึ่งแก้ว ${sweet.line} เงินในกระเป๋า ${thaiBaht(profile.money)}`,
                },
                { text: `${thaiNumber(2)} เริ่มสั่งใหม่`, detail: 'กด Enter เพื่อเริ่มเลือกใหม่ตั้งแต่ต้น' },
                { text: `${thaiNumber(3)} ยกเลิก`, detail: 'กด Enter หรือ Escape เพื่อยกเลิก ไม่ซื้อ' },
            ],
        };
    }
    if (overlay === 'garage') {
        const rows: MenuRow[] = UPGRADES.map((upgrade, index) => {
            const level = levelOf(profile.upgrades, upgrade.id);
            return {
                text: `${thaiNumber(index + 1)} ${upgradeLine(upgrade, level)}`,
                key: upgrade.id,
                detail: `${upgrade.desc} ${level >= upgrade.levels.length ? 'อัปเกรดครบแล้ว' : `กด Enter เพื่อซื้ออัปเกรดนี้ เงินในกระเป๋า ${thaiBaht(profile.money)}`}`,
            };
        });
        rows.push({ text: `${thaiNumber(rows.length + 1)} ออกจากอู่`, detail: 'กด Enter หรือ Escape เพื่อออกจากอู่' });
        return { title: 'อู่รถ อัปเกรดรถคันเดิม', rows };
    }
    if (overlay === 'missions') {
        const list = missions;
        const rows: MenuRow[] = list.map((story, index) => ({
            key: story.id,
            text: `${thaiNumber(index + 1)} ${story.who} ${story.why}`.trim(),
            detail: `${story.goalLine} ${windowText(story.allowed)} มีเวลา ${thaiNumber(story.minutes)} นาที โบนัส ${thaiBaht(story.bonus)} กด Enter เพื่อรับงานนี้`,
        }));
        // บอกด้วยว่ามีงานอะไรที่ยังไม่เปิดตอนนี้ และเปิดกี่โมง ไม่งั้นงานที่ถูกกันเวลาจะหายไปเฉย ๆ
        const closed = closedMissions(isNight(profile.minutes), profile.minutes);
        if (closed.length) {
            rows.push({
                key: 'closed',
                text: `${thaiNumber(rows.length + 1)} งานที่ยังไม่เปิดตอนนี้`,
                detail: `${closed.map((item) => `${item.why} ${item.window}`).join(' ต่อไป ')} กด Enter เพื่อฟังอีกครั้ง`,
            });
        }
        rows.push({ text: `${thaiNumber(rows.length + 1)} ปิดรายการภารกิจ`, detail: 'กด Enter หรือ Escape เพื่อปิด' });
        return { title: 'ภารกิจที่รับได้ตอนนี้', rows };
    }
    if (overlay === 'park') {
        return {
            title: 'สวนสาธารณะ',
            rows: [
                { text: `${thaiNumber(1)} นั่งเล่นใต้ต้นไม้สักครู่`, detail: 'ฟื้นพลังงานขึ้น สิบห้า และเวลาในเกมเดินไปสิบห้านาที ได้ยินเสียงนกกับเสียงสวนรอบตัว' },
                { text: `${thaiNumber(2)} เดินกลับไปที่รถ`, detail: 'กด Enter หรือ Escape เพื่อกลับไปทำงานต่อ' },
            ],
        };
    }
    if (overlay === 'rest') {
        return {
            title: 'พักผ่อน',
            rows: [
                { text: `${thaiNumber(1)} นอนพักครึ่งชั่วโมง`, detail: 'ฟื้นพลังงานขึ้น สามสิบ และเวลาในเกมเดินไปครึ่งชั่วโมง' },
                { text: `${thaiNumber(2)} ไม่พัก`, detail: 'กด Enter หรือ Escape เพื่อกลับไปทำงานต่อ' },
            ],
        };
    }
    if (overlay === 'offer') {
        if (!pending) return null;
        if (pending.charter) {
            const options = priceOptions(pending.charter);
            const rows: MenuRow[] = options.map((price, index) => ({
                text: `${thaiNumber(index + 1)} ตั้งราคาเหมา ${thaiBaht(price)}`,
                detail: `${routeLabel(pending.charter as CharterRoute)} ราคานี้เป็นราคาที่ตกลงกันได้จริงตามตลาด กด Enter เพื่อรับงานที่ราคานี้`,
            }));
            rows.push({
                text: `${thaiNumber(rows.length + 1)} ไม่รับงานนี้`,
                detail: 'กด Enter หรือกด Escape เพื่อไม่รับงานเหมาคันนี้',
            });
            return { title: `มีคนจ้างเหมาไป${pending.charter.name}`, rows };
        }
        if (pending.story) {
            const story = pending.story;
            return {
                title: `${conditionLine(story)} ${story.who}`,
                rows: [
                    {
                        text: `${thaiNumber(1)} รับงานนี้ ไปรับ ${story.who} ที่ ${nodeName(pending.pickupNode)}${queuedBusy ? ' ยังรับไม่ได้ มีงานที่สองรออยู่' : ''}`,
                        detail: `${story.why} ${story.goalLine} เวลาที่ให้ ${thaiNumber(story.minutes)} นาที โบนัส ${thaiBaht(story.bonus)} กด Enter เพื่อรับงาน หรือ Escape เพื่อไม่รับ`,
                    },
                    {
                        text: `${thaiNumber(2)} ไม่รับงานนี้`,
                        detail: `${story.who} จะต้องหารถคันอื่น ${story.failLine}`,
                    },
                ],
            };
        }
        return {
            title: 'มีคนเรียก',
            rows: [
                {
                    text: `${thaiNumber(1)} ${pending.gov ? 'รับงานราชการ' : 'รับงานนี้'} ไปรับ ${pending.rider} ที่ ${nodeName(pending.pickupNode)}${queuedBusy ? ' ยังรับไม่ได้ มีงานที่สองรออยู่' : ''}`,
                    detail: pending.gov
                        ? `งานราชการ ได้ค่าตอบแทนพิเศษ ${thaiBaht(pending.bonus)} เพิ่มจากค่าโดยสารปกติ ปฏิเสธได้ แต่ถ้าปฏิเสธเกินสามครั้งจะโดนปรับ`
                        : `ผู้โดยสารรออยู่ที่ ${nodeName(pending.pickupNode)} ห่างจากคุณ ${thaiDistance(pending.pickupMeters)} ค่าโดยสารคิดตามมิเตอร์จริง กด Enter เพื่อรับ`,
                },
                {
                    text: `${thaiNumber(2)} ไม่รับงานนี้ รอคันต่อไป`,
                    detail: 'กด Enter หรือกด Escape เพื่อไม่รับงานนี้ แล้วรอคนเรียกคนใหม่',
                },
            ],
        };
    }
    if (overlay === 'inventory') {
        const rows: MenuRow[] = profile.bag.map((entry, index) => {
            const def = itemById(entry.id);
            const name = def ? def.name : entry.id;
            const use = def && def.usable ? 'ใช้ได้' : 'ดูอย่างเดียว';
            return {
                text: `${thaiNumber(index + 1)} ${name} ${thaiNumber(entry.qty)} ชิ้น ${use}`,
                key: entry.id,
                detail: def ? `${def.desc}${def.usable ? ' กด Enter เพื่อใช้ กด Space เพื่อฟังคำอธิบายอีกครั้ง' : ' กด Enter หรือ Space เพื่อฟังคำอธิบาย'}` : 'ไม่รู้จักของชิ้นนี้',
            };
        });
        if (!rows.length) rows.push({ text: `${thaiNumber(1)} กระเป๋าว่าง`, detail: 'ยังไม่มีของในกระเป๋า ขับไปที่ร้านค้าบนแผนที่แล้วกด Enter เพื่อซื้อ' });
        return { title: 'กระเป๋าของคุณ', rows };
    }
    if (overlay === 'qty') {
        const current = qty ?? { id: '', count: 0 };
        const def = itemById(current.id);
        const count = current.count;
        const total = def ? def.price * count : 0;
        return {
            title: def ? `ซื้อ ${def.name} กี่ชิ้น` : 'ซื้อกี่ชิ้น',
            rows: [
                {
                    key: 'ok',
                    text: `${thaiNumber(1)} ยืนยันซื้อ ${count > 0 ? `${thaiNumber(count)} ชิ้น` : 'ยังไม่ได้พิมพ์จำนวน'} ราคา ${thaiBaht(total)}`,
                    detail: count > 0
                        ? `พิมพ์ตัวเลขเพื่อเปลี่ยนจำนวน กด Enter เพื่อซื้อ ${def ? def.name : ''} ${thaiNumber(count)} ชิ้น จ่าย ${thaiBaht(total)} กด Escape เพื่อยกเลิก`
                        : 'ยังไม่ได้พิมพ์จำนวน พิมพ์ตัวเลขก่อน กด Escape เพื่อยกเลิก',
                },
                { key: 'cancel', text: `${thaiNumber(2)} ยกเลิก`, detail: 'กด Enter หรือ Escape เพื่อยกเลิก ไม่ซื้อ' },
            ],
        };
    }
    if (overlay === 'shop') {
        const rows: MenuRow[] = shopItems().map((def, index) => ({
            text: `${thaiNumber(index + 1)} ${def.name} ราคา ${thaiBaht(def.price)}`,
            key: def.id,
            detail: `${def.desc} เงินในกระเป๋าคุณ ${thaiBaht(profile.money)} กด Enter เพื่อซื้อ กด Space เพื่อฟังคำอธิบาย`,
        }));
        return { title: 'ร้านค้า', rows };
    }
    if (overlay === 'fare') {
        const car = carOf(profile);
        const flag = flagFallFor(car.body);
        return {
            title: 'ตั้งค่าโดยสาร',
            rows: [
                {
                    text: `${thaiNumber(1)} ${profile.meterOn ? 'ปิดมิเตอร์' : 'เปิดมิเตอร์'}`,
                    detail: `ตอนนี้${profile.meterOn ? 'มิเตอร์เปิดอยู่' : 'มิเตอร์ปิดอยู่'} กด Enter เพื่อสลับ กด M ก็สลับได้เหมือนกัน`,
                },
                {
                    text: `${thaiNumber(2)} อัตราเริ่มต้น ${thaiBaht(flag)}`,
                    detail: `รถ${car.name} เงินตกเริ่มต้น ${thaiBaht(flag)} ตามประกาศกระทรวงคมนาคม ใช้กับรถประเภทนี้`,
                },
                {
                    text: `${thaiNumber(3)} ค่าบริการเรียกผ่านศูนย์ ${thaiBaht(DISPATCH_SURCHARGE)}`,
                    detail: 'งานที่เรียกผ่านศูนย์หรือแอป คิดเพิ่มอีก ยี่สิบ บาท ตามประกาศเดียวกัน',
                },
                {
                    text: `${thaiNumber(4)} ค่าอยู่กับที่ นาทีละ ${thaiBaht(3)}`,
                    detail: 'ตอนรถวิ่งช้ากว่าหกกิโลเมตรต่อชั่วโมง คิดนาทีละ สาม บาท เศษนาทีไม่คิด',
                },
            ],
        };
    }
    if (overlay === 'gps') {
        const rows: MenuRow[] = gpsRows(drive, trip ? nodeName(trip.target) : 'ที่หมาย').map((row, index) => ({
            text: `${thaiNumber(index + 1)} ${row.text}`,
            detail: row.detail,
        }));
        return { title: 'จีพีเอส เส้นทางข้างหน้า', rows };
    }
    return null;
}

export function App() {
    const [raw, setRaw, savedState] = useLocalState(SAVE_KEY, '');
    const [profile, setProfile] = useState<Profile>(() => newProfile(randomSpawn()));
    const [phase, setPhase] = useState<'home' | 'drive'>('home');
    const [mode, setMode] = useState<VoiceMode>('sr');
    const [hasSave, setHasSave] = useState(false);
    const [nameDraft, setNameDraft] = useState('');
    const [account, setAccount] = useState<AccountRef | null>(null);
    const [nickDraft, setNickDraft] = useState('');
    const [loginDraft, setLoginDraft] = useState('');
    const [passDraft, setPassDraft] = useState('');
    const [authLine, setAuthLine] = useState('');
    const [isAdmin, setIsAdmin] = useState(false);
    const [adminLine, setAdminLine] = useState('');
    const [adminText, setAdminText] = useState('');
    const [overlay, setOverlay] = useState<Overlay>(null);
    const [sel, setSel] = useState(0);
    const [paused, setPaused] = useState(false);
    const [auto, setAuto] = useState(false);
    const [job, setJob] = useState<Job | null>(null);
    const [queued, setQueued] = useState<Job | null>(null);
    const [offer, setOffer] = useState<Job | null>(null);
    const [trip, setTrip] = useState<Trip | null>(null);
    const [logLines, setLogLines] = useState<string[]>([]);
    const [live, setLive] = useState<{ slot: 0 | 1; text: string }>({ slot: 0, text: '' });
    const [polite, setPolite] = useState('');
    const [, setUi] = useState(0);

    const starterTimerRef = useRef<number | null>(null);
    const appRef = useRef<HTMLDivElement | null>(null);
    const fileRef = useRef<HTMLInputElement | null>(null);
    // เซฟทั้งหมดผ่านที่เก็บเดียว อีกวันสลับไปคลาวด์ได้โดยไม่ต้องแก้เกม
    // ที่เก็บจริงตอนนี้คือที่เก็บของหน้าเว็บ (ไม่ใช่ localStorage เพราะกรอบของหน้านี้บล็อกไว้)
    const hostRef = useRef<{ readText: () => string | null; writeText: (text: string) => void }>({ readText: () => null, writeText: () => { /* ยังไม่พร้อม */ } });
    const storeRef = useRef(createSaveStorage({ readText: () => hostRef.current.readText(), writeText: (text) => hostRef.current.writeText(text) }));
    // บัญชีและเซฟของแต่ละบัญชี ผ่านที่เก็บเดียว สลับไปคลาวด์ได้โดยไม่ต้องแก้เกม
    const accountRef = useRef<AccountRef | null>(null);
    const sessionRef = useRef<CloudSession | null>(null);
    const saveTimerRef = useRef<number | null>(null);
    const saveChainRef = useRef<Promise<void>>(Promise.resolve());
    const saveWarnedRef = useRef(false);
    const adminRef = useRef(false);
    const lastBroadcastRef = useRef('');
    const pollRef = useRef<number | null>(null);
    const loadedRef = useRef(false);
    const arriveCbRef = useRef<() => void>(() => {});
    const lastAmbienceSpeed = useRef(0);
    const lastPickRef = useRef(0);
    const backRef = useRef<Overlay>(null);
    const pickupLeftRef = useRef(0);
    const pendingBoardRef = useRef(false);
    const handbrakeWarnRef = useRef(0);
    const clockAccRef = useRef(0);
    const nightRef = useRef(false);
    const revWarnRef = useRef(0);
    const boardPassengerRef = useRef<() => void>(() => {});
    const queuedRef = useRef<Job | null>(null);
    const offerRef = useRef<Job | null>(null);
    const queuedLeftRef = useRef(0);
    const smoothRef = useRef(3);
    const pickupWarnRef = useRef(0);
    const lateWarnRef = useRef(false);
    const expireRef = useRef<() => void>(() => {});
    const lastBillRef = useRef<{ fare: number; total: number; tip: number; stars: number; onTime: boolean; line: string } | null>(null);

    // ตัวแปรอ้างอิงที่ใช้ทั้งเกม (กู้คืนหลังการแก้ไฟล์)

    const arrivedRef = useRef<any>(null);
    const autoRef = useRef<any>(null);
    const autoWantedRef = useRef<any>(null);
    const driveRef = useRef<any>(null);
    const elapsedRef = useRef<any>(null);
    const fuelAccRef = useRef<any>(null);
    const fuelTickRef = useRef<any>(null);
    const fuelWarnRef = useRef<any>(null);
    const jobRef = useRef<Job | null>(null);
    const missionLockedRef = useRef<any>(null);
    const openedAtRef = useRef<any>(null);
    const overlayRef = useRef<Overlay>(null);
    const pausedRef = useRef<any>(null);
    const phaseRef = useRef<'home' | 'drive'>(phase);
    const profileRef = useRef<Profile>(profile);
    const rowsRef = useRef<MenuRow[]>([]);
    const selRef = useRef<any>(null);
    const slowRef = useRef<any>(null);
    const timersRef = useRef<number[]>([]);
    const tripRef = useRef<Trip | null>(null);
    const viewRef = useRef<number[] | null>(null);

    hostRef.current.readText = () => raw || null;
    hostRef.current.writeText = (text: string) => setRaw(text);
    profileRef.current = profile;
    phaseRef.current = phase;
    overlayRef.current = overlay;
    selRef.current = sel;
    pausedRef.current = paused;
    autoRef.current = auto;
    jobRef.current = job;
    queuedRef.current = queued;
    offerRef.current = offer;
    tripRef.current = trip;

    const later = useCallback((fn: () => void, ms: number) => {
        const id = window.setTimeout(fn, ms);
        timersRef.current.push(id);
        return id;
    }, []);

    useEffect(() => () => { timersRef.current.forEach((id) => window.clearTimeout(id)); }, []);

    // ถ้าปิดแท็บหรือสลับแอป ให้เขียนเซฟที่ค้างอยู่ลงเครื่องทันที
    useEffect(() => {
        const flush = () => { try { storeRef.current.flush(); } catch { /* ไม่เป็นไร */ } };
        window.addEventListener('beforeunload', flush);
        window.addEventListener('pagehide', flush);
        document.addEventListener('visibilitychange', flush);
        return () => {
            window.removeEventListener('beforeunload', flush);
            window.removeEventListener('pagehide', flush);
            document.removeEventListener('visibilitychange', flush);
        };
    }, []);

    const resumeRef = useRef<any>(null);
    const checkpointAtRef = useRef(0);
    const capture = (next: Profile) => {
        if (phaseRef.current === 'home' && resumeRef.current) return toRecord({ ...next, resume: resumeRef.current } as Profile);
        const drive = driveRef.current;
        const frame = drive ? Object.fromEntries(Object.entries(drive).filter(([key, value]) => key !== 'ev' && typeof value !== 'function')) : null;
        return toRecord({ ...next, resume: { trip: tripRef.current, job: jobRef.current, queued: queuedRef.current, drive: frame,
            elapsed: elapsedRef.current, clock: clockAccRef.current, pickup: pickupLeftRef.current, pendingBoard: pendingBoardRef.current,
            queuedLeft: queuedLeftRef.current, slow: slowRef.current, smooth: smoothRef.current, fuelAcc: fuelAccRef.current, fuelTick: fuelTickRef.current } } as Profile);
    };
    const settlementKey = (uid: string) => SAVE_KEY + ':settled:' + uid;
    const save = useCallback((next: Profile, immediate = false, settlement = false) => {
        // เขียนเซฟขึ้นคลาวด์แบบหน่วง ถ้าล้มเหลวเซฟในหน่วยความจำยังอยู่ครบและพูดให้รู้
        const session = sessionRef.current;
        if (!session) return;
        const record = JSON.parse(JSON.stringify(capture(next)));
        if (settlement) {
            try { localStorage.setItem(settlementKey(session.uid), JSON.stringify(record)); } catch { /* ยังลองบันทึกคลาวด์ต่อ */ }
            document.documentElement.dataset.settlementSave = 'pending';
        }
        if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
        const enqueue = () => {
            saveTimerRef.current = null;
            const write = async () => {
                const currentSession = sessionRef.current;
                if (!currentSession || currentSession.uid !== session.uid) return;
                const result = await cloudWriteSave(currentSession, record);
                if (result.ok) {
                    if (settlement) {
                        try {
                            const pending = JSON.parse(localStorage.getItem(settlementKey(session.uid)) || 'null');
                            if (pending?.savedAt === record.savedAt) localStorage.removeItem(settlementKey(session.uid));
                        } catch { /* การเขียนคลาวด์สำเร็จแล้ว */ }
                        document.documentElement.dataset.settlementSave = 'ok';
                        voice.say('บันทึกผลเที่ยวขึ้นคลาวด์แล้ว', true);
                    }
                    saveWarnedRef.current = false;
                    if (typeof document !== 'undefined') document.documentElement.dataset.cloudSave = 'ok';
                    return;
                }
                if (typeof document !== 'undefined') {
                    document.documentElement.dataset.cloudSave = 'fail';
                    document.documentElement.dataset.saveError = result.error;
                }
                if (settlement) document.documentElement.dataset.settlementSave = 'fail';
                if (!saveWarnedRef.current) {
                    saveWarnedRef.current = true;
                    voice.say(`บันทึกขึ้นคลาวด์ไม่สำเร็จ ${cloudErrorLine(result.error)} เกมยังเล่นต่อได้ แต่เซฟล่าสุดยังไม่ขึ้นคลาวด์`, true);
                }
            };
            saveChainRef.current = saveChainRef.current.then(write, write);
        };
        if (immediate) enqueue();
        else saveTimerRef.current = window.setTimeout(enqueue, 800);
    }, []);

    const commit = useCallback((next: Profile) => {
        profileRef.current = next;
        setProfile(next);
        save(next);
    }, [save]);

    useEffect(() => {
        if (!savedState.ready || loadedRef.current) return;
        loadedRef.current = true;
        if (!raw) {
            setHasSave(false);
            return;
        }
        try {
            const result = applySave(raw);
            const merged = result.record ? result.record.profile : null;
            if (merged) {
                if (typeof document !== 'undefined') {
                    document.documentElement.dataset.saveSchema = String(result.fromSchema);
                    document.documentElement.dataset.saveMigrated = result.migrated ? 'yes' : 'no';
                }
                resumeRef.current = (merged as any).resume ?? null;
                profileRef.current = merged;
                setProfile(merged);
                setNameDraft(merged.driverName || '');
                setHasSave(true);
            }
        } catch {
            setHasSave(false);
        }
    }, [savedState.ready, raw]);

    useEffect(() => {
        // จังหวะเดียวที่ปลดล็อกเสียง: ทุกการกดหรือพิมพ์จะปลุกทั้งเสียงเกมและเสียงบรรยากาศ
        try { audio.audioKeepAlive(); } catch { /* ไม่เป็นไร */ }
        const wake = () => { try { ambience.ambienceWake(); } catch { /* ไม่เป็นไร */ } };
        for (const name of ['pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(name, wake, { capture: true, passive: true });
        voice.initVoice();
        voice.configure({
            live: (text, urgent) => {
                try { ambience.duck(2.4); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
                if (urgent) setLive((prev) => ({ slot: prev.slot === 0 ? 1 : 0, text }));
                else setPolite(text);
            },
            log: (text) => setLogLines((prev) => [text, ...prev].slice(0, 40)),
        });
    }, []);

    const makeEv = () => ({
        speak: (text: string, urgent?: boolean) => voice.say(text, !!urgent),
        indicator: () => audio.indicator(),
        tick: (u: number) => audio.tick(u),
        horn: (pan: number) => audio.horn(pan),
        traffic: (pan: number) => audio.traffic(pan),
        light: (state: string) => audio.light(state),
        screech: () => audio.screech(),
        drowsyPulse: () => audio.drowsyPulse(),
        penalty: (amount: number) => {
            smoothRef.current = Math.max(0, smoothRef.current - 1);
            const current = profileRef.current;
            commit({ ...current, money: Math.max(0, current.money - amount) });
        },
        arrive: () => { arrivedRef.current = true; },
        fuelNote: () => `น้ำมันเหลือ ${thaiNumber(Math.round(profileRef.current.fuel))} เปอร์เซ็นต์`,
        reroute: (from: string, to: string) => route(from, to),
    });

    const startTrip = (legs: any[], kind: 'pickup' | 'drop' | 'coffee' | 'self', targetNode: string, charter = false) => {
        try { ambience.setZoneBed(null); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
        poseOverrideRef.current = null;
        const current = profileRef.current;
        if (!carOf(current).noDoors) {
            try { audio.doorMove(true, 'right'); later(() => audio.doorMove(false, 'right'), 700); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
        }
        const drive = new Drive(legs, makeEv(), Math.round(maxSpeed(current) * (current.rain ? 0.75 : 1)));
        drive.fuelNote = () => `น้ำมันเหลือ ${thaiNumber(Math.round(profileRef.current.fuel))} เปอร์เซ็นต์`;
        drive.handbrake = current.handbrake;
        drive.gear = current.gear;
        drive.night = isNight(current.minutes);
        if (current.drowsy) drive.setDrowsy(true);
        const passenger = kind === 'drop' && jobRef.current ? jobRef.current.rider : null;
        drive.setContext(passenger, nodeName(targetNode));
        driveRef.current = drive;
        elapsedRef.current = 0;
        slowRef.current = 0;
        smoothRef.current = 3;
        fuelAccRef.current = 0;
        fuelTickRef.current = 0;
        const meters = routeMeters(legs);
        const next: Trip = { kind, target: targetNode, par: Math.round(meters / 9 + 20), meters, charter, legs };
        tripRef.current = next;
        setTrip(next);
        overlayRef.current = null;
        setOverlay(null);
        setSel(0);
        pausedRef.current = false;
        setPaused(false);
        setUi((n) => n + 1);
        save(profileRef.current, true);
    };

    const openOffer = (next: Job, line: string) => {
        audio.newJob();
        offerRef.current = next;
        setOffer(next);
        audio.newJob();
        openedAtRef.current = performance.now();
        overlayRef.current = 'offer';
        setOverlay('offer');
        setSel(0);
        setUi((n) => n + 1);
        voice.say(line, true);
    };

    const expirePickup = () => {
        const currentJob = jobRef.current;
        if (!currentJob) return;
        voice.say(`ผู้โดยสาร ${currentJob.rider} ยกเลิกงานแล้ว รอนานเกินไป เสียหนึ่งดาว`, true);
        const current = profileRef.current;
        commit({ ...current, stars: Math.max(0, current.stars - 1) });
        jobRef.current = null;
        setJob(null);
        driveRef.current = null;
        tripRef.current = null;
        setTrip(null);
        pickupLeftRef.current = 0;
        save(profileRef.current, true);
        later(() => openMenu('app'), 2000);
    };

    const goCoffee = () => {
        const current = profileRef.current;
        const shop = nearestCoffee(current.atNode);
        if (!shop.legs.length) {
            voice.say('ไม่พบร้านกาแฟใกล้ ๆ ไปต่อตามเส้นทางเดิม', true);
            return;
        }
        voice.say(`กำลังไปร้านกาแฟที่${nodeName(shop.node)} ไกล ${thaiDistance(shop.meters)}`, true);
        startTrip(shop.legs, 'coffee', shop.node);
    };


    // ขั้นตอนสั่งกาแฟ ชนิดเครื่องดื่ม ความหวาน ของเพิ่ม แล้วยืนยัน
    type CoffeeStep = 'coin' | 'drink' | 'sweet' | 'addon' | 'confirm';
    const coffeeRef = useRef<{ step: CoffeeStep; drink: string; sweet: number; addon: string; paid: boolean }>({
        step: 'drink',
        drink: '',
        sweet: 2,
        addon: '',
        paid: false,
    });
    const missionListRef = useRef<any[]>([]);
    const [missionState, setMissionState] = useState<any[]>([]);
    const openMissions = () => {
        const current = profileRef.current;
        const list: any[] = [];
        const seen: string[] = [];
        for (let i = 0; i < 3; i += 1) {
            const story = generateMission(current.level, (current.storyHistory || []).concat(seen), isNight(current.minutes), current.minutes, carOf(current).seats);
            if (story && seen.indexOf(story.id) < 0) {
                seen.push(story.id);
                list.push(story);
            }
        }
        missionListRef.current = list;
        setMissionState(list);
        openMenu('missions');
        voice.say(list.length
            ? `มีภารกิจให้รับ ${thaiNumber(list.length)} งาน เลือกด้วยตัวเลข หรือกด Enter ที่รายการแรก`
            : 'ตอนนี้ยังไม่มีภารกิจใหม่ ลองใหม่ภายหลัง', true);
    };

    const [coffeeState, setCoffeeState] = useState(coffeeRef.current);
    const setCoffee = (next: { step: CoffeeStep; drink: string; sweet: number; addon: string; paid: boolean }) => {
        coffeeRef.current = next;
        setCoffeeState(next);
    };

    const resetCoffee = () => {
        const node = profileRef.current.atNode;
        setCoffee({
            step: coinCoffee(node) ? 'coin' : 'drink',
            drink: '',
            sweet: 2,
            addon: '',
            paid: false,
        });
    };

    const coffeePrice = () => {
        const node = profileRef.current.atNode;
        return coffeePriceOf(coffeeRef.current, node, coinCoffee(node));
    };

    const brewCoffee = () => {
        const current = profileRef.current;
        const order = coffeeRef.current;
        const drink = COFFEE_DRINKS.find((item) => item.id === order.drink) || COFFEE_DRINKS[0];
        const sweet = COFFEE_SWEETS[order.sweet] || COFFEE_SWEETS[2];
        const addon = shopAddons(current.atNode).find((item) => item.id === order.addon);
        const price = coffeePrice();
        if (current.money < price) {
            voice.say(`เงินไม่พอ ${drink.name} ราคา ${thaiBaht(price)} มีอยู่ ${thaiBaht(current.money)}`, true);
            audio.menuEdge();
            return;
        }
        const bag = current.bag.map((item) => ({ ...item }));
        const found = bag.find((item) => item.id === 'coffee');
        if (found) found.qty += 1;
        else bag.push({ id: 'coffee', qty: 1 });
        const woke = Math.random() < sweet.wake;
        const next: Profile = {
            ...current,
            money: current.money - price,
            bag,
            drowsy: woke ? false : current.drowsy,
            energy: Math.min(100, current.energy + sweet.energy),
            thirst: Math.min(100, current.thirst + sweet.thirst),
        };
        commit(next);
        if (woke && driveRef.current) driveRef.current.setDrowsy(false);
        const extraLine = addon ? ` เพิ่ม${addon.name}` : '';
        const said = `ได้ ${drink.name} ${sweet.name}${extraLine} หนึ่งแก้ว `
            + (woke ? 'ดื่มแล้วหายง่วง ' : 'ดื่มแล้วยังไม่หายง่วงเต็มที่ เพราะหวานมาก ')
            + `ได้แรงเพิ่ม ${thaiNumber(sweet.energy)} คลายกระหาย ${thaiNumber(sweet.thirst)} เปอร์เซ็นต์ เหลือเงิน ${thaiBaht(next.money)}`;
        later(() => {
            audio.coffeeMachine();
            later(() => audio.vendingCan(), 700);
            if (!order.paid) audio.purchase();
            voice.say(said, true);
        }, 1100);
        resetCoffee();
        setUi((n) => n + 1);
    };

    const buyUpgrade = (id: string) => {
        const current = profileRef.current;
        const upgrade = UPGRADES.find((item) => item.id === id);
        if (!upgrade) return;
        const level = levelOf(current.upgrades, upgrade.id);
        if (level >= upgrade.levels.length) {
            voice.say(`${upgrade.name} อัปเกรดครบทุกขั้นแล้ว`, true);
            return;
        }
        const price = upgrade.levels[level].price;
        if (current.money < price) {
            voice.say(`เงินไม่พอ ${upgrade.name} ราคา ${thaiBaht(price)} มีอยู่ ${thaiBaht(current.money)}`, true);
            audio.menuEdge();
            return;
        }
        const next: Profile = {
            ...current,
            money: current.money - price,
            upgrades: { ...current.upgrades, [upgrade.id]: level + 1 },
        };
        commit(next);
        audio.purchase();
        voice.say(`อัปเกรด ${upgrade.name} เป็นระดับ ${thaiNumber(level + 1)} แล้ว ${upgrade.levels[level].effect} เหลือเงิน ${thaiBaht(next.money)}`, true);
        setUi((n) => n + 1);
    };

    const takeRest = () => {
        const current = profileRef.current;
        const next: Profile = {
            ...current,
            energy: Math.min(100, current.energy + 30),
            minutes: current.minutes + 30,
            drowsy: false,
        };
        commit(next);
        if (driveRef.current) driveRef.current.setDrowsy(false);
        voice.say(`นอนพักครึ่งชั่วโมงแล้ว ตอนนี้ ${thaiClock(next.minutes)} พลังงานเพิ่มขึ้น`, true);
        closeMenu();
    };

    // น้ำมันตอบเป็นคำพูดได้ทุกเมื่อ ไม่ต้องรอให้ดูมาตรวัด
    const fuelReport = () => {
        const p = profileRef.current;
        const perKm = 0.8;
        const range = Math.max(0, Math.round(p.fuel / perKm));
        const left = Math.round(p.fuel);
        const warn = left <= 5 ? ' น้ำมันใกล้หมดแล้ว หาปั๊มด่วน' : left <= 15 ? ' ควรหาปั๊มน้ำมันแล้ว' : '';
        voice.say(`น้ำมันเหลือ ${thaiNumber(left)} เปอร์เซ็นต์ วิ่งได้อีกประมาณ ${thaiNumber(range)} กิโลเมตร${warn}`, true);
    };

    const readLocation = () => {
        const drive = driveRef.current;
        const trip = tripRef.current;
        const job = jobRef.current;
        const leg = drive?.current;
        const place = drive && trip
            ? drive.arrived ? 'ถึง' + (trip.charter ? trip.target : nodeName(trip.target))
                : 'กำลังวิ่งบน' + (leg?.road || 'ถนนที่ไม่ทราบชื่อ') + (leg?.junction ? ' มุ่งหน้าไปทาง' + leg.junction : '')
            : 'อยู่ที่' + nodeName(profileRef.current.atNode);
        const steps = [place];
        if (job && trip?.kind === 'pickup' && !job.dropNode) {
            steps.push('ไปรับ' + job.rider + 'ที่' + nodeName(job.pickupNode), 'ยังไม่ทราบปลายทางจนกว่าผู้โดยสารจะขึ้นรถ');
        } else if (job?.dropNode) {
            steps.push('ไปส่ง' + job.rider + 'ที่' + (job.charter?.name || nodeName(job.dropNode)));
        } else if (trip && !drive?.arrived) {
            steps.push('กำลังไป' + nodeName(trip.target));
        }
        if (drive && !drive.arrived) steps.push('เหลือ ' + thaiDistance(drive.totalLeft));
        voice.say(steps.join(' '), true);
    };

    const readStatus = () => {
        const drive = driveRef.current;
        if (drive) { drive.status(); return; }
        const p = profileRef.current;
        voice.say(`สถานะรถ ${isNight(p.minutes) ? 'ตอนนี้กลางคืน ขับระวัง มองเห็นช้ากว่ากลางวัน' : 'ตอนนี้กลางวัน'} เกียร์${p.gear === 'D' ? 'ขับ' : p.gear === 'N' ? 'ว่าง' : 'ถอย'} ระดับเสียง ${thaiNumber(Math.round(p.volume * 10))} จากสิบ ${p.onDuty ? 'ออนดิวตี้' : 'ออฟดิ้วตี้'} น้ำมันเหลือ ${thaiNumber(Math.round(p.fuel))} เปอร์เซ็นต์ ${isBike() ? '' : `ประตู${p.doorsLocked ? 'ล็อกอยู่' : 'ปลดล็อกแล้ว'} `}${p.handbrake ? 'เบรกมือขึ้นอยู่' : 'เบรกมือลงแล้ว'} ${isBike() ? '' : (p.seatbelt ? 'คาดเข็มขัดแล้ว ' : 'ยังไม่คาดเข็มขัด ')}เงิน ${thaiBaht(p.money)} เวลา ${thaiClock(p.minutes)} ความไว้ใจ ${thaiNumber(p.trust)} จากหนึ่งร้อย`, true);
    };

    const unlockDoors = () => {
        const current = profileRef.current;
        if (!current.doorsLocked) {
            voice.say('ประตูปลดล็อกอยู่แล้ว', true);
            return;
        }
        commit({ ...current, doorsLocked: false });
        audio.doorLock(false);
        voice.say('ปลดล็อกประตูแล้ว ผู้โดยสารขึ้นรถได้', true);
        if (pendingBoardRef.current) {
            pendingBoardRef.current = false;
            later(() => boardPassengerRef.current(), 900);
        }
    };

    // มอเตอร์ไซค์ไม่มีประตู ไม่มีเข็มขัด และไม่มีแอร์ ระบบพวกนี้ต้องข้ามไปเลย
    const isBike = () => {
        try { return !!carOf(profileRef.current).noDoors; } catch { return false; }
    };

    const lockDoors = () => {
        if (isBike()) return;
        const current = profileRef.current;
        if (current.doorsLocked) {
            voice.say('ประตูล็อกอยู่แล้ว', true);
            return;
        }
        commit({ ...current, doorsLocked: true });
        audio.doorLock(true);
        voice.say('ล็อกประตูแล้ว', true);
    };

    const toggleSeatbelt = () => {
        if (isBike()) return;
        const current = profileRef.current;
        const next = !current.seatbelt;
        commit({ ...current, seatbelt: next });
        audio.seatbelt();
        voice.say(next ? 'คาดเข็มขัดนิรภัยแล้ว ปลอดภัยขึ้น' : 'ปลดเข็มขัดแล้ว ยังไม่คาดเข็มขัด', true);
    };

    const setHandbrake = (up: boolean, quiet = false) => {
        const current = profileRef.current;
        if (current.handbrake === up) return;
        commit({ ...current, handbrake: up });
        const drive = driveRef.current;
        if (drive) drive.handbrake = up;
        audio.handbrake(up);
        if (!quiet) voice.say(up ? 'ดึงเบรกมือขึ้นแล้ว รถจะไม่วิ่งจนกว่าจะปลด' : 'ปลดเบรกมือลงแล้ว รถวิ่งได้', true);
    };

    const toggleHandbrake = () => {
        setHandbrake(!profileRef.current.handbrake);
    };

    const toggleDoors = () => {
        if (isBike()) return;
        if (profileRef.current.doorsLocked) unlockDoors();
        else lockDoors();
    };

    const honk = () => {
        try { audio.horn(0); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
    };

    const openPoi = (poi: Poi) => {
        const hour = Math.floor((profileRef.current.minutes % 1440) / 60);
        if (poi.kind === 'store' && (hour >= 23 || hour < 5)) {
            voice.say(`ร้านปิดแล้ว ตอนนี้${thaiClock(profileRef.current.minutes)} ต้องรอถึงห้าโมงเช้า หรือไปปั๊มกับที่พักที่ยังเปิด`, true);
            return;
        }
        if (poi.kind === 'store') openMenu('shop');
        else if (poi.kind === 'garage') openMenu('garage');
        else if (poi.kind === 'rest') openMenu('rest');
        else if (poi.kind === 'park') openMenu('park');
        else if (poi.kind === 'showroom') openMenu('showroom');
        else if (poi.kind === 'fuel') openMenu('fuel');
        else openMenu('coffee');
    };

    const setGear = (gear: 'R' | 'N' | 'D') => {
        const current = profileRef.current;
        commit({ ...current, gear });
        const drive = driveRef.current;
        if (drive) drive.gear = gear;
        audio.gearShift();
        if (gear === 'R') audio.reverseBeep();
        const label = gear === 'R' ? 'เกียร์ถอย ขึ้นลูกศรเพื่อถอยหลัง' : gear === 'N' ? 'เกียร์ว่าง เร่งได้แต่รถไม่วิ่ง' : 'เกียร์ขับ ขึ้นลูกศรเพื่อไปข้างหน้า';
        voice.say(label, true);
    };

    const shiftGear = (dir: number) => {
        const order: ('R' | 'N' | 'D')[] = ['R', 'N', 'D'];
        const at = order.indexOf(profileRef.current.gear);
        const next = order[Math.max(0, Math.min(2, at + dir))];
        if (next === profileRef.current.gear) {
            voice.say(next === 'D' ? 'เกียร์ขับอยู่แล้ว' : 'เกียร์ถอยอยู่แล้ว', true);
            return;
        }
        setGear(next);
    };

    const changeVolume = (dir: number) => {
        const current = profileRef.current;
        const next = Math.max(0, Math.min(1, Math.round((current.volume + dir * 0.1) * 10) / 10));
        commit({ ...current, volume: next });
        try { audio.setVolume(next); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
        voice.say(`ระดับเสียง ${thaiNumber(Math.round(next * 10))} จากสิบ`, true);
    };

    const jumpClock = (hour: number) => {
        const current = profileRef.current;
        const base = Math.floor(current.minutes / 1440) * 1440;
        commit({ ...current, minutes: base + hour * 60 });
        voice.say(`ย้ายเวลาไป ${thaiClock(base + hour * 60)} แล้ว นี่เป็นปุ่มสำหรับทดสอบ`, true);
        closeMenu();
    };

    const jumpPlace = (node: string) => {
        const target = BY_ID.get(node);
        if (!target) return;
        jobRef.current = null;
        setJob(null);
        queuedRef.current = null;
        setQueued(null);
        offerRef.current = null;
        setOffer(null);
        driveRef.current = null;
        tripRef.current = null;
        setTrip(null);
        pickupLeftRef.current = 0;
        commit({ ...profileRef.current, atNode: node });
        overlayRef.current = null;
        setOverlay(null);
        setSel(0);
        ambience.updatePose(target.lat, target.lon, 0);
        voice.say(`ย้ายรถไปที่ ${target.name} แล้ว นี่เป็นปุ่มสำหรับทดสอบ`, true);
    };

    // ปุ่มทดสอบ เริ่มเหมาคันไปหาดบางแสนทันที ไม่ต้องรอข้อเสนอสุ่ม
    const jumpCharter = (routeId: string) => {
        const route = CHARTER_ROUTES.find((item) => item.id === routeId);
        if (!route) return;
        const price = priceOptions(route)[0] ?? 0;
        const job: Job = {
            story: null,
            deadline: 0,
            rider: RIDERS[0],
            riders: 1,
            pickupNode: profileRef.current.atNode,
            pickupMeters: 0,
            pickupLegs: [],
            dropNode: route.id,
            dropMeters: Math.round(route.km * 1000),
            dropLegs: charterLegs(route),
            pref: pickPref().id,
            charter: route,
            price,
            gov: false,
            bonus: 0,
        };
        jobRef.current = job;
        setJob(job);
        offerRef.current = null;
        setOffer(null);
        overlayRef.current = null;
        setOverlay(null);
        setSel(0);
        startTrip(charterLegs(route), 'drop', route.name, true);
        voice.say(`ทดสอบ เริ่มเหมาคันไป${route.name} ที่ราคา ${thaiBaht(price)}`, true);
    };

    // ปุ่มทดสอบ กระโดดไปถึงที่หมายของเที่ยวที่วิ่งอยู่เลย
    const jumpArrive = () => {
        const d = driveRef.current;
        if (!d) {
            voice.say('ยังไม่มีเที่ยววิ่งอยู่ ปุ่มทดสอบนี้ใช้ตอนกำลังขับ', true);
            return;
        }
        const legs = d.legs || [];
        if (!legs.length) {
            voice.say('เที่ยวนี้ไม่มีเส้นทาง', true);
            return;
        }
        d.leg = legs.length - 1;
        // ตั้งให้เลยปลายทางไปเลย รอบถัดไปเกมจะถือว่าถึงที่หมายทันที
        d.along = legs[legs.length - 1].meters + 2;
        voice.say('ทดสอบ กระโดดไปถึงที่หมายเลย', true);
    };

    // ปุ่มทดสอบ ย้ายไปยืนในโซนร้านอาหารของสนามบินดอนเมือง
    const jumpFoodZone = () => {
        const airport = BY_ID.get('donmueang');
        if (!airport) return;
        poseOverrideRef.current = { lat: airport.lat + 0.0012, lon: airport.lon + 0.0016 };
        jumpPlace('donmueang');
        const spot = poseOverrideRef.current;
        ambience.updatePose(spot.lat, spot.lon, 0);
        voice.say('ทดสอบ ย้ายไปยืนในโซนร้านอาหารสนามบินดอนเมืองแล้ว', true);
    };

    const toggleDuty = () => {
        const current = profileRef.current;
        const next = !current.onDuty;
        commit({ ...current, onDuty: next });
        if (!next) {
            voice.say('ออฟดิวตี้แล้ว จะไม่มีงานเข้ามา ขับไปเติมน้ำมัน เข้าอู่ หรือขับเล่นได้เลย กด Enter ที่แอปเพื่อกลับมารับงาน', true);
        } else {
            voice.say('ออนดิวตี้แล้ว งานจะเข้ามาเหมือนเดิม', true);
        }
        later(() => openMenu('app'), 900);
    };

    const resumeJob = () => {
        const currentJob = jobRef.current;
        if (!currentJob || !currentJob.dropNode) {
            voice.say('ยังไม่มีผู้โดยสารในรถ', true);
            closeMenu();
            return;
        }
        const legs = route(profileRef.current.atNode, currentJob.dropNode);
        if (!legs.length) {
            voice.say('หาทางไปที่หมายไม่ได้', true);
            return;
        }
        overlayRef.current = null;
        setOverlay(null);
        voice.say(`ออกรถไปส่ง ${currentJob.rider} ที่ ${nodeName(currentJob.dropNode)} ต่อ`, true);
        startTrip(legs, 'drop', currentJob.dropNode);
    };

    const driveTo = (poi: Poi) => {
        const current = profileRef.current;
        if (poi.nodeId === current.atNode) {
            voice.say(`อยู่ที่${poi.name}แล้ว`, true);
            openPoi(poi);
            return;
        }
        const legs = route(current.atNode, poi.nodeId);
        if (!legs.length) {
            voice.say('หาทางไปที่นั่นไม่ได้ ลองที่อื่น', true);
            return;
        }
        if (current.fuel <= 0) {
            voice.say('น้ำมันหมดก่อน ต้องจัดการน้ำมันก่อน', true);
            return;
        }
        voice.say(`ออกรถไป${poi.name} ไกล ${thaiDistance(routeMeters(legs))}`, true);
        startTrip(legs, 'self', poi.nodeId);
    };

    const refuel = (index: number) => {
        const current = profileRef.current;
        const price = index === 0 ? 300 : index === 1 ? 500 : 900;
        const units = index === 0 ? 30 : index === 1 ? 55 : 100;
        if (current.money < price) {
            voice.say(`เงินไม่พอ เติมครั้งนี้ ${thaiBaht(price)} มีอยู่ ${thaiBaht(current.money)}`, true);
            return;
        }
        const next: Profile = {
            ...current,
            money: current.money - price,
            fuel: Math.min(100, current.fuel + units),
        };
        commit(next);
        audio.refuel();
        audio.purchase();
        voice.say(`เติมน้ำมันแล้ว ถังมีน้ำมัน ${thaiNumber(Math.round(next.fuel))} เปอร์เซ็นต์ เหลือเงิน ${thaiBaht(next.money)}`, true);
        setUi((n) => n + 1);
    };

    const buyCar = (id: string) => {
        const current = profileRef.current;
        const car = CARS.find((item) => item.id === id);
        if (!car) return;
        if ((current.owned || []).indexOf(id) >= 0) {
            takeOutCar(id);
            return;
        }
        if (current.carId === id) {
            voice.say('คุณใช้รถคันนี้อยู่แล้ว', true);
            return;
        }
        if (current.level < car.level) {
            voice.say(`ยังซื้อ ${car.name} ไม่ได้ ต้องทำเที่ยวและภารกิจเพื่อขึ้นถึงระดับ ${thaiNumber(car.level)} ก่อน`, true);
            return;
        }
        if (tripRef.current || jobRef.current) { voice.say('จบงานปัจจุบันก่อนเทิร์นรถ', true); return; }
        const quote = tradeQuote(current, car.price);
        if (current.money < quote.due) {
            voice.say(`เงินไม่พอ ${car.name} หลังหักเครดิตเหลือ ${thaiBaht(quote.due)} มีอยู่ ${thaiBaht(current.money)}`, true);
            return;
        }
        const next: Profile = { ...current, money: current.money - quote.due, carId: id, owned: [id], upgrades: newUpgrades(), ignition: 'off', ac: 0, windowOpen: false, seatbelt: false, doorsLocked: true, handbrake: true, gear: 'D' };
        audio.engineOff();
        commit(next);
        try {
            audio.purchase();
            audio.setEngine(id);
        } catch {
            // ไม่มีเสียงก็ไม่เป็นไร
        }
        audio.garage();
        voice.say(`เทิร์นเป็น ${car.name} แล้ว เครดิต ${thaiBaht(quote.credit)} จ่ายสุทธิ ${thaiBaht(quote.due)} ${car.blurb} เหลือเงิน ${thaiBaht(next.money)}`, true);
        setUi((n) => n + 1);
    };

    /** ปิดเมนูเงียบ ๆ ไม่พูดทับข้อความที่เพิ่งบอกไป */
    const shutQuiet = () => {
        overlayRef.current = null;
        setOverlay(null);
        setSel(0);
        setUi((n) => n + 1);
        later(() => { try { appRef.current?.focus(); } catch { /* ไม่เป็นไร */ } }, 0);
    };

    /**
     * ส่งออกเซฟ: กรอบของเกมไม่อนุญาตให้ดาวน์โหลดไฟล์ตรง ๆ
     * จึงคัดลอกข้อความเซฟไปที่คลิปบอร์ด และเปิดข้อความเดียวกันในแท็บใหม่ให้บันทึกได้
     */
    const copySave = () => {
        let data = '';
        try { data = JSON.stringify(capture(profileRef.current)); } catch { data = ''; }
        if (!data) { voice.say('ส่งออกเซฟไม่สำเร็จ ลองอีกครั้ง', true); shutQuiet(); return; }
        const done = (ok: boolean) => {
            if (ok) voice.say('คัดลอกเซฟไปที่คลิปบอร์ดแล้ว เอาไปวางเก็บไว้ในโน้ตหรือส่งเข้าตัวเองได้เลย', true);
            else voice.say('คัดลอกอัตโนมัติไม่ได้ ให้ใช้ปุ่มเปิดเซฟในแท็บใหม่แล้วบันทึกเป็นไฟล์แทน', true);
        };
        try {
            const clip = navigator.clipboard;
            if (clip && clip.writeText) clip.writeText(data).then(() => done(true)).catch(() => done(false));
            else done(false);
        } catch { done(false); }
        shutQuiet();
    };

    const openSaveTab = () => {
        let data = '';
        try { data = JSON.stringify(capture(profileRef.current)); } catch { data = ''; }
        if (!data) { voice.say('ส่งออกเซฟไม่สำเร็จ ลองอีกครั้ง', true); shutQuiet(); return; }
        const stamp = new Date().toISOString().slice(0, 10);
        const name = `ขับรถส่งผู้โดยสาร-เซฟ-${stamp}.json`;
        try {
            const blob = new Blob([data], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.target = '_blank';
            a.rel = 'noopener';
            a.download = name;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.setTimeout(() => URL.revokeObjectURL(url), 60000);
            voice.say(`เปิดเซฟในแท็บใหม่แล้ว ชื่อไฟล์ ${name} กด Control S ในแท็บนั้นเพื่อบันทึกเป็นไฟล์`, true);
        } catch {
            voice.say('เปิดแท็บใหม่ไม่สำเร็จ ลองใช้ปุ่มคัดลอกเซฟแทน', true);
        }
        shutQuiet();
    };

    /** นำเข้าเซฟจากไฟล์ที่เขาเลือก อ่านให้ฟังก่อนแล้วจึงใช้แทนเซฟปัจจุบัน */
    const importSave = (file: File | null) => {
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const text = String(reader.result || '');
                const parsed = applySave(text);
                if (!parsed.record) {
                    voice.say('ไฟล์นี้ไม่ใช่ไฟล์เซฟของเกมนี้ ยังไม่เปลี่ยนอะไร', true);
                    return;
                }
                let chosen = parsed.record;
            let recovered = false;
            try {
                const key = settlementKey(session.uid);
                const pending = applySave(localStorage.getItem(key) || '').record;
                if (pending && pending.profile.trips > chosen.profile.trips && Date.parse(pending.savedAt) >= Date.parse(chosen.savedAt)) {
                    chosen = pending;
                    recovered = true;
                } else if (pending && chosen.profile.trips >= pending.profile.trips) {
                    localStorage.removeItem(key);
                }
            } catch { /* ใช้เซฟคลาวด์เดิม */ }
            const merged = chosen.profile as Profile;
                resumeRef.current = (merged as any).resume ?? null;
                if (resumeRef.current && phaseRef.current === 'drive') {
                    voice.say('กลับไปหน้าเริ่มเกมก่อนนำเข้าเซฟที่มีเที่ยวค้าง', true);
                    resumeRef.current = null;
                    return;
                }
                commit(merged);
                setNameDraft(merged.driverName || '');
                setHasSave(true);
                const car = CARS.find((item) => item.id === merged.carId);
                voice.say(`นำเข้าเซฟแล้ว เงิน ${thaiBaht(merged.money)} ระดับ ${thaiNumber(merged.level)} เที่ยว ${thaiNumber(merged.trips)} ครั้ง รถ ${car ? car.name : merged.carId} ตอนนี้เซฟนี้ใช้แทนเซฟเดิมแล้ว`, true);
                setUi((n) => n + 1);
            } catch {
                voice.say('อ่านไฟล์เซฟไม่สำเร็จ ไฟล์อาจเสียหาย ยังไม่เปลี่ยนอะไร', true);
            }
        };
        reader.readAsText(file);
        shutQuiet();
    };

    /** เลือกรถคันที่จะขับจากรถที่มีอยู่ ไม่เสียเงิน และไม่รีเซ็ตอะไร */
    const takeOutCar = (id: string) => {
        const current = profileRef.current;
        const car = CARS.find((item) => item.id === id);
        if (!car) return;
        const shut = () => {
            overlayRef.current = null;
            setOverlay(null);
            setSel(0);
            setUi((n) => n + 1);
            later(() => { try { appRef.current?.focus(); } catch { /* ไม่เป็นไร */ } }, 0);
        };
        if (current.carId === id) {
            voice.say(`ตอนนี้ขับ ${car.name} อยู่แล้ว รับผู้โดยสารได้ ${thaiNumber(car.seats)} คน`, true);
            shut();
            return;
        }
        const next: Profile = { ...current, carId: id, ignition: 'off', ac: 0, windowOpen: false };
        commit(next);
        try {
            audio.setEngine(id);
        } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
        voice.say(`ออกรถ ${car.name} แล้ว รับผู้โดยสารได้ ${thaiNumber(car.seats)} คน ${car.blurb} กด Shift T ใส่กุญแจ แล้วกด E ค้างเพื่อสตาร์ท`, true);
        shut();
    };

    const outOfFuel = () => {
        if (overlayRef.current === 'help') return;
        voice.say('น้ำมันหมด รถวิ่งต่อไม่ได้ ต้องขอความช่วยเหลือ', true);
        audio.engineOff();
        openedAtRef.current = performance.now();
        overlayRef.current = 'help';
        setOverlay('help');
        setSel(0);
        setUi((n) => n + 1);
    };

    const resolveOutOfFuel = (index: number) => {
        const current = profileRef.current;
        const nearest = fuelStations()
            .map((poi) => ({ poi, meters: routeMeters(route(current.atNode, poi.nodeId)) }))
            .sort((a, b) => a.meters - b.meters)[0];
        const far = nearest ? nearest.meters : 5000;
        const moto = 60 + Math.round(far / 1000) * 12;
        const tow = 300 + Math.round(far / 1000) * 20;
        const walkAvailable = far <= 600;
        const rows = [];
        if (walkAvailable) rows.push('walk');
        rows.push('moto');
        rows.push('tow');
        const choice = rows[index];
        if (!choice) { closeMenu(); return; }
        if (choice === 'walk') {
            commit({ ...current, fuel: Math.min(100, current.fuel + 20), minutes: current.minutes + 10 });
            audio.refuel();
            voice.say('เดินไปซื้อน้ำมันที่ปั๊มใกล้ ๆ แล้วกลับมา เติมได้ ยี่สิบ เปอร์เซ็นต์', true);
        } else if (choice === 'moto') {
            if (current.money < moto) { voice.say('เงินไม่พอมอเตอร์ไซค์รับจ้าง', true); return; }
            commit({ ...current, money: current.money - moto, fuel: Math.min(100, current.fuel + 15) });
            audio.moto();
            voice.say(`มอเตอร์ไซค์รับจ้างไปซื้อน้ำมันให้ เติมได้ สิบห้า เปอร์เซ็นต์ เสีย ${thaiBaht(moto)}`, true);
        } else {
            if (current.money < tow) { voice.say('เงินไม่พอรถยก', true); return; }
            const station = nearest ? nearest.poi.nodeId : current.atNode;
            commit({ ...current, money: current.money - tow, fuel: Math.min(100, current.fuel + 25), atNode: station });
            audio.moto();
            voice.say(`รถยกลากไปปั๊มที่${nodeName(station)} เติมน้ำมันแล้ว เสีย ${thaiBaht(tow)}`, true);
        }
        closeMenu();
    };

    const openApp = () => {
        openMenu('app');
    };

    const searchPassengers = () => {
        if (!profileRef.current.onDuty) {
            voice.say('ออฟดิ้วตี้อยู่ ยังไม่มีงานเข้ามา เปิดรับงานก่อน', true);
            return;
        }
        overlayRef.current = null;
        setOverlay(null);
        setSel(0);
        const trust = profileRef.current.trust;
        const wait = trust < 30 ? 4200 : trust < 60 ? 2600 : 1900;
        voice.say(trust < 30 ? 'กำลังหาผู้โดยสาร ความไว้ใจต่ำ คนเรียกน้อย อาจรอสักครู่' : 'กำลังหาผู้โดยสาร', true);
        later(() => offerNext(), wait);
    };

    const offerNext = (second = false) => {
        const current = profileRef.current;
        if (!current.onDuty || (second && autoRef.current && tripRef.current)) return;
        const rider = RIDERS[Math.floor(Math.random() * RIDERS.length)];
        // จำนวนผู้โดยสารของเที่ยวนี้ ตามจำนวนที่นั่งของรถที่ใช้อยู่
        const riders = pickRiders(carOf(current).seats);
        const known = regularOf(current, rider);
        const pref = known ? { id: known.pref, line: '' } as any : pickPref();
        const govJob = !known && Math.random() < 0.2;
        if (Math.random() < 0.3) {
            const route = CHARTER_ROUTES[Math.floor(Math.random() * CHARTER_ROUTES.length)];
            const next: Job = {
                story: null,
                deadline: 0,
                rider,
                riders,
                pickupNode: current.atNode,
                pickupMeters: 0,
                pickupLegs: [],
                dropNode: route.id,
                dropMeters: Math.round(route.km * 1000),
                dropLegs: charterLegs(route),
                pref: pref.id,
                charter: route,
                price: 0,
                gov: false,
                bonus: 0,
            };
            openOffer(next, `${rider}${riders > 1 ? ` พร้อมกัน ${thaiNumber(riders)} คน` : ''} จ้างเหมาคัน ไปส่งที่${route.name} จังหวัด${route.province} ทางจริงยาว ${thaiDistance(route.km * 1000)} ตั้งราคาเหมาได้ตามช่วงที่ตลาดรับ กด Enter เพื่อเลือก`);
            return;
        }
        if (!known && !govJob && Math.random() < 0.3) {
            const story = generateMission(current.level, current.storyHistory || [], isNight(current.minutes), current.minutes, carOf(current).seats);
            const pickup = nearbyTarget(current.atNode);
            const next: Job = {
                story,
                deadline: 0,
                rider: story.who,
                riders: Math.max(1, Math.min(carOf(current).seats, story.party || 1)),
                pickupNode: pickup.node,
                pickupMeters: pickup.meters,
                pickupLegs: pickup.legs,
                dropNode: null,
                dropMeters: 0,
                dropLegs: [],
                pref: story.goal === 'calm' ? 'fussy' : pickPref().id,
                charter: null,
                price: 0,
                gov: false,
                bonus: story.bonus,
            };
            openOffer(next, `${conditionLine(story)} ${story.who}${(story.party || 1) > 1 ? ` พร้อมกัน ${thaiNumber(story.party)} คน` : ''} เรียกพี่ขับรถ ${story.why} ${story.goalLine} ถ้าทำไม่ได้ ${story.failLine} ทำได้มีโบนัส ${thaiBaht(story.bonus)} ไปรับที่ ${nodeName(pickup.node)} ห่างจากคุณ ${thaiDistance(pickup.meters)} ${story.goal === 'rain' ? 'วันนี้ฝนตกหนัก ถนนลื่น ต้องขับช้ากว่าปกติ ' : ''}กด Enter เพื่อรับงาน หรือกด Escape เพื่อไม่รับ`);
            return;
        }
        const pickup = nearbyTarget(current.atNode);
        const next: Job = {
            story: null,
            deadline: 0,
            rider,
            riders,
            pickupNode: pickup.node,
            pickupMeters: pickup.meters,
            pickupLegs: pickup.legs,
            dropNode: null,
            dropMeters: 0,
            dropLegs: [],
            pref: pref.id,
            charter: null,
            price: 0,
            gov: govJob,
            bonus: govJob ? 150 : 0,
        };
        if (govJob) {
            openOffer(next, `งานราชการ ${rider} ต้องการรถไป ${nodeName(pickup.node)} ห่าง ${thaiDistance(pickup.meters)} มีค่าตอบแทนพิเศษ หนึ่งร้อยห้าสิบ บาท ปฏิเสธได้ แต่ถ้าปฏิเสธหลายครั้งจะโดนปรับ`);
            return;
        }
        const regularLine = known && known.rides >= REGULAR_AFTER ? `ลูกค้าประจำ ${rider} เที่ยวที่ ${thaiNumber(known.rides + 1)} ` : '';
        const head = second ? 'มีงานที่สองเข้ามาทางวิทยุ ' : regularLine;
        openOffer(next, `${head}มีผู้โดยสารเรียก ${rider}${riders > 1 ? ` มากัน ${thaiNumber(riders)} คน` : ''} อยู่ที่ ${nodeName(pickup.node)} ห่างจากคุณ ${thaiDistance(pickup.meters)} กด Enter เพื่อรับงาน หรือกด Escape เพื่อไม่รับ`);
    };

    // ออโตไพลตเตรียมรถให้หลังรับงาน: ประตู เข็มขัด เบรกมือ และแอร์ให้ตรงใจผู้โดยสาร
    const autoRoutine = (prefId?: string) => {
        if (!autoRef.current && !autoWantedRef.current) return;
        const steps: Array<() => void> = [];
        const bike = (() => { try { return !!carOf(profileRef.current).noDoors; } catch { return false; } })();
        // กุญแจกับสตาร์ทเครื่องเป็นหน้าที่ของผู้เล่น ออโตไพลตเริ่มจากประตู เข็มขัด เบรกมือ และแอร์
        if (!bike) steps.push(() => {
            if (!profileRef.current.doorsLocked) return;
            unlockDoors();
        });
        if (!bike) steps.push(() => {
            if (profileRef.current.seatbelt) return;
            commit({ ...profileRef.current, seatbelt: true });
            try { audio.seatbelt(); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
            voice.say('ออโตไพลตคาดเข็มขัดให้แล้ว', true);
        });
        steps.push(() => {
            if (!profileRef.current.handbrake) return;
            setHandbrake(false);
        });
        if (!bike) steps.push(() => {
            // ตั้งแอร์ตามที่ผู้โดยสารคนนี้ชอบ แล้วบอกเป็นคำพูด
            const want = prefId === 'cold' || prefId === 'carsick' ? 1 : prefId === 'hot' ? 3 : 2;
            const openWindow = prefId === 'carsick';
            const p = profileRef.current;
            setVehicle({ ac: want, windowOpen: openWindow }, `ออโตไพลตตั้งแอร์ไว้ที่ ${acLabel(want)} ${openWindow ? 'และเปิดหน้าต่างให้แล้ว' : ''}`);
        });
        steps.forEach((step, index) => later(step, 700 * (index + 1)));
    };

    const acceptJob = () => {
        const current = offerRef.current;
        if (!current) return;
        offerRef.current = null;
        setOffer(null);
        if (tripRef.current || queuedRef.current) {
            queueJob(current);
            return;
        }
        audio.accept();
        audio.uiConfirm();
        jobRef.current = current;
        setJob(current);
        pickupLeftRef.current = 600;
        pickupWarnRef.current = 0;
        if (current.story) {
            const start = profileRef.current;
            const withDeadline: Job = { ...current, deadline: start.minutes + current.story.minutes };
            jobRef.current = withDeadline;
            setJob(withDeadline);
            const recent = [current.story.id].concat(start.storyHistory || []).slice(0, 10);
            commit({ ...profileRef.current, storyHistory: recent });
            if (current.story.goal === 'rain' || current.story.second === 'rain') {
                commit({ ...start, rain: true });
                try { audio.rain(true); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
            }
            voice.say(`รับงานแล้ว ${current.story.who} ขึ้นรถแล้ว ${current.story.goalLine} มีเวลา ${thaiNumber(current.story.minutes)} นาที กด Enter เพื่อออกรถ`, true);
            autoRoutine(current.pref);
            overlayRef.current = 'accepted';
            setOverlay('accepted');
            setSel(0);
            save(profileRef.current, true);
            return;
        }
        voice.say(`รับงานแล้ว ${current.riders > 1 ? `ผู้โดยสาร ${thaiNumber(current.riders)} คน ` : ''}มีเวลาสิบนาทีไปรับ ${current.rider} ที่ ${nodeName(current.pickupNode)} กด Enter เพื่อออกรถ`, true);
        autoRoutine(current.pref);
        overlayRef.current = 'accepted';
        setOverlay('accepted');
        setSel(0);
        save(profileRef.current, true);
    };

    const acceptCharter = (price: number) => {
        const current = offerRef.current;
        if (!current || !current.charter) return;
        offerRef.current = null;
        setOffer(null);
        if (tripRef.current || queuedRef.current) {
            queueJob({ ...current, price });
            return;
        }
        const agreed: Job = { ...current, price };
        jobRef.current = agreed;
        setJob(agreed);
        offerRef.current = null;
        setOffer(null);
        audio.accept();
        pickupLeftRef.current = 900;
        pickupWarnRef.current = 0;
        voice.say(`ตกลงราคาเหมา ${thaiBaht(price)} แล้ว มีเวลาสิบห้านาทีเตรียมรถไปส่งที่${current.charter.name}`, true);
        autoRoutine(current.pref);
        const pref = current.pref;
        later(() => voice.say(describePref(pref, carOf(profileRef.current).noDoors), true), 1500);
        startTrip(current.dropLegs, 'drop', current.charter.name, true);
    };

    const queueJob = (next: Job) => {
        const accepted: Job = { ...next };
        queuedRef.current = accepted;
        setQueued(accepted);
        queuedLeftRef.current = accepted.charter ? 900 : 600;
        audio.accept();
        overlayRef.current = null;
        setOverlay(null);
        setUi((n) => n + 1);
        save(profileRef.current, true);
        voice.say(`รับงานที่สองแล้ว ${accepted.rider} รออยู่ ไปรับได้หลังจบงานปัจจุบัน มีเวลาสิบนาที`, true);
    };

    const promoteQueued = () => {
        const next = queuedRef.current;
        if (!next) return false;
        queuedRef.current = null;
        setQueued(null);
        queuedLeftRef.current = 0;
        jobRef.current = next;
        setJob(next);
        pickupLeftRef.current = next.charter ? 900 : 600;
        pickupWarnRef.current = 0;
        overlayRef.current = 'accepted';
        setOverlay('accepted');
        setSel(0);
        voice.say(`งานที่สองถึงคิวแล้ว ไปรับ ${next.rider} ที่ ${nodeName(next.pickupNode)}`, true);
        return true;
    };

    const declineJob = () => {
        // ปฏิเสธข้อเสนอที่สองระหว่างทาง ไม่ใช่ยกเลิกงานที่กำลังทำอยู่
        if (tripRef.current && jobRef.current && offerRef.current !== jobRef.current) {
            audio.decline();
            offerRef.current = null;
            setOffer(null);
            overlayRef.current = null;
            setOverlay(null);
            voice.say('ไม่รับงานที่สองแล้ว ขับงานเดิมต่อ', true);
            return;
        }
        const currentJob = offerRef.current;
        if (currentJob && currentJob.gov) {
            const current = profileRef.current;
            const declined = current.govDeclined + 1;
            if (declined > 3) {
                commit(withTrust({ ...current, money: Math.max(0, current.money - 500), stars: Math.max(0, current.stars - 2), govDeclined: 0 }, -8));
                audio.decline();
                voice.say('ปฏิเสธงานราชการเกินสามครั้ง โดนปรับ ห้าร้อย บาท และเสียสองดาว', true);
                offerRef.current = null;
                setOffer(null);
                overlayRef.current = null;
                setOverlay(null);
                later(() => openMenu('app'), 1500);
                return;
            }
            commit({ ...current, govDeclined: declined });
            audio.decline();
            offerRef.current = null;
            setOffer(null);
            overlayRef.current = null;
            setOverlay(null);
            voice.say(`ปฏิเสธงานราชการแล้ว นี่เป็นครั้งที่ ${thaiNumber(declined)} ถ้าปฏิเสธเกินสามครั้งจะโดนปรับ`, true);
            later(() => openMenu('app'), 1500);
            return;
        }
        audio.decline();
        jobRef.current = null;
        setJob(null);
        overlayRef.current = null;
        setOverlay(null);
        voice.say('ปฏิเสธงานนี้แล้ว กลับไปที่แอปหาผู้โดยสาร', true);
        later(() => openMenu('app'), 1200);
    };

    const settle = () => {
        const current = profileRef.current;
        const currentJob = jobRef.current;
        const currentTrip = tripRef.current;
        if (!currentJob || !currentTrip) return;
        const car = carOf(current);
        const meters = currentJob.pickupMeters + currentJob.dropMeters;
        const km = meters / 1000;
        const parts: string[] = ['ผู้โดยสารลงรถแล้ว ถึงที่หมาย'];
        let total = 0;
        if (currentJob.charter) {
            if ((currentJob.charter as any).beach) {
                try { ambience.setZoneBed('beach'); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
                parts.push('ถึงทะเลแล้ว ได้ยินเสียงคลื่นอยู่ข้างนอก');
            }
            if ((currentJob.charter as any).airport) {
                try {
                    const c = audio.ensure();
                    if (c) audio.playSampleAt(c, 'amb-airport', 0.8);
                } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
                parts.push('ถึงสนามบินแล้ว เสียงผู้โดยสารและเครื่องบินดังอยู่รอบตัว');
            }
            total = Math.round(currentJob.price * groupMultiplier(currentJob.riders));
            parts.push(`ค่าเหมาคันตามที่ตกลง ${thaiBaht(currentJob.price)}${currentJob.riders > 1 ? ` สำหรับ ${thaiNumber(currentJob.riders)} คน` : ''}`);
            if (currentJob.charter.toll) parts.push(`ค่าทางด่วน ${thaiBaht(currentJob.charter.toll)} ผู้โดยสารจ่ายเอง`);
        } else if (!current.meterOn) {
            parts.push('มิเตอร์ปิดอยู่ตอนส่งผู้โดยสาร เขาจึงไม่ยอมจ่าย');
        } else {
            const distanceFare = meterFare(km, flagFallFor(car.body));
            const waiting = waitingCharge(slowRef.current);
            const airport = AIRPORT_NODES.indexOf(currentJob.pickupNode) >= 0 ? AIRPORT_SURCHARGE : 0;
            const group = groupMultiplier(currentJob.riders);
            total = Math.round((distanceFare + waiting + airport + DISPATCH_SURCHARGE) * group);
            parts.push(`ค่าโดยสาร ${thaiBaht(distanceFare)}`);
            if (currentJob.riders > 1) parts.push(`ผู้โดยสาร ${thaiNumber(currentJob.riders)} คน คิดเพิ่มคนละเจ็ดสิบเปอร์เซ็นต์ รวมเป็น ${thaiBaht(total)}`);
            if (waiting) parts.push(`ค่ารถติด ${thaiBaht(waiting)}`);
            if (airport) parts.push(`ค่าคิวสนามบิน ${thaiBaht(airport)}`);
            parts.push(`ค่าบริการเรียกผ่านศูนย์ ${thaiBaht(DISPATCH_SURCHARGE)}`);
            if (elapsedRef.current <= currentTrip.par && !current.drowsy) {
                const tip = 20 + car.comfort * 10 + seatBonus(current.upgrades);
                total += tip;
                parts.push(`ทิป ${thaiBaht(tip)}`);
            }
        }
        const late = !currentJob.charter && elapsedRef.current > currentTrip.par;
        const smooth = Math.max(0, Math.min(3, smoothRef.current + smoothBonus(current.upgrades) - 1));
        const bikeStars = Math.round(smooth);
        const comfort = carOf(current).noDoors ? {
            stars: bikeStars,
            line: `ผู้โดยสารให้ ${thaiNumber(bikeStars)} ดาวจากความนุ่มนวลในการขับ`,
            detail: describePref(currentJob.pref, true),
            percent: Math.round(smooth * 100 / 3),
        } : rateComfort(currentJob.pref, current.ac, current.windowOpen, {
            acPower: acPower(current.upgrades),
            smooth,
            seats: levelOf(current.upgrades, 'seats'),
        });
        const stars = Math.max(0, comfort.stars - (late ? 1 : 0));
        if (currentJob.gov) {
            total += currentJob.bonus;
            parts.push(`ค่าตอบแทนงานราชการ ${thaiBaht(currentJob.bonus)}`);
        }
        // ตัดสินผลของงานที่มีเรื่องราว ตามเงื่อนไขของแต่ละงาน
        let storyMoney = 0;
        let storyTrust = 0;
        const tripMinutes = Math.round(meters / 500) + 6;
        if (currentJob.story) {
            const story = currentJob.story;
            const onTime = current.minutes + tripMinutes <= currentJob.deadline;
            const check = (kind: string) => {
                if (kind === 'smooth') return smooth >= (story.smoothNeed ?? 2) && !late;
                if (kind === 'calm') return stars >= 3;
                return onTime;
            };
            let ok = check(story.goal);
            if (ok && story.second) ok = check(story.second);
            if (ok) {
                storyMoney = story.bonus;
                storyTrust = story.trust;
                parts.push(`ทำได้ตามเงื่อนไขของ${story.who} ได้โบนัส ${thaiBaht(story.bonus)} และความไว้ใจเพิ่มขึ้น`);
            } else {
                storyTrust = -story.trust;
                parts.push(`${story.failLine} ไม่ได้โบนัส และความไว้ใจลดลง`);
            }
        }
        if (car.noDoors) later(() => spatial.motorcycleDismount(), 0);
        else {
            for (const [index, seat] of (currentJob.seats ?? [spatial.seatFor(0, car.seats)]).entries()) {
                const door = seat.x > 0 ? 'door-right' : 'door-left';
                later(() => spatial.playAt(door, door + '-open', 1), index * 280);
                later(() => spatial.playAt(door, door + '-close', 1), index * 280 + 900);
            }
        }
        if (!current.seatbelt && !carOf(current).noDoors) {
            total = Math.max(0, total - 200);
            parts.push('ไม่ได้คาดเข็มขัดนิรภัย โดนปรับ สองร้อย บาท');
        }
        if (isNight(current.minutes)) {
            const extra = Math.round(total * 0.2);
            total += extra;
            parts.push(`ค่าโดยสารกลางคืนเพิ่มอีกร้อยละยี่สิบ ${thaiBaht(extra)}`);
        }
        parts.push(`รวม ${thaiBaht(total)}`);
        if (late) parts.push('ส่งสายเลยไม่ได้ทิป');
        parts.push(comfort.line);
        // พูดแยกทุกเกณฑ์ เพื่อให้รู้ว่าดาวที่ได้มาจากอะไร และตกเพราะอะไร
        parts.push(comfort.detail);
        parts.push(reviewText(currentJob.pref, stars));
        const before = current.level;
        const ridden = afterRide(current, currentJob.rider, currentJob.pref);
        const next = afterTrip({
            ...ridden,
            money: current.money + total,
            earned: current.earned + total,
            stars: current.stars + stars,
            atNode: currentJob.charter ? current.atNode : currentTrip.target,
        }, tripMinutes);
        if (isNight(current.minutes)) {
            const after = profileRef.current;
            commit({ ...after, energy: Math.max(0, after.energy - 6) });
        }
        const trustDelta = (stars - 1) * 3;
        const streak = stars >= 3 ? (current.starStreak || 0) + 1 : 0;
        const dropNode = currentJob.charter ? current.atNode : currentTrip.target;
        const seen = current.visited || [];
        const tracked = {
            ...next,
            visited: seen.indexOf(dropNode) >= 0 ? seen : seen.concat([dropNode]),
            starStreak: streak,
            nightTrips: (current.nightTrips || 0) + (isNight(current.minutes) ? 1 : 0),
            govDone: (current.govDone || 0) + (currentJob.gov ? 1 : 0),
        };
        const reviewed = withReview(
            withTrust({ ...tracked, money: tracked.money + storyMoney, rain: false }, trustDelta + storyTrust),
            stars,
            reviewText(currentJob.pref, stars),
        );
        const unlocked = checkAchievements(reviewed);
        const settled = unlocked.length ? { ...reviewed, achievements: (reviewed.achievements || []).concat(unlocked.map((item) => item.id)) } : reviewed;
        if (unlocked.length) {
            later(() => {
                for (const item of unlocked) {
                    audio.achievement();
                    voice.say(`ได้ความสำเร็จ ${item.name} ${item.line}`, true);
                }
            }, 4200);
        }
        driveRef.current = null;
        tripRef.current = null;
        setTrip(null);
        setUi((n) => n + 1);
        jobRef.current = null;
        setJob(null);
        pickupLeftRef.current = 0;
        offerRef.current = null;
        setOffer(null);
        commit(settled);
        save(settled, true, true);
        try { audio.cash(); } catch { /* เสียงไม่ควรทำให้การปิดงานล้มเหลว */ }
        // บรรทัดความไว้ใจต้องมาหลังจากคำนวณ reviewed แล้ว ไม่งั้นจะอ้างตัวแปรก่อนประกาศ
        parts.push(`ความไว้ใจตอนนี้ ${thaiNumber(reviewed.trust)} จากหนึ่งร้อย ${trustLine(reviewed)}`);
        if (current.rain) {
            try { audio.rain(false); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
        }
        const regularNow = regularOf(reviewed, currentJob.rider);
        if (regularNow && regularNow.rides === REGULAR_AFTER) parts.push(`${currentJob.rider} นับจากนี้เป็นลูกค้าประจำแล้ว จำความชอบของเขาไว้ให้แล้ว`);
        if (next.level > before) {
            const lv = next.level;
            const unlock = lv === 2
                ? 'ตอนนี้มีงานสองเงื่อนไข เช่น ถึงทันเวลาและต้องขับนุ่มไปด้วย'
                : lv === 3
                    ? 'ตอนนี้มีงานฝนตกหนัก คนบ่นตลอดทาง ระยะทางไกลขึ้น และเวลากระชับขึ้น'
                    : 'ตอนนี้มีงานที่ต้องตัดสินใจระหว่างทาง เช่น น้ำมันใกล้หมด หรือมีงานที่สองเข้ามากลางทาง';
            audio.levelUp();
            parts.push(`เลเวล ${thaiNumber(lv)} แล้ว ${unlock}`);
            later(() => {
                audio.missionUnlock();
                voice.say(`ปลดล็อกภารกิจชนิดใหม่แล้ว ${unlock}`, true);
            }, 2600);
        }
        lastBillRef.current = { fare: total, total, tip: 0, stars, onTime: !late, line: comfort.line };
        voice.say(parts.join(' '), true);
        later(() => {
            if (reviewed.fuel <= 0) { outOfFuel(); return; }
            if (promoteQueued()) return;
            if (autoRef.current && reviewed.onDuty) {
                voice.say('ออโตไพลอตเปิดอยู่ รับงานต่อไปให้เลย', true);
                searchPassengers();
                return;
            }
            openMenu('done');
        }, 2500);
    };

    const dropPassengerEarly = () => {
        const passenger = jobRef.current;
        if (!passenger?.dropNode) return;
        if ((driveRef.current?.speed ?? 0) > 0.5) {
            closeMenu();
            voice.say('จอดรถให้สนิทก่อนขอให้ผู้โดยสารลง', true);
            return;
        }
        if (isBike()) later(() => spatial.motorcycleDismount(), 0);
        autoRef.current = false;
        autoWantedRef.current = false;
        setAuto(false);
        jobRef.current = null;
        setJob(null);
        tripRef.current = null;
        setTrip(null);
        driveRef.current = null;
        queuedRef.current = null;
        setQueued(null);
        offerRef.current = null;
        setOffer(null);
        pickupLeftRef.current = 0;
        queuedLeftRef.current = 0;
        pendingBoardRef.current = false;
        shutQuiet();
        save(profileRef.current, true);
        voice.say(`${passenger.rider} ลงรถแล้ว ยกเลิกเที่ยวนี้โดยไม่คิดค่าโดยสาร`, true);
    };

    const boardPassenger = (currentJob: Job) => {
        const car = carOf(profileRef.current);
        const riders = Math.max(1, Math.trunc(currentJob.riders || 1));
        if (riders > car.seats) {
            voice.say('ที่นั่งไม่พอสำหรับผู้โดยสารกลุ่มนี้', true);
            return;
        }
        const seats = Array.from({ length: riders }, (_, i) => spatial.seatFor(i, car.seats));
        const nightNow = isNight(profileRef.current.minutes);
        const target = pickTarget(currentJob.pickupNode, nightNow ? 6000 : 3000, nightNow ? 14000 : 7500);
        const nextJob: Job = { ...currentJob, seats, dropNode: target.node, dropMeters: target.meters, dropLegs: target.legs };
        jobRef.current = nextJob;
        setJob(nextJob);
        pickupLeftRef.current = 0;
        lateWarnRef.current = false;
        const seatInfo = seats[0];
        const lastSeatDelay = (riders - 1) * 280;
        seats.forEach((seat, index) => {
            const side = seat.x > 0 ? 'right' : 'left';
            const door = side === 'right' ? 'door-right' : 'door-left';
            const delay = index * 280;
            later(() => spatial.stepsApproach(side, 4), delay);
            if (!car.noDoors) later(() => { spatial.playAt(door, door + '-open', 1); }, delay + 1350);
            later(() => spatial.seatSit(seat, 0.8), delay + 2050);
            if (!car.noDoors) later(() => { spatial.playAt(door, door + '-close', 1); }, delay + 2600);
        });
        voice.say(`${car.noDoors ? '' : 'ประตูเปิด '}${currentJob.rider} ขึ้นรถแล้ว${car.noDoors ? '' : ` นั่ง${seatInfo.label}`} ไปส่งที่ ${nodeName(target.node)} ไกล ${thaiDistance(target.meters)}`, true);
        later(() => voice.say(describePref(currentJob.pref, carOf(profileRef.current).noDoors), true), 1800);
        if (autoRef.current) {
            later(() => applyPrefForPassenger(currentJob.pref), 2600);
            if (!car.noDoors) later(() => { if (autoRef.current && jobRef.current === nextJob) lockDoors(); }, lastSeatDelay + 2700);
        }
        if (!profileRef.current.meterOn) later(() => voice.say('มิเตอร์ยังปิดอยู่ เปิดก่อนถึงที่หมาย ไม่งั้นผู้โดยสารไม่ยอมจ่าย', true), 3200);
        save(profileRef.current, true);
        later(() => { if (jobRef.current === nextJob) startTrip(target.legs, 'drop', target.node); }, lastSeatDelay + 2800);
    };
    boardPassengerRef.current = () => {
        const currentJob = jobRef.current;
        if (currentJob) boardPassenger(currentJob);
    };

    const handleArrive = () => {
        const currentTrip = tripRef.current;
        const currentJob = jobRef.current;
        if (!currentTrip) return;
        if (currentTrip.kind === 'self') {
            const current = profileRef.current;
            const here = poisAt(currentTrip.target);
            commit({ ...current, atNode: currentTrip.target });
            driveRef.current = null;
            tripRef.current = null;
            setTrip(null);
            const names = here.map((poi) => poi.name).join(' และ ');
            voice.say(here.length ? `ถึง${nodeName(currentTrip.target)} แล้ว ที่นี่มี ${names} กด Enter เพื่อเข้า` : `ถึง${nodeName(currentTrip.target)} แล้ว ที่นี่ไม่มีร้านค้าหรือปั๊ม`, true);
            setUi((n) => n + 1);
            if (current.fuel <= 0) later(outOfFuel, 1200);
            return;
        }
        if (currentTrip.kind === 'coffee') {
            commit({ ...profileRef.current, atNode: currentTrip.target });
            driveRef.current = null;
            tripRef.current = null;
            setTrip(null);
            voice.say('ถึงร้านกาแฟแล้ว เลือกซื้อกาแฟได้เลย', true);
            save(profileRef.current, true);
            openMenu('coffee');
            return;
        }
        if (!currentJob) return;
        if (currentTrip.kind === 'pickup') {
            if (!isBike() && profileRef.current.doorsLocked) {
                pendingBoardRef.current = true;
                save(profileRef.current, true);
                voice.say('ถึงจุดรับแล้ว ประตูยังล็อกอยู่ ผู้โดยสารเปิดประตูไม่ได้ ปลดล็อกด้วย D', true);
                if (autoRef.current) later(() => unlockDoors(), 1400);
                return;
            }
            boardPassenger(currentJob);
            return;
        }
        settle();
    };
    arriveCbRef.current = handleArrive;
    expireRef.current = expirePickup;

    const useItem = (id: string) => {
        const current = profileRef.current;
        const def = itemById(id);
        const entry = current.bag.find((item) => item.id === id);
        if (!def || !entry || entry.qty <= 0) {
            voice.say('ของชิ้นนี้หมดแล้ว', true);
            return;
        }
        if (!def.usable) {
            voice.say(def.desc, true);
            return;
        }
        const next: Profile = {
            ...current,
            hunger: Math.min(100, current.hunger + (def.hunger ?? 0)),
            thirst: Math.min(100, current.thirst + (def.thirst ?? 0)),
            energy: Math.min(100, current.energy + (def.energy ?? 0)),
            bag: current.bag.map((item) => (item.id === id ? { ...item, qty: item.qty - 1 } : { ...item })).filter((item) => item.qty > 0),
        };
        if (def.wake) {
            next.drowsy = false;
            if (driveRef.current) driveRef.current.setDrowsy(false);
        }
        commit(next);
        try {
            const kind = def.id === 'water' ? 'water' : def.id === 'coffee' ? 'coffee' : 'food';
            audio.consume(kind as any);
        } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
        const effects: string[] = [];
        if (def.hunger) effects.push('อิ่มขึ้น');
        if (def.thirst) effects.push('หายกระหาย');
        if (def.energy) effects.push('มีแรงขึ้น');
        if (def.wake) effects.push('หายง่วง');
        voice.say(`ใช้ ${def.name} แล้ว ${effects.join(' ')}`, true);
        setUi((n) => n + 1);
    };

    const buy = (id: string, count = 1) => {
        const current = profileRef.current;
        const def = itemById(id);
        if (!def) return;
        const qty = Math.max(1, Math.min(99, Math.round(count)));
        const total = def.price * qty;
        if (current.money < total) {
            voice.say(`เงินไม่พอ ${def.name} ${thaiNumber(qty)} ชิ้น ราคา ${thaiBaht(total)} มีอยู่ ${thaiBaht(current.money)}`, true);
            audio.menuEdge();
            return;
        }
        const bag = current.bag.map((item) => ({ ...item }));
        const found = bag.find((item) => item.id === id);
        if (found) found.qty += qty;
        else bag.push({ id, qty });
        const next: Profile = { ...current, money: current.money - total, bag };
        commit(next);
        audio.purchase();
        voice.say(`ซื้อ ${def.name} ${thaiNumber(qty)} ชิ้น จ่าย ${thaiBaht(total)} เหลือเงิน ${thaiBaht(next.money)}`, true);
        setUi((n) => n + 1);
    };

    // ขั้นตอนถามจำนวนตอนซื้อ พิมพ์ตัวเลขได้เรื่อย ๆ ตัวเลขแต่ละตัวมีเสียงกด แล้วเกมอ่านจำนวนล่าสุดให้ฟัง
    const poseOverrideRef = useRef<{ lat: number; lon: number } | null>(null);
    const [qtyState, setQtyState] = useState<{ id: string; count: number }>({ id: '', count: 0 });
    const qtyRef = useRef<{ id: string; count: number }>({ id: '', count: 0 });
    const setQty = (next: { id: string; count: number }) => {
        qtyRef.current = next;
        setQtyState(next);
    };
    const openQty = (id: string) => {
        const def = itemById(id);
        if (!def) return;
        setQty({ id, count: 0 });
        overlayRef.current = 'qty';
        setOverlay('qty');
        setSel(0);
        voice.say(`จะซื้อ ${def.name} กี่ชิ้น พิมพ์ตัวเลข แล้วกด Enter เพื่อยืนยัน หรือ Escape เพื่อยกเลิก`, true);
    };
    const typeQtyDigit = (digit: number) => {
        const current = qtyRef.current;
        const def = itemById(current.id);
        if (!def) return;
        const next = Math.min(99, current.count * 10 + digit);
        setQty({ ...current, count: next });
        try { audio.numberKey(); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
        try { voice.say(`${thaiNumber(next)} ชิ้น รวม ${thaiBaht(def.price * next)}`, true); } catch { /* พูดไม่ได้ก็ไม่เป็นไร */ }
    };

    const reportTime = () => {
        const current = profileRef.current;
        const currentTrip = tripRef.current;
        const clock = thaiClock(current.minutes);
        if (!currentTrip) {
            voice.say(`ตอนนี้ ${clock} ยังไม่มีงานที่จับเวลา เงินในกระเป๋า ${thaiBaht(current.money)}`, true);
            return;
        }
        if (queuedRef.current) {
            const queuedLine = `งานที่สอง ${queuedRef.current.rider} เหลือเวลารับอีก ${thaiNumber(Math.round(queuedLeftRef.current))} วินาที`;
            voice.say(`${queuedLine}`, true);
        }
        if (currentTrip.kind === 'pickup' && pickupLeftRef.current > 0) {
            const pickupLeft = Math.round(pickupLeftRef.current);
            voice.say(`ตอนนี้ ${clock} เหลือเวลารับผู้โดยสารอีก ${thaiNumber(pickupLeft)} วินาที อยู่ที่${nodeName(currentTrip.target)}`, true);
            return;
        }
        const left = Math.round(currentTrip.par - elapsedRef.current);
        if (left > 0) voice.say(`ตอนนี้ ${clock} เหลือเวลาส่งอีก ${thaiNumber(left)} วินาที ถึง${nodeName(currentTrip.target)}`, true);
        else voice.say(`ตอนนี้ ${clock} เลยกำหนดมาแล้ว ${thaiNumber(Math.abs(left))} วินาที ยังไม่ถึง${nodeName(currentTrip.target)}`, true);
    };

    const applyPrefForPassenger = (prefId: string) => {
        if (carOf(profileRef.current).noDoors) {
            // มอเตอร์ไซค์ไม่มีแอร์ ไม่มีหน้าต่าง มีแต่เปิดมิเตอร์
            commit({ ...profileRef.current, meterOn: true });
            voice.say('ออโตไพลอตเปิดมิเตอร์ให้แล้ว', true);
            return;
        }
        const target: Partial<Profile> = {};
        if (prefId === 'carsick') { target.ac = 1; target.windowOpen = true; }
        else if (prefId === 'cold') { target.ac = 1; target.windowOpen = false; }
        else if (prefId === 'hot') { target.ac = 3; target.windowOpen = false; }
        else { target.ac = 2; target.windowOpen = false; }
        target.meterOn = true;
        ambience.setWindow(!!target.windowOpen);
        // หน้าต่างที่ออโตไพลอตเปิดให้ผู้โดยสาร อยู่ฝั่งผู้โดยสาร
        try { spatial.windowMove('left', !!target.windowOpen); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
        try { spatial.acLoop((target.ac || 0) > 0, target.ac || 0); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
        const next: Profile = { ...profileRef.current, ...target };
        commit(next);
        setUi((n) => n + 1);
        voice.say(`ออโตไพลอตจัดรถให้แล้ว ${acLabel(next.ac)} ${next.windowOpen ? 'หน้าต่างเปิด' : 'หน้าต่างปิด'} และเปิดมิเตอร์ให้`, true);
    };

    const toggleAuto = () => {
        if (autoRef.current || autoWantedRef.current) {
            autoWantedRef.current = false;
            finishStarterHold();
            driveRef.current?.release();
            autoRef.current = false;
            setAuto(false);
            voice.say('ปิดออโตไพลอต ขับเองแล้ว', true);
            return;
        }
        if (missionLockedRef.current) {
            voice.say('ออโตไพลอตใช้ไม่ได้ตอนนี้ ระหว่างภารกิจต้องขับเอง', true);
            return;
        }
        if (!driveRef.current) {
            autoWantedRef.current = true;
            autoRef.current = true;
            setAuto(true);
            voice.say(carOf(profileRef.current).noDoors ? 'ออโตไพลอตพร้อมแล้ว จะช่วยขับเมื่อเริ่มเดินทาง' : 'ออโตไพลอตพร้อมแล้ว รับงานเมื่อไรจะจัดรถให้ทั้งชุด ทั้งประตู เข็มขัด เบรกมือ และแอร์', true);
            return;
        }
        autoRef.current = true;
        if (profileRef.current.handbrake) vehicleCommands.releaseBrake();
        if (!carOf(profileRef.current).noDoors && !profileRef.current.seatbelt) vehicleCommands.belt();
        setAuto(true);
        voice.say(carOf(profileRef.current).noDoors ? 'ออโตไพลอตเปิด ขับให้แล้ว' : 'ออโตไพลอตเปิด ขับให้แล้ว และจะจัดแอร์กับหน้าต่างให้ตรงใจผู้โดยสารด้วย', true);
        const currentJob = jobRef.current;
        if (currentJob && tripRef.current && tripRef.current.kind === 'drop') applyPrefForPassenger(currentJob.pref);
    };

    const togglePause = () => {
        if (phaseRef.current !== 'drive') return;
        if (pausedRef.current) {
            pausedRef.current = false;
            setPaused(false);
            voice.say('เล่นต่อ เวลาเดินแล้ว', true);
            return;
        }
        pausedRef.current = true;
        setPaused(true);
        voice.say('หยุดชั่วคราว เวลาหยุดเดิน เปิดกระเป๋าและจีพีเอสได้ กด Shift P อีกครั้งเพื่อเล่นต่อ', true);
    };

    const ignitionState = () => profileRef.current.ignition;

    const requireEngine = (what: string): boolean => {
        const state = ignitionState();
        if (state === 'running') return true;
        if (state === 'key') voice.say(`สตาร์ทเครื่องก่อน กด E ค้างเพื่อสตาร์ท แล้วค่อย${what}`, true);
        else voice.say(`ใส่กุญแจก่อน กด Shift T ใส่กุญแจ แล้วกด E ค้างเพื่อสตาร์ท แล้วค่อย${what}`, true);
        return false;
    };

    const finishStarterHold = () => {
        if (starterTimerRef.current === null) return;
        window.clearTimeout(starterTimerRef.current);
        starterTimerRef.current = null;
        try { audio.stopStarter(); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
        voice.say('เครื่องยังไม่ติด กด E ค้างเพื่อสตาร์ท', true);
    };
    const toggleIgnition = () => {
        const state = ignitionState();
        if (state === 'running') { voice.say('กด E ดับเครื่องก่อนถอดกุญแจ', true); return; }
        finishStarterHold();
        try { audio.ignitionKey(state === 'off'); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
        setVehicle({ ignition: state === 'off' ? 'key' : 'off' }, state === 'off' ? 'ใส่กุญแจแล้ว กด E ค้างเพื่อสตาร์ท' : 'ถอดกุญแจออกแล้ว');
    };
    const startEngine = () => {
        const state = ignitionState();
        if (state === 'off') { voice.say('กด Shift T ใส่กุญแจก่อน', true); return; }
        if (state === 'running') {
            try { audio.stopEngine(); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
            driveRef.current?.release();
            setVehicle({ ignition: 'key' }, 'ดับเครื่องแล้ว');
            return;
        }
        if (starterTimerRef.current !== null) return;
        try { audio.beginStarter(); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
        starterTimerRef.current = window.setTimeout(() => {
            starterTimerRef.current = null;
            if (ignitionState() !== 'key' || phaseRef.current !== 'drive') return;
            setVehicle({ ignition: 'running' }, 'เครื่องติดแล้ว');
            try { audio.stopStarter(); audio.startEngine(); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
        }, 850);
    };

    const setVehicle = (patch: Partial<Profile>, line: string) => {
        const next: Profile = { ...profileRef.current, ...patch };
        commit(next);
        voice.say(line, true);
        setUi((n) => n + 1);
    };

    const toggleMeter = () => {
        if (!requireEngine('เปิดหรือปิดมิเตอร์')) return;
        const on = !profileRef.current.meterOn;
        setVehicle({ meterOn: on }, on ? 'เปิดมิเตอร์แล้ว' : 'ปิดมิเตอร์แล้ว ระวังผู้โดยสารไม่ยอมจ่าย');
    };

    const toggleAc = () => {
        if (isBike()) return;
        // เปิดหรือปิดแอร์แล้วต้องได้ยินเสียงแอร์จากด้านหน้า ระดับดังตามแรงลม
        later(() => {
            const ac = profileRef.current.ac;
            try { spatial.acLoop(ac > 0, ac); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
        }, 120);
        if (!requireEngine('เปิดหรือปิดแอร์')) return;
        const ac = profileRef.current.ac;
        if (ac > 0) setVehicle({ ac: 0 }, 'ปิดแอร์แล้ว');
        else setVehicle({ ac: 2 }, 'เปิดแอร์ ระดับกลาง');
    };

    const changeAc = (delta: number) => {
        if (isBike()) return;
        if (!requireEngine('เพิ่มหรือลดแอร์')) return;
        if (profileRef.current.ac <= 0) {
            voice.say('แอร์ปิดอยู่ กด V เปิดแอร์ก่อน แล้วค่อยเพิ่มหรือลด', true);
            return;
        }
        const ac = Math.max(1, Math.min(3, profileRef.current.ac + delta));
        setVehicle({ ac }, acLabel(ac));
        later(() => { try { spatial.acLoop(true, ac); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ } }, 120);
    };

    const openFareSetting = () => {
        if (!requireEngine('ตั้งค่าโดยสาร')) return;
        if (!profileRef.current.meterOn) {
            voice.say('ต้องเปิดมิเตอร์ก่อน กด M เพื่อเปิด แล้วค่อยกด Shift M ตั้งค่าโดยสาร', true);
            return;
        }
        openMenu('fare');
    };

    const toggleWindow = () => {
        if (isBike()) return;
        if (!requireEngine('เปิดหรือปิดหน้าต่าง')) return;
        const open = !profileRef.current.windowOpen;
        // กระจกฝั่งคนขับอยู่ข้างตัวเขา ฝั่งซ้ายคือฝั่งผู้โดยสาร
        try { spatial.windowMove('right', open); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
        ambience.setWindow(open);
        setVehicle({ windowOpen: open }, open ? 'เปิดหน้าต่างแล้ว ได้ยินเสียงถนนกับเสียงคนข้างนอก' : 'ปิดหน้าต่างแล้ว เสียงข้างนอกเงียบลง');
    };

    const openMenu = (which: Overlay) => {
        if (which === 'coffee') resetCoffee();
        // เสียงบรรยากาศในอู่ เปิดตอนเข้าอู่ ปิดตอนออก
        try { audio.garageBed(which === 'garage'); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
        if (which === overlayRef.current) {
            closeMenu();
            return;
        }
        if (which === 'gps' && !driveRef.current) {
            voice.say('ยังไม่มีเส้นทาง จีพีเอสว่างอยู่ เริ่มงานก่อน', true);
            return;
        }
        if (overlayRef.current && overlayRef.current !== which) backRef.current = overlayRef.current;
        openedAtRef.current = performance.now();
        viewRef.current = null;
        overlayRef.current = which;
        setOverlay(which);
        setSel(0);
        setUi((n) => n + 1);
        const data = buildMenu(which, profileRef.current, jobRef.current, tripRef.current, driveRef.current, lastBillRef.current, !!queuedRef.current, offerRef.current, qtyState, coffeeRef.current, coinCoffee, missionListRef.current, adminRef.current);
        if (!data) return;
        if (modeRef.current === 'tts') voice.say(`${data.title} ${data.rows[0]?.text ?? ''}`, false);
        else voice.sayRow(data.title);
    };

    const closeMenu = () => {
        if (!overlayRef.current) return;
        try { audio.garageBed(false); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
        // ปิดเมนูแล้วต้องกลับไปโฟกัสที่ตัวเกม ไม่ใช่ปล่อยโฟกัสหลุดไปที่ตัวหน้าเว็บ
        later(() => { try { appRef.current?.focus(); } catch { /* ไม่เป็นไร */ } }, 0);
        // ออกจากหน้าถามจำนวนเมื่อไร ให้ล้างจำนวนที่พิมพ์ค้างไว้ทุกครั้ง
        if (overlayRef.current === 'qty') setQty({ id: '', count: 0 });
        try { audio.restBed(false); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
        // ปิดหน้าข้อเสนองานด้วยการไม่รับ ใช้เสียงยกเลิกนุ่ม ๆ ไม่ใช่เสียงปิดเมนู
        if (overlayRef.current === 'offer') audio.uiCancel();
        else audio.menuBack();
        if (backRef.current) {
            const prev = backRef.current;
            backRef.current = null;
            overlayRef.current = prev;
            setOverlay(prev);
            setSel(0);
            setUi((n) => n + 1);
            voice.say('ย้อนกลับหนึ่งชั้น', true);
            return;
        }
        viewRef.current = null;
        overlayRef.current = null;
        setOverlay(null);
        setSel(0);
        setUi((n) => n + 1);
        voice.say('ปิดเมนูแล้ว', true);
        if (modeRef.current === 'tts' && phaseRef.current === 'drive') {
            window.setTimeout(() => appRef.current?.focus(), 0);
        }
    };

    const viewRows = () => {
        const view = viewRef.current;
        return view ? view.map((i) => rowsRef.current[i]).filter(Boolean) : rowsRef.current;
    };

    const realIndex = (index: number) => {
        const view = viewRef.current;
        if (!view) return index;
        return view[index] ?? -1;
    };

    const moveSel = (index: number, edge = false) => {
        const rows = viewRows();
        if (!rows.length) return;
        const safe = Math.max(0, Math.min(rows.length - 1, index));
        setSel(safe);
        if (edge) audio.menuEdge();
        else audio.menuMove();
        voice.sayRow(rows[safe]?.text ?? '');
    };

    /** ค้นหารายการในเมนูด้วยตัวอักษรแรกของชื่อ */
    const searchMenu = (latin: string, thai: string) => {
        const rows = rowsRef.current;
        const lower = latin.toLowerCase();
        const hits: number[] = [];
        rows.forEach((row, i) => {
            const key = (row.key || '').toLowerCase();
            const name = rowName(row.text);
            if ((thai && name.indexOf(thai) === 0) || (lower && key && key.indexOf(lower) === 0)) hits.push(i);
        });
        const spoken = thai || lower.toUpperCase();
        if (!hits.length) {
            viewRef.current = null;
            setSel(0);
            setUi((n) => n + 1);
            voice.say(`ไม่มีรายการที่ขึ้นต้นด้วย ${spoken}`, true);
            return;
        }
        viewRef.current = hits;
        setSel(0);
        setUi((n) => n + 1);
        voice.say(`เจอ ${thaiNumber(hits.length)} รายการที่ขึ้นต้นด้วย ${spoken} ${rows[hits[0]].text}`, true);
    };

    const pick = (rawIndex: number) => {
        const now = performance.now();
        if (now - lastPickRef.current < 250) return;
        lastPickRef.current = now;
        const which = overlayRef.current;
        if (!which) return;
        const index = realIndex(rawIndex);
        if (index < 0) return;
        audio.menuEnter();
        if (which === 'accepted') {
            const currentJob = jobRef.current;
            if (!currentJob) return;
            if (index === 0) {
                startTrip(currentJob.pickupLegs, 'pickup', currentJob.pickupNode);
            } else {
                jobRef.current = null;
                setJob(null);
                save(profileRef.current, true);
                voice.say('ยกเลิกงานนี้แล้ว กลับไปที่แอปหาผู้โดยสาร', true);
                later(() => openMenu('app'), 1200);
            }
            return;
        }
        if (which === 'debug') {
            const hours = [6, 12, 17, 18, 20, 22, 2];
            if (index < hours.length) jumpClock(hours[index]);
            else if (index === hours.length) {
                const started = ambience.triggerFlyover();
                voice.say(started ? 'เรียกเครื่องบินผ่านหัวแล้ว ฟังเสียงบนฟ้า' : 'เรียกเครื่องบินไม่ได้ตอนนี้ ต้องอยู่ในรถก่อน', true);
                closeMenu();
            } else if (index === hours.length + 1) {
                jumpPlace('donmueang');
            } else if (index === hours.length + 2) {
                const current = profileRef.current;
                const next = !current.rain;
                commit({ ...current, rain: next });
                voice.say(next ? 'เปิดฝนแล้ว ปุ่มทดสอบ' : 'ปิดฝนแล้ว ปุ่มทดสอบ', true);
                closeMenu();
            } else if (index === hours.length + 3) {
                closeMenu();
                jumpCharter('beach-bangsan');
            } else if (index === hours.length + 4) {
                closeMenu();
                jumpArrive();
            } else if (index === hours.length + 5) {
                closeMenu();
                jumpFoodZone();
            } else if (index === hours.length + 6) {
                closeMenu();
                jumpPlace('silom');
            } else if (index === hours.length + 7) {
                closeMenu();
                jumpPlace('silom');
                later(() => openMenu('coffee'), 1600);
            } else if (index === hours.length + 8) {
                const list = audio.engineSetList();
                const at = list.indexOf(document.documentElement.dataset.engineSet || 'a');
                const next = list[(at + 1) % list.length];
                audio.testEngineSet(next);
                voice.say(`สลับชุดเสียงเครื่องยนต์เป็นชุด ${next} แล้ว ดับเครื่องแล้วสตาร์ทใหม่เพื่อฟัง`, true);
                return;
            } else if (index === hours.length + 9) {
                const before = audio.audioState();
                audio.rebuildAudio();
                const after = audio.audioState();
                voice.say(`สถานะเสียงก่อนสร้างใหม่ ${before} หลังสร้างใหม่ ${after}`, true);
                return;
            } else if (index === hours.length + 10) {
                const next = audio.cycleLockOption();
                voice.say(`สลับชุดเสียงล็อกเป็นชุด ${next} แล้ว กด D เพื่อล็อกหรือปลดล็อกฟังเทียบกัน`, true);
                return;
            } else if (index === hours.length + 11) {
                voice.say(soundSourceReport(), true);
                return;
            } else closeMenu();
            return;
        }
        if (which === 'poi') {
            const here = poisAt(profileRef.current.atNode);
            const poi = here[index];
            if (poi) openPoi(poi);
            else openMenu('app');
            return;
        }
        if (which === 'drive') {
            const item = driveTargets(profileRef.current.atNode)[index];
            if (!item) return;
            driveTo(item.poi);
            return;
        }
        if (which === 'fuel') {
            if (index === 3) { closeMenu(); return; }
            refuel(index);
            return;
        }
        if (which === 'admin') {
            if (index === 0) { adminGiveMoney(); return; }
            if (index === 1) { adminSetLevel(); return; }
            if (index === 2) { void adminSend(); return; }
            closeMenu();
            return;
        }
        if (which === 'data') {
            if (index === 0) { copySave(); return; }
            if (index === 1) { openSaveTab(); return; }
            if (index === 2) { fileRef.current?.click(); return; }
            closeMenu();
            return;
        }
        if (which === 'depot') {
            const owned = profileRef.current.owned && profileRef.current.owned.length ? profileRef.current.owned : ['wave'];
            const id = owned[index];
            if (!id) { closeMenu(); return; }
            takeOutCar(id);
            return;
        }
        if (which === 'showroom') {
            const car = CARS[index];
            if (!car) { closeMenu(); return; }
            buyCar(car.id);
            return;
        }
        if (which === 'help') {
            resolveOutOfFuel(index);
            return;
        }
        if (which === 'coffee') {
            const order = coffeeRef.current;
            const node = profileRef.current.atNode;
            const addons = shopAddons(node);
            if (order.step === 'coin') {
                if (index === 0) {
                    if (profileRef.current.money < 10) {
                        voice.say('เงินไม่พอหยอดเหรียญ ต้องใช้ สิบ บาท', true);
                        audio.menuEdge();
                        return;
                    }
                    audio.coinInsert();
                    voice.say('หยอดเหรียญแล้ว เลือกเมนูได้เลย', true);
                    setCoffee({ ...order, paid: true, step: 'drink' });
                } else {
                    closeMenu();
                }
                return;
            }
            if (order.step === 'drink') {
                const drink = COFFEE_DRINKS[index];
                if (!drink) { closeMenu(); return; }
                setCoffee({ ...order, step: 'sweet', drink: drink.id });
                return;
            }
            if (order.step === 'sweet') {
                if (index >= COFFEE_SWEETS.length) {
                    setCoffee({ ...order, step: 'drink' });
                    return;
                }
                setCoffee({ ...order, step: addons.length ? 'addon' : 'confirm', sweet: index });
                return;
            }
            if (order.step === 'addon') {
                if (index < addons.length) setCoffee({ ...order, step: 'confirm', addon: addons[index].id });
                else if (index === addons.length) setCoffee({ ...order, step: 'confirm', addon: '' });
                else setCoffee({ ...order, step: 'sweet' });
                return;
            }
            if (index === 0) {
                closeMenu();
                brewCoffee();
            } else if (index === 1) {
                resetCoffee();
            } else {
                closeMenu();
            }
            return;
        }
        if (which === 'garage') {
            const upgrade = UPGRADES[index];
            if (!upgrade) {
                closeMenu();
                return;
            }
            buyUpgrade(upgrade.id);
            return;
        }
        if (which === 'missions') {
            const list = missionListRef.current;
            const story = list[index];
            if (!story) {
                // แถวงานที่ยังไม่เปิด: พูดเหตุผลและเวลาที่เปิด ให้รู้ว่ามีงานอยู่จริง ไม่ใช่หายไป
                const now = profileRef.current;
                const closed = closedMissions(isNight(now.minutes), now.minutes);
                if (closed.length) {
                    voice.say(`งานที่ยังไม่เปิดตอนนี้ ${closed.map((item) => `${item.why} ${item.window}`).join(' ต่อไป ')}`, true);
                    return;
                }
                closeMenu();
                return;
            }
            const current = profileRef.current;
            const pickup = nearbyTarget(current.atNode);
            const job: Job = {
                story,
                deadline: 0,
                rider: story.who,
                riders: pickRiders(carOf(current).seats),
                pickupNode: pickup.node,
                pickupMeters: pickup.meters,
                pickupLegs: pickup.legs,
                dropNode: null,
                dropMeters: 0,
                dropLegs: [],
                pref: story.goal === 'calm' ? 'fussy' : pickPref().id,
                charter: null,
                price: 0,
                gov: false,
                bonus: story.bonus,
            };
            offerRef.current = job;
            setOffer(job);
            closeMenu();
            acceptJob();
            return;
        }
        if (which === 'park') {
            if (index === 0) {
                const current = profileRef.current;
                commit({ ...current, energy: Math.min(100, current.energy + 15), minutes: current.minutes + 15 });
                voice.say('นั่งเล่นในสวนแล้ว มีแรงขึ้น เหลือบดูนกบินไปมา', true);
                closeMenu();
            } else {
                closeMenu();
            }
            return;
        }
        if (which === 'rest') {
            if (index === 0) takeRest();
            else closeMenu();
            return;
        }
        if (which === 'done') {
            if (index === 0) { openMenu('app'); return; }
            const bill = lastBillRef.current;
            if (bill) voice.say(`สรุปงาน ค่าโดยสาร ${thaiBaht(bill.fare)} รวม ${thaiBaht(bill.total)}${bill.tip ? ` ทิป ${thaiBaht(bill.tip)}` : ' ไม่มีทิป'} ได้ ${thaiNumber(bill.stars)} ดาว ${bill.onTime ? 'ทันเวลา' : 'สาย'}`, true);
            return;
        }
        if (which === 'app') {
            const selected = viewRows()[index]?.key;
            if (selected === 'onduty' || selected === 'offduty') { toggleDuty(); return; }
            if (selected === 'drive') { openMenu('drive'); return; }
            if (selected === 'coffee') { goCoffee(); return; }
            if (selected === 'depot') { openMenu('depot'); return; }
            if (selected === 'data') { openMenu('data'); return; }
            if (selected === 'achv') { openMenu('achv'); return; }
            if (selected === 'resume') { resumeJob(); return; }
            if (selected === 'dropEarly') { dropPassengerEarly(); return; }
            if (selected === 'admin' && isAdmin) { openMenu('admin'); return; }
            closeMenu();
            return;
        }
        if (which === 'offer') {
            const currentJob = jobRef.current;
            if (currentJob && currentJob.charter) {
                const options = priceOptions(currentJob.charter);
                if (index < options.length) acceptCharter(options[index]);
                else declineJob();
                return;
            }
            if (index === 0) acceptJob();
            else declineJob();
            return;
        }
        if (which === 'inventory') {
            const entry = profileRef.current.bag[index];
            if (entry) useItem(entry.id);
            return;
        }
        if (which === 'shop') {
            const def = shopItems()[index];
            if (def) openQty(def.id);
            return;
        }
        if (which === 'qty') {
            const current = qtyRef.current;
            if (index === 0) {
                if (current.count <= 0) {
                    voice.say('ยังไม่ได้พิมพ์จำนวน พิมพ์ตัวเลขก่อน แล้วกด Enter', true);
                    return;
                }
                const id = current.id;
                const count = current.count;
                setQty({ id: '', count: 0 });
                closeMenu();
                buy(id, count);
            } else {
                setQty({ id: '', count: 0 });
                closeMenu();
                voice.say('ยกเลิกการซื้อแล้ว', true);
            }
            return;
        }
        if (which === 'fare' && index === 0) {
            toggleMeter();
            return;
        }
        const row = rowsRef.current[index];
        if (row && row.key === 'credit-sound') {
            voice.say('เสียงเอฟเฟกต์ของเมนู และเสียงบรรยากาศของสวนสาธารณะ ตลาด โรงพยาบาล และร้านค้า มาจากเว็บไซต์ Pixabay ส่วนชุดเสียงเครื่องยนต์ แตร ประตู เกียร์ ถอยหลัง เติมน้ำมัน เหรียญตู้ และเสียงในอู่ มาจากเว็บไซต์ SoundDino ทั้งสองที่ใช้ภายใต้สัญญาอนุญาตที่ไม่ต้องระบุที่มา แต่เกมนี้ขอขอบคุณไว้ตรงนี้', true);
            return;
        }
        if (row && row.key === 'credit') {
            voice.say('ข้อมูลถนนและตำแหน่งสถานที่ในเกมนี้มาจาก OpenStreetMap ซึ่งสร้างโดยอาสาสมัครทั่วโลก ใช้ภายใต้สัญญาอนุญาต ODbL ของ OpenStreetMap Foundation ขอบคุณอาสาสมัครทุกคนที่ทำให้แผนที่นี้เป็นของทุกคน', true);
            return;
        }
        if (row) voice.say(row.detail, true);
    };

    const modeRef = useRef<VoiceMode>('sr');

    const vehicleCommands = {
        key: toggleIgnition,
        engine: startEngine,
        engineRelease: finishStarterHold,
        releaseBrake: () => setHandbrake(false),
        belt: toggleSeatbelt,
        meter: toggleMeter,
        location: readLocation,
        status: readStatus,
        driverWindow: () => { if (profileRef.current.carId === 'taxi5') toggleWindow(); },
        busDoor: () => { if (profileRef.current.carId === 'ofbus') toggleDoors(); },
    };

    const handleKey = (e: KeyboardEvent): boolean => {
        const code = e.code;
        if (code === 'KeyH' && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) {
            if (overlayRef.current === 'guide') closeMenu();
            else openMenu('guide');
            return true;
        }

        if (code === 'KeyP' && e.shiftKey) {
            togglePause();
            return true;
        }
        if (phaseRef.current === 'drive' && e.shiftKey && code === 'KeyT') { if (!e.repeat) vehicleCommands.key(); return true; }
        if (phaseRef.current === 'drive' && !e.shiftKey && code === 'KeyE') {
            if (!e.repeat) {
                if (ignitionState() === 'running' && autoRef.current) toggleAuto();
                vehicleCommands.engine();
            }
            return true;
        }
        if (phaseRef.current === 'drive' && e.shiftKey && (code === 'KeyQ' || code === 'KeyE')) {
            if (!e.repeat) (code === 'KeyQ' ? vehicleCommands.driverWindow : vehicleCommands.busDoor)();
            return true;
        }
        const which = overlayRef.current;
        if (which) {
            const rows = viewRows();
            const n = rows.length;
            const cur = selRef.current;
            if (code === 'ArrowUp') { moveSel(cur <= 0 ? n - 1 : cur - 1, cur <= 0); return true; }
            if (code === 'ArrowDown') { moveSel(cur >= n - 1 ? 0 : cur + 1, cur >= n - 1); return true; }
            if (code === 'Home') { moveSel(0, true); return true; }
            if (code === 'End') { moveSel(n - 1, true); return true; }
            if (code === 'Space') {
                const row = rows[cur];
                if (row) voice.say(row.detail, true);
                return true;
            }
            if (code === 'Enter' || code === 'NumpadEnter') { pick(cur); return true; }
            if (code === 'Escape') {
                if (viewRef.current) {
                    viewRef.current = null;
                    setSel(0);
                    setUi((n2) => n2 + 1);
                    voice.say('ล้างการค้นหา แสดงทุกรายการแล้ว', true);
                    return true;
                }
                if (which === 'offer') declineJob();
                else closeMenu();
                return true;
            }
            // ในเมนู ตัวอักษรทุกตัวเป็นการค้นหา ไม่เปิดเมนูอื่นทับ
            if (/^Key[A-Z]$/.test(code)) {
                const latin = code.slice(3).toLowerCase();
                const typed = e.key && /[\u0E00-\u0E7F]/.test(e.key) ? e.key : '';
                searchMenu(latin, typed || THAI_KEYS[latin] || '');
                return true;
            }
            if (overlayRef.current === 'qty') {
                const anyDigit = /^(Digit|Numpad)([0-9])$/.exec(code);
                if (anyDigit) {
                    typeQtyDigit(Number(anyDigit[2]));
                    return true;
                }
            }
            const digit = /^(Digit|Numpad)([1-9])$/.exec(code);
            if (digit) {
                audio.numberKey();
                const index = Number(digit[2]) - 1;
                if (index < n) pick(index);
                else audio.menuEdge();
                return true;
            }
            return false;
        }
        if (phaseRef.current !== 'drive') return false;
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyR', 'KeyL'].indexOf(code) >= 0 && profileRef.current.ignition !== 'running') {
            requireEngine('ขับรถ');
            return true;
        }
        const drive = driveRef.current;
        if (code === 'ArrowUp') {
            if (profileRef.current.handbrake) {
                const now = performance.now();
                if (now - handbrakeWarnRef.current > 4000) {
                    handbrakeWarnRef.current = now;
                    voice.say('เบรกมือยังขึ้นอยู่ รถไม่วิ่ง ปลดเบรกมือด้วย B ก่อน', true);
                }
                return true;
            }
            if (profileRef.current.gear === 'N') {
                const now = performance.now();
                if (now - revWarnRef.current > 1200) {
                    revWarnRef.current = now;
                    audio.rev();
                    voice.say('เกียร์ว่างอยู่ เร่งได้แต่รถไม่วิ่ง เปลี่ยนเป็นเกียร์ขับด้วย PageUp', true);
                }
                return true;
            }
            if (drive) drive.press();
            return true;
        }
        if (code === 'ArrowDown') { if (drive) drive.brake(); return true; }
        if (code === 'ArrowLeft') { if (drive) drive.turn('left'); return true; }
        if (code === 'ArrowRight') { if (drive) drive.turn('right'); return true; }
        if (code === 'KeyC' && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) { if (!e.repeat) vehicleCommands.location(); return true; }
        if (code === 'KeyS') { vehicleCommands.status(); return true; }
        if (code === 'KeyF') { fuelReport(); return true; }
        if (code === 'Space') { honk(); return true; }
        if (code === 'Enter' || code === 'NumpadEnter') {
            if (tripRef.current) return false;
            if (poisAt(profileRef.current.atNode).length) {
                openMenu('poi');
                return true;
            }
            openApp();
            return true;
        }
        if (code === 'KeyR') { if (drive) drive.setIndicator('left'); return true; }
        if (code === 'KeyL') { if (drive) drive.setIndicator('right'); return true; }
        if (code === 'KeyN') { openApp(); return true; }
        if (code === 'KeyI') { openMenu('inventory'); return true; }
        if (code === 'KeyG') { openMenu('gps'); return true; }
        if (code === 'KeyY') { openMissions(); return true; }
        if (code === 'KeyT') { reportTime(); return true; }
        if (code === 'KeyA' && e.shiftKey) { openMenu('achv'); return true; }
        if (code === 'KeyA') { toggleAuto(); return true; }
        if (code === 'KeyM' && e.shiftKey) { openFareSetting(); return true; }
        if (code === 'KeyM') { vehicleCommands.meter(); return true; }
        if (isBike() && (['KeyV', 'KeyX', 'KeyZ', 'KeyW', 'KeyD'].includes(code) || (code === 'KeyB' && e.shiftKey))) return true;
        if (code === 'KeyV') { toggleAc(); return true; }
        if (code === 'KeyX') { changeAc(1); return true; }
        if (code === 'KeyZ') { changeAc(-1); return true; }
        if (code === 'KeyW') { toggleWindow(); return true; }
        if (code === 'KeyD') { toggleDoors(); return true; }
        if (code === 'KeyJ' && e.shiftKey) { openMenu('debug'); return true; }
        if (code === 'PageUp') { shiftGear(1); return true; }
        if (code === 'PageDown') { shiftGear(-1); return true; }
        if (code === 'Home') { changeVolume(1); return true; }
        if (code === 'End') { changeVolume(-1); return true; }
        if (code === 'KeyB' && e.shiftKey) { toggleSeatbelt(); return true; }
        if (code === 'KeyB') { toggleHandbrake(); return true; }
        if (code === 'Escape') {
            voice.say('ยังไม่มีเมนูเปิดอยู่ กด I กระเป๋า กด S อ่านสถานะรถ กด F อ่านน้ำมัน กด G จีพีเอส', true);
            return true;
        }
        return false;
    };

    const keyRef = useRef(handleKey);
    keyRef.current = handleKey;

    useEffect(() => {
        const down = (e: KeyboardEvent) => {
            // จำการกดล่าสุดไว้ ใช้ประกอบรายงานเมื่อเกิดข้อผิดพลาด
            try { noteAction(`กด ${e.code || e.key}${overlayRef.current ? ` ในเมนู ${overlayRef.current}` : ' บนถนน'}`); } catch { /* ไม่เป็นไร */ }
            const target = e.target as HTMLElement | null;
            if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
            if (e.ctrlKey || e.altKey || e.metaKey) return;
            if (e.code === 'Tab') return;
            if (keyRef.current(e)) {
                e.preventDefault();
                e.stopPropagation();
            }
        };
        const up = (e: KeyboardEvent) => {
            if (e.code === 'KeyE') { vehicleCommands.engineRelease(); return; }
            if (e.code !== 'ArrowUp') return;
            if (phaseRef.current !== 'drive' || overlayRef.current) return;
            const drive = driveRef.current;
            if (drive) {
                drive.release();
                e.preventDefault();
            }
        };
        document.addEventListener('keydown', down, true);
        document.addEventListener('keyup', up, true);
        window.addEventListener('blur', finishStarterHold);
        return () => {
            document.removeEventListener('keydown', down, true);
            document.removeEventListener('keyup', up, true);
            window.removeEventListener('blur', finishStarterHold);
            if (starterTimerRef.current !== null) window.clearTimeout(starterTimerRef.current);
        };
    }, []);

    const night = isNight(profile.minutes);
    nightRef.current = night;
    const ambiencePhase = timePhase(profile.minutes);
    const raining = !!profile.rain;
    useEffect(() => {
        try { ambience.setRain(raining); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
    }, [raining]);
    useEffect(() => {
        try { ambience.setDayNightLevel(night); ambience.setTimePhase(ambiencePhase); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
    }, [night, ambiencePhase]);

    // ออนดิวตี้และยังไม่มีงาน เกมจะหาผู้โดยสารให้เองเป็นระยะ
    useEffect(() => {
        if (phase !== 'drive' || !profile.onDuty) return;
        if (job || trip || offer || overlay) return;
        const id = window.setInterval(() => {
            if (jobRef.current || tripRef.current || offerRef.current || overlayRef.current) return;
            if (!profileRef.current.onDuty || pausedRef.current) return;
            searchPassengers();
        }, isNight(profileRef.current.minutes) ? 15000 : 7000);
        return () => window.clearInterval(id);
    }, [phase, profile.onDuty, job, trip, offer, overlay]);

    // อัปเดตเสียงบรรยากาศทุกเฟรม แม้รถจอดอยู่ก็ยังต้องอัปเดต ไม่งั้นเสียงสนามบินกับเครื่องบินผ่านหัวจะเงียบตอนจอด
    const tickAmbience = (now: number, drive: any) => {
        if (drive && Math.abs(drive.speed - lastAmbienceSpeed.current) > 4) {
            lastAmbienceSpeed.current = drive.speed;
            try { ambience.setSpeed(drive.speed); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
        }
        try {
            const job = jobRef.current;
            ambience.setAirportNear(!!(job && job.charter && (job.charter as any).airport));
        } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
        try {
            const legs = drive && drive.legs ? drive.legs : [];
            const leg = legs.length ? legs[Math.min(drive.leg, legs.length - 1)] : null;
            const from = leg ? BY_ID.get(leg.from) : null;
            const to = leg ? BY_ID.get(leg.to) : null;
            if (from && to) {
                const t = Math.max(0, Math.min(1, drive.along / Math.max(1, leg.meters)));
                ambience.updatePose(from.lat + (to.lat - from.lat) * t, from.lon + (to.lon - from.lon) * t, bearing(from, to));
            } else {
                // เส้นทางเหมาคันใช้ชื่อถนนจริง ไม่ใช่จุดบนแผนที่กรุงเทพฯ ใช้จุดที่รถอยู่แทน จะได้ไม่เงียบทั้งเที่ยว
                const over = poseOverrideRef.current;
                const here = over || BY_ID.get(profileRef.current.atNode);
                if (here) ambience.updatePose(here.lat, here.lon, 0);
                else ambience.clearPose();
            }
            ambience.update(now);
        } catch { /* เสียงบรรยากาศมีปัญหาก็ไม่ทำให้เกมหยุด */ }
    };

    useEffect(() => {
        let raf = 0;
        let last = performance.now();
        let acc = 0;
        const loop = (now: number) => {
            raf = requestAnimationFrame(loop);
            const dt = Math.min(0.2, Math.max(0, (now - last) / 1000));
            last = now;
            const drive = driveRef.current;
            if (phaseRef.current !== 'drive' || document.hidden) return;
            if ((drive || jobRef.current) && now - checkpointAtRef.current >= 4000) {
                checkpointAtRef.current = now;
                save(profileRef.current, true);
            }
            if (!drive) {
                tickAmbience(now, null);
                return;
            }
            if (pausedRef.current || overlayRef.current) {
                try { audio.engineSpeed(0, 0); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
                return;
            }
            if (autoRef.current) {
                try {
                    const p = profileRef.current;
                    if (p.ignition === 'off') vehicleCommands.key();
                    else if (p.ignition === 'key') vehicleCommands.engine();
                    else if (p.handbrake) vehicleCommands.releaseBrake();
                    else if (!carOf(p).noDoors && !p.seatbelt) vehicleCommands.belt();
                    else if (tripRef.current?.kind === 'drop' && !p.meterOn) vehicleCommands.meter();
                    else autopilotStep(drive);
                } catch { /* ขับเองต่อได้ */ }
            }
            drive.update(dt);
            // น้ำมันลดตามระยะทางจริงระหว่างขับ อัตราเดิมคือ 0.8 เปอร์เซ็นต์ต่อกิโลเมตร
            if (drive.speed > 0) {
                const metersMoved = (drive.speed * 1000 / 3600) * dt;
                fuelAccRef.current += (metersMoved / 1000) * 0.8;
                fuelTickRef.current += dt;
                if (fuelTickRef.current >= 1.5) {
                    fuelTickRef.current = 0;
                    const used = fuelAccRef.current;
                    fuelAccRef.current = 0;
                    const p = profileRef.current;
                    if (used > 0 && p.fuel > 0) {
                        const nextFuel = Math.max(0, p.fuel - used);
                        commit({ ...p, fuel: nextFuel });
                        if (typeof document !== 'undefined') document.documentElement.dataset.fuel = nextFuel.toFixed(1);
                        // เตือนเป็นคำพูดเมื่อข้ามเกณฑ์ ครั้งละครั้ง
                        const marks = [25, 15, 5];
                        for (const mark of marks) {
                            if (nextFuel <= mark && p.fuel > mark && fuelWarnRef.current > mark) {
                                fuelWarnRef.current = mark;
                                voice.say(`น้ำมันเหลือน้อยแล้ว เหลือ ${thaiNumber(mark)} เปอร์เซ็นต์ วิ่งได้อีกประมาณ ${thaiNumber(Math.round(nextFuel / 0.8))} กิโลเมตร`, true);
                                break;
                            }
                        }
                    }
                }
            }
            // นาฬิกาโลกเดินจริง ทุกสิบสองวินาทีจริงเท่ากับหนึ่งนาทีในเกม
            clockAccRef.current += dt;
            if (clockAccRef.current >= 12) {
                const add = Math.floor(clockAccRef.current / 12);
                clockAccRef.current -= add * 12;
                const current = profileRef.current;
                commit({ ...current, minutes: current.minutes + add });
                setUi((n) => n + 1);
            }
            if (drive.speed < 6) slowRef.current += dt;
            elapsedRef.current += dt;
            const activeTrip = tripRef.current;
            if (jobRef.current && activeTrip && activeTrip.kind === 'pickup' && pickupLeftRef.current > 0) {
                pickupLeftRef.current = Math.max(0, pickupLeftRef.current - dt);
                const left = pickupLeftRef.current;
                if (left <= 120 && pickupWarnRef.current < 1) {
                    pickupWarnRef.current = 1;
                    voice.say('เหลือเวลาสองนาที รีบไปรับผู้โดยสาร', true);
                }
                if (left <= 30 && pickupWarnRef.current < 2) {
                    pickupWarnRef.current = 2;
                    voice.say('เหลือเวลาสามสิบวินาที รีบไปรับผู้โดยสาร', true);
                }
                if (left <= 0) {
                    expireRef.current();
                }
            } else if (queuedRef.current && queuedLeftRef.current > 0) {
                queuedLeftRef.current = Math.max(0, queuedLeftRef.current - dt);
                if (queuedLeftRef.current <= 0) {
                    const lost = queuedRef.current;
                    queuedRef.current = null;
                    setQueued(null);
                    const now = profileRef.current;
                    commit({ ...now, stars: Math.max(0, now.stars - 1) });
                    voice.say(`งานที่สอง ${lost.rider} ยกเลิกแล้ว รอนานเกินไป เสียหนึ่งดาว`, true);
                }
            } else if (activeTrip && activeTrip.kind === 'drop' && !queuedRef.current && !offerRef.current && jobRef.current && Math.random() < dt / 90) {
                offerNext(true);
            } else if (activeTrip && activeTrip.kind === 'drop' && !lateWarnRef.current && elapsedRef.current > activeTrip.par) {
                lateWarnRef.current = true;
                voice.say('เลยกำหนดเวลาแล้ว ถ้าถึงช้าจะไม่ได้ทิปและเสียหนึ่งดาว', true);
            }
            try { audio.engineSpeed(drive.speed, drive.snapshot().throttle); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
            try { audio.engineLayersTick(drive.speed, drive.snapshot().throttle, profileRef.current.gear); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
            tickAmbience(now, drive);
            if (arrivedRef.current) {
                arrivedRef.current = false;
                try {
                    arriveCbRef.current();
                } catch (err) {
                    if (typeof document !== 'undefined') document.documentElement.dataset.arriveError = String((err as any) && (err as any).message || err);
                    voice.say('เกิดข้อผิดพลาดตอนถึงที่หมาย กลับไปที่แอปหาผู้โดยสารได้เลย', true);
                    tripRef.current = null;
                    setTrip(null);
                    driveRef.current = null;
                }
            }
            acc += dt;
            if (acc > 0.4) {
                acc = 0;
                setUi((n) => n + 1);
            }
        };
        raf = requestAnimationFrame(loop);
        return () => {
            cancelAnimationFrame(raf);
            try { ambience.stopAmbience(); } catch { /* ปิดไม่ได้ก็ปล่อยไว้ */ }
        };
    }, []);

    useEffect(() => {
        if (sel >= rowsRef.current.length && rowsRef.current.length) setSel(rowsRef.current.length - 1);
    }, [sel, profile.bag.length]);

    const start = (nextMode: VoiceMode) => {
        // ทุกขั้นตอนของการเริ่มเกมต้องไม่ทำให้หน้าพัง ถ้าพลาดให้บันทึกไว้แล้วเล่นต่อได้
        try {
            startInner(nextMode);
        } catch (err) {
            if (typeof document !== 'undefined') {
                document.documentElement.dataset.startError = String((err as any) && (err as any).message || err).slice(0, 300);
            }
            try {
                voice.announce('เริ่มเกมไม่สมบูรณ์ กดปุ่มเริ่มอีกครั้งได้เลย');
            } catch {
                /* ประกาศไม่ได้ก็ไม่เป็นไร */
            }
        }
    };

    /** ฟังประกาศจากผู้ดูแล ในกรอบไฟล์ที่ใช้ SDK ไม่ได้จึงถามเป็นระยะ */
    const pollBroadcasts = async (session: CloudSession) => {
        const result = await listBroadcasts(session);
        if (!result.ok || !result.value.length) return;
        const newest = result.value[0];
        if (!newest || !newest.id) return;
        if (lastBroadcastRef.current === newest.id) return;
        const first = lastBroadcastRef.current === '';
        lastBroadcastRef.current = newest.id;
        if (first) return; // ครั้งแรกแค่จำไว้ ไม่พูดย้อนหลัง
        voice.say(`ประกาศจากผู้ดูแล ${newest.text}`, true);
    };

    const startBroadcastPolling = (session: CloudSession) => {
        if (pollRef.current !== null) window.clearInterval(pollRef.current);
        void pollBroadcasts(session);
        pollRef.current = window.setInterval(() => { const current = sessionRef.current; if (current) void pollBroadcasts(current); }, POLL_INTERVAL_MS);
    };

    /** กระทำของผู้ดูแล ทุกอย่างพูดผลลัพธ์ให้ฟัง */
    const adminGiveMoney = () => {
        const current = profileRef.current;
        const next: Profile = { ...current, money: current.money + 1000 };
        commit(next);
        const line = `ให้เงินเพิ่มหนึ่งพันบาท ตอนนี้มี ${thaiBaht(next.money)}`;
        setAdminLine(line);
        voice.say(line, true);
    };

    const adminSetLevel = () => {
        const current = profileRef.current;
        const level = Math.min(9, current.level + 1);
        commit({ ...current, level });
        const line = `ตั้งระดับเป็น ${thaiNumber(level)} แล้ว`;
        setAdminLine(line);
        voice.say(line, true);
    };

    const adminSend = async () => {
        const session = sessionRef.current;
        if (!session) { voice.say('ยังไม่ได้เข้าสู่ระบบ', true); return; }
        const text = adminText.trim();
        if (!text) { voice.say('ยังไม่ได้พิมพ์ข้อความประกาศ', true); return; }
        const result = await sendBroadcast(session, text);
        const line = result.ok ? 'ส่งประกาศถึงผู้เล่นทุกคนแล้ว' : `ส่งประกาศไม่สำเร็จ ${cloudErrorLine(result.error)}`;
        setAdminLine(line);
        voice.say(line, true);
        if (result.ok) setAdminText('');
    };

    /** เข้าสู่ระบบหรือสมัครใหม่บนคลาวด์ แล้วโหลดเซฟของบัญชีนั้น */
    const runAuth = async (kind: 'signin' | 'create') => {
        const email = loginDraft.trim();
        const password = passDraft;
        const result = kind === 'signin'
            ? await cloudSignIn(email, password)
            : await cloudSignUp(email, password);
        if (!result.ok) {
            const line = cloudErrorLine(result.error);
            setAuthLine(line);
            voice.say(line, true);
            return;
        }
        const session = result.value;
        const display = (nickDraft || email).trim();
        rememberDevice(session, email, display, Date.now() + 45 * 86400000);
        await acceptSession(session, email, display);
    };

    const deviceKey = 'thai-taxi-game.device.v1';
    function rememberDevice(session: CloudSession, email: string, display: string, until: number) {
        try { localStorage.setItem(deviceKey, JSON.stringify({ uid: session.uid, refresh: session.refreshToken, email, display, until })); } catch { /* private browsing or storage unavailable */ }
    }
    function forgetDevice() {
        try { localStorage.removeItem(deviceKey); } catch { /* storage unavailable */ }
    }
    const acceptSession = async (session: CloudSession, email: string, display: string) => {
        sessionRef.current = session;
        const ref: AccountRef = { id: session.uid, login: email, displayName: display };
        accountRef.current = ref;
        setAccount(ref);
        setNameDraft(display);
        setPassDraft('');
        // ผู้ดูแลตัดสินจากเอกสาร admins/{uid} บนเซิร์ฟเวอร์ ไม่ใช่จากอีเมลในไคลเอนต์
        const admin = await checkAdmin(session);
        const adminYes = admin.ok ? admin.value : false;
        adminRef.current = adminYes;
        setIsAdmin(adminYes);
        startBroadcastPolling(session);
        const loaded = await cloudReadSave(session);
        if (loaded.ok && loaded.value) {
            const parsed = applySave(JSON.stringify(loaded.value));
            if (!parsed.record) {
                const line = 'เข้าสู่ระบบแล้ว แต่รูปแบบเซฟบนคลาวด์ไม่ถูกต้อง';
                setAuthLine(line);
                voice.say(line, true);
                setUi((n) => n + 1);
                return;
            }
            const merged = parsed.record.profile as Profile;
            resumeRef.current = (merged as any).resume ?? null;
                profileRef.current = merged;
            setProfile(merged);
            setHasSave(true);
            const line = `เข้าสู่ระบบแล้ว ยินดีต้อนรับ ${display} เซฟบนคลาวด์มีเงิน ${thaiBaht(merged.money)} ระดับ ${thaiNumber(merged.level)} เที่ยว ${thaiNumber(merged.trips)} ครั้ง`;
            setAuthLine(line);
            voice.say(line, true);
            if (recovered) save(merged, true, true);
        } else if (!loaded.ok) {
            const line = `เข้าสู่ระบบแล้ว แต่ยังอ่านเซฟบนคลาวด์ไม่ได้ ${cloudErrorLine(loaded.error)} เริ่มเล่นใหม่ก่อนได้`;
            setAuthLine(line);
            voice.say(line, true);
        } else {
            const line = `เข้าสู่ระบบแล้ว ยินดีต้อนรับ ${display} ยังไม่มีเซฟบนคลาวด์ เริ่มเล่นใหม่ได้เลย`;
            setAuthLine(line);
            voice.say(line, true);
            save(profileRef.current);
        }
        setUi((n) => n + 1);
    };

    useEffect(() => {
        let active = true;
        let refreshing = false;
        const refresh = async () => {
            if (refreshing) return;
            let saved;
            try { saved = JSON.parse(localStorage.getItem(deviceKey) || 'null'); } catch { forgetDevice(); return; }
            if (!saved) return;
            if (typeof saved.until !== 'number' || saved.until <= Date.now() || typeof saved.refresh !== 'string' || typeof saved.uid !== 'string' || typeof saved.email !== 'string' || typeof saved.display !== 'string') { forgetDevice(); return; }
            const previous = sessionRef.current;
            if (previous && (previous.uid !== saved.uid || previous.expiresAt > Date.now() / 1000 + 60)) return;
            refreshing = true;
            try {
                const result = await cloudRefresh(saved.refresh);
                if (!active || sessionRef.current !== previous || !result.ok || result.value.uid !== saved.uid) return;
                rememberDevice(result.value, saved.email, saved.display, saved.until);
                if (previous) sessionRef.current = result.value;
                else await acceptSession(result.value, saved.email, saved.display);
            } finally { refreshing = false; }
        };
        void refresh();
        const timer = window.setInterval(() => { void refresh(); }, 30000);
        return () => { active = false; window.clearInterval(timer); };
    }, []);

    /** เริ่มเกมแล้วพาไปจอดที่อู่รถจริง ๆ เพื่อเลือกคันที่จะขับ */
    const startAtGarage = (nextMode: VoiceMode) => {
        start(nextMode);
        later(() => {
            const list = garages();
            const here = profileRef.current.atNode;
            const near = list
                .map((poi) => ({ poi, meters: routeMeters(route(here, poi.nodeId)) }))
                .sort((a, b) => a.meters - b.meters)[0];
            if (!near) {
                voice.say('ยังหาอู่รถไม่เจอ ลองขับหาดูแล้วกด Enter ที่อู่', true);
                return;
            }
            jumpPlace(near.poi.nodeId);
            const cars = (profileRef.current.owned || ['wave'])
                .map((id) => {
                    const car = CARS.find((item) => item.id === id);
                    return car ? `${car.name} รับได้ ${thaiNumber(car.seats)} คน` : id;
                })
                .join(' และ ');
            voice.say(`ถึงอู่รถแล้ว รถของคุณจอดอยู่ที่นี่ ${cars} กด Enter เพื่อเลือกรถคันที่จะขับ`, true);
            later(() => openMenu('depot'), 1400);
        }, 900);
    };

    const restoreRun = (r: any) => {
        const frame = r?.drive;
        let trip: Trip | null = r?.trip ?? null;
        const job: Job | null = r?.job ?? null;
        const connecting = !!job?.dropNode && (!trip || trip.kind === 'pickup') && !r.pendingBoard;
        if (connecting && job && Array.isArray(job.dropLegs) && job.dropLegs.length) {
            trip = { kind: 'drop', target: job.dropNode!, legs: job.dropLegs,
                meters: job.dropMeters, par: Math.round(job.dropMeters / 9 + 20), charter: !!job.charter };
        }
        if (!trip && !job && !r?.queued) return false;
        if (trip && (!Array.isArray(trip.legs) || !trip.legs.length || typeof trip.target !== 'string')) return false;
        if (trip && !connecting && (!frame || !Number.isInteger(frame.leg) || frame.leg < 0 || frame.leg >= trip.legs.length || !Number.isFinite(frame.along))) return false;
        const current = profileRef.current;
        if (trip) {
            const ev = makeEv();
            const drive = new Drive(trip.legs, { ...ev, speak: () => {} }, Math.round(maxSpeed(current) * (current.rain ? .75 : 1)));
            if (!connecting) for (const k of Object.keys(drive)) {
                if (k !== 'ev' && k !== 'legs' && k !== 'maxSpeed' && typeof drive[k] !== 'function' && Object.prototype.hasOwnProperty.call(frame, k)) drive[k] = frame[k];
            }
            drive.ev = ev;
            drive.fuelNote = ev.fuelNote;
            drive.release();
            drive.handbrake = current.handbrake;
            drive.gear = current.gear;
            drive.setContext(trip.kind === 'drop' ? job?.rider ?? null : null, nodeName(trip.target));
            driveRef.current = drive;
            arrivedRef.current = !!drive.isArrived && !r.pendingBoard;
        }
        tripRef.current = trip; setTrip(trip);
        jobRef.current = job; setJob(job);
        queuedRef.current = r.queued ?? null; setQueued(queuedRef.current);
        pendingBoardRef.current = !!r.pendingBoard;
        elapsedRef.current = connecting ? 0 : Number(r.elapsed) || 0;
        clockAccRef.current = Number(r.clock) || 0;
        pickupLeftRef.current = Number(r.pickup) || 0;
        queuedLeftRef.current = Number(r.queuedLeft) || 0;
        slowRef.current = Number(r.slow) || 0;
        smoothRef.current = Number.isFinite(r.smooth) ? r.smooth : 3;
        fuelAccRef.current = Number(r.fuelAcc) || 0;
        fuelTickRef.current = Number(r.fuelTick) || 0;
        if (job && !trip) openMenu('accepted');
        return true;
    };

    const startInner = (nextMode: VoiceMode) => {
        // จังหวะที่ผู้เล่นกดเริ่ม คือจังหวะเดียวที่ปลดล็อกเสียงทั้งหมด
        // เปิดบริบทเสียงของเกมและของบรรยากาศตรงนี้เลย ทั้งคู่จะได้ทำงานทันทีไม่ต้องรอจังหวะถัดไป
        try { audio.ensure(); } catch { /* เปิดไม่ได้ก็เล่นต่อ */ }
        // รถเริ่มจากศูนย์: ยังไม่ใส่กุญแจ เครื่องดับ เบรกมือขึ้น ยังไม่คาดเข็มขัด ประตูล็อก แอร์ปิด
        const inert = profileRef.current;
        const resumed = restoreRun(resumeRef.current);
        resumeRef.current = null;
        if (!resumed) commit({ ...inert, ignition: 'off', seatbelt: false, handbrake: true, doorsLocked: true, gear: 'D', ac: 0, windowOpen: false });
        try { audio.stopEngine(); } catch { /* ไม่มีเครื่องให้ดับ */ }
        // เสียงต้องไม่บล็อกการเริ่มเกม: เริ่มเกมก่อน แล้วค่อยปลุกเสียงเบื้องหลัง
        later(() => {
            try {
                const state = audio.audioState();
                if (typeof document !== 'undefined') document.documentElement.dataset.audioState = state;
                if (state === 'closed' || state === 'none') audio.rebuildAudio();
            } catch { /* เสียงพังก็เล่นเกมต่อได้ */ }
        }, 250);
        const typed = nameDraft.trim();
        if (typed && typed !== profileRef.current.driverName) {
            commit({ ...profileRef.current, driverName: typed });
        }
        modeRef.current = nextMode;
        voice.setMode(nextMode);
        setMode(nextMode);
        phaseRef.current = 'drive';
        setPhase('drive');
        try {
            audio.setEngine(profileRef.current.carId);
            if (resumed && profileRef.current.ignition === 'running') audio.startEngine();
        } catch {
            // เครื่องเสียงเปิดไม่ได้ก็ยังเล่นได้
        }
        try {
            ambience.startAmbience();
            ambience.setWindow(profileRef.current.windowOpen);
        } catch {
            // เสียงบรรยากาศเปิดไม่ได้ก็ยังเล่นได้
        }
        voice.say('กำลังโหลดเสียง', true);
        const current = profileRef.current;
        if (resumed) {
            const trip = tripRef.current;
            const job = jobRef.current;
            const drive = driveRef.current;
            const left = thaiDistance(drive?.totalLeft ?? 0);
            voice.say(pendingBoardRef.current ? 'กลับมาแล้ว จอดรอผู้โดยสารอยู่ ปลดล็อกประตูก่อน' :
                trip?.kind === 'drop' && job ? `กลับมาแล้ว กำลังส่ง${job.rider} ไป${nodeName(trip.target)} เหลือ ${left}` :
                trip ? `กลับมาแล้ว กำลังเดินทางไป${nodeName(trip.target)} เหลือ ${left}` : `กลับมาแล้ว มีงานของ${job?.rider || 'ผู้โดยสาร'} รออยู่`, true);
            later(() => appRef.current?.focus(), 100);
            return;
        }
        voice.say(`เริ่มงานแล้ว รถ ${carOf(current).name} กด Shift T แล้ว E ค้างเพื่อสตาร์ท กด H เพื่อดูคู่มือ`, true);
        later(() => {
            appRef.current?.focus();
            openMenu('app');
        }, 500);
    };

    const menuData = buildMenu(overlay, profile, job, trip, driveRef.current, lastBillRef.current, !!queued, offer, qtyState, coffeeState, coinCoffee, missionState, isAdmin);
    rowsRef.current = menuData ? menuData.rows : [];
    const drive = driveRef.current;
    const snap = drive ? drive.snapshot() : null;
    const secondsLeft = trip ? Math.max(0, Math.round(trip.par - elapsedRef.current)) : 0;

    return (
        <FileCard>
            <Header
                title="ขับรถส่งผู้โดยสาร"
                fact="เกมเสียง เล่นด้วยคีย์บอร์ด"
                intro="ขับรถส่งผู้โดยสารในกรุงเทพ ฟังเสียงบอกทางแล้วพาผู้โดยสารไปส่ง เกมนี้เล่นด้วยหูและคีย์บอร์ดทั้งหมด"
            />
            <div className="taxi-live" aria-live="assertive" aria-atomic="true">{live.slot === 0 ? live.text : ''}</div>
            <div className="taxi-live" aria-live="assertive" aria-atomic="true">{live.slot === 1 ? live.text : ''}</div>
            <div className="taxi-live" aria-live="polite" aria-atomic="true">{polite}</div>

            {phase === 'home' ? (
                <Group label="เริ่มเกม" heading>
                    <p>เลือกวิธีอ่านก่อนเริ่ม เกมพูดเองด้วยเสียงไทยของเบราว์เซอร์ หรือให้โปรแกรมอ่านหน้าจออ่านทุกประโยคแทน ถ้าเครื่องไม่มีเสียงไทย ให้เลือกแบบที่สอง</p>
                    <label className="taxi-field" htmlFor="taxi-nick">ชื่อเล่นที่ให้เกมเรียกคุณ</label>
                    <input
                        id="taxi-nick"
                        className="taxi-input"
                        type="text"
                        aria-describedby="taxi-nick-help"
                        value={nickDraft}
                        placeholder="ชื่อเล่น"
                        onFocus={() => voice.say(nickDraft ? `ช่องชื่อเล่น มีข้อความว่า ${nickDraft}` : 'ช่องชื่อเล่น ยังว่างอยู่ ชื่อนี้ใช้เป็นชื่อที่เกมเรียกคุณ', false)}
                        onChange={(event) => setNickDraft(event.target.value)}
                    />
                    <p id="taxi-nick-help">ชื่อเล่นนี้เป็นชื่อที่เกมใช้เรียกคุณ เปลี่ยนภายหลังได้ ไม่เกี่ยวกับบัญชี</p>
                    <label className="taxi-field" htmlFor="taxi-login">อีเมลที่ใช้เข้าสู่ระบบ</label>
                    <input
                        id="taxi-login"
                        className="taxi-input"
                        type="text"
                        autoComplete="username"
                        aria-describedby="taxi-login-help"
                        value={loginDraft}
                        placeholder="อีเมล"
                        onFocus={() => voice.say(loginDraft ? `ช่องชื่อเล่น มีข้อความว่า ${loginDraft}` : 'ช่องชื่อเล่น ยังว่างอยู่ พิมพ์ชื่อเล่นของคุณ', false)}
                        onChange={(event) => setLoginDraft(event.target.value)}
                    />
                    <p id="taxi-login-help">อีเมลนี้ใช้เข้าสู่ระบบ ถ้าลืมรหัสผ่านจะกู้คืนได้ทางอีเมล</p>
                    <label className="taxi-field" htmlFor="taxi-pass">รหัสผ่าน</label>
                    <input
                        id="taxi-pass"
                        className="taxi-input"
                        type="password"
                        autoComplete="current-password"
                        aria-describedby="taxi-pass-help"
                        value={passDraft}
                        placeholder="รหัสผ่าน"
                        onFocus={() => voice.say(passDraft ? 'ช่องรหัสผ่าน มีรหัสพิมพ์อยู่แล้ว' : 'ช่องรหัสผ่าน ยังว่างอยู่', false)}
                        onChange={(event) => setPassDraft(event.target.value)}
                    />
                    <p id="taxi-pass-help">รหัสผ่านใช้อย่างน้อยสี่ตัวอักษร เก็บแบบเข้ารหัสไว้ ไม่ได้เก็บเป็นข้อความธรรมดา</p>
                    <div className="taxi-buttons">
                        <button type="button" className="taxi-button" aria-label="เข้าสู่ระบบด้วยอีเมลและรหัสผ่าน" onClick={() => { void runAuth('signin'); }}>เข้าสู่ระบบ</button>
                        <button type="button" className="taxi-button" aria-label="สร้างบัญชีใหม่ด้วยอีเมลและรหัสผ่านนี้" onClick={() => { void runAuth('create'); }}>สร้างบัญชีใหม่</button>
                    </div>
                    {authLine ? <p aria-live="polite">{authLine}</p> : null}
                    {account ? <><p>{`ลงชื่อไว้แล้วในชื่อ ${account.displayName}`}</p><button type="button" className="taxi-button" onClick={() => { forgetDevice(); window.location.reload(); }}>ออกจากระบบและลืมอุปกรณ์นี้</button></> : null}
                    <p>เบราว์เซอร์นี้จำการเข้าสู่ระบบไว้สูงสุด 45 วัน อย่าใช้บนเครื่องสาธารณะ</p>
                    <div className="taxi-buttons">
                        <button type="button" className="taxi-button" onClick={() => (accountRef.current ? start('tts') : voice.say('เข้าสู่ระบบหรือสร้างบัญชีก่อน แล้วค่อยกดเริ่ม', true))}>เริ่ม ใช้เสียงพูดของเบราว์เซอร์</button>
                        <button type="button" className="taxi-button" onClick={() => (accountRef.current ? start('sr') : voice.say('เข้าสู่ระบบหรือสร้างบัญชีก่อน แล้วค่อยกดเริ่ม', true))}>เริ่ม ให้โปรแกรมอ่านหน้าจออ่าน</button>
                        <button type="button" className="taxi-button" aria-label="ไปที่อู่รถของฉัน เพื่อเลือกรถคันที่จะออกรถวันนี้" onClick={() => (accountRef.current ? startAtGarage(mode === 'tts' ? 'tts' : 'sr') : voice.say('เข้าสู่ระบบหรือสร้างบัญชีก่อน แล้วค่อยกดไปที่อู่รถ', true))}>ไปที่อู่รถของฉัน</button>
                    </div>
                    {hasSave ? <p>มีเซฟเดิมอยู่ เงิน {thaiBaht(profile.money)} เลเวล {thaiNumber(profile.level)} เที่ยวที่แล้วเล่นไว้ {thaiNumber(profile.trips)} เที่ยว</p> : null}
                    <p>กด H หรือปุ่มช่วยเหลือเพื่อดูวิธีเล่น</p>
                </Group>
            ) : (
                <Group label="เกม" heading>
                    <div className="taxi-app" role="application" aria-roledescription="เกม" aria-label="ขับรถส่งผู้โดยสาร" tabIndex={0} ref={appRef}>
                        {overlay === 'admin' ? (
                            <div className="taxi-field">
                                <label htmlFor="taxi-broadcast">ข้อความประกาศถึงผู้เล่นทุกคน</label>
                                <input
                                    id="taxi-broadcast"
                                    className="taxi-input"
                                    type="text"
                                    value={adminText}
                                    aria-describedby="taxi-broadcast-help"
                                    onFocus={() => voice.say(adminText ? `ช่องประกาศ มีข้อความว่า ${adminText}` : 'ช่องประกาศ ยังว่างอยู่', false)}
                                    onChange={(event) => setAdminText(event.target.value)}
                                />
                                <p id="taxi-broadcast-help">พิมพ์ข้อความแล้วกลับไปที่เมนู เลือกส่งประกาศถึงผู้เล่นทุกคน{adminLine ? ` ${adminLine}` : ''}</p>
                            </div>
                        ) : null}
                        <input
                            ref={fileRef}
                            type="file"
                            accept="application/json,.json"
                            aria-label="เลือกไฟล์เซฟที่จะนำเข้า"
                            style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}
                            onChange={(event) => {
                                const file = event.target.files && event.target.files[0] ? event.target.files[0] : null;
                                importSave(file);
                                event.target.value = '';
                            }}
                        />
                        <p className="taxi-status">{snap ? `ความเร็ว ${thaiSpeed(snap.speed)} กิโลเมตรต่อชั่วโมง ${snap.label} อีก ${thaiDistance(Math.max(0, snap.toTurn))}` : 'ยังไม่มีเส้นทาง'}</p>
                        <p className="taxi-status">{`เงิน ${thaiBaht(profile.money)} เวลา ${thaiClock(profile.minutes)} น้ำมัน ${thaiNumber(Math.round(profile.fuel))} เปอร์เซ็นต์ ${profile.onDuty ? 'ออนดิวตี้' : 'ออฟดิวตี้'} ${isNight(profile.minutes) ? 'กลางคืน' : 'กลางวัน'} เกียร์${profile.gear === 'D' ? 'ขับ' : profile.gear === 'N' ? 'ว่าง' : 'ถอย'} เสียง ${thaiNumber(Math.round(profile.volume * 10))} ${carOf(profile).noDoors ? '' : `ประตู${profile.doorsLocked ? 'ล็อก' : 'ปลดล็อก'} `}${profile.handbrake ? 'เบรกมือขึ้น' : 'เบรกมือลง'} ${carOf(profile).noDoors ? '' : (profile.seatbelt ? 'คาดเข็มขัดแล้ว ' : 'ยังไม่คาดเข็มขัด ')}ดาวรวม ${thaiNumber(profile.stars)} ดวง ความไว้ใจ ${thaiNumber(profile.trust)}${paused ? ' หยุดชั่วคราว' : ''}${auto ? ' ออโตไพลอตเปิด' : ''}`}</p>
                        <p className="taxi-status">{`${ignitionText(profile.ignition)} ${profile.meterOn ? 'มิเตอร์เปิด' : 'มิเตอร์ปิด'} ${carOf(profile).noDoors ? '' : `${acLabel(profile.ac)} ${profile.windowOpen ? 'หน้าต่างเปิด' : 'หน้าต่างปิด'}`}`}</p>
                        <p className="taxi-status">{trip ? (trip.kind === 'pickup' && pickupLeftRef.current > 0 ? `งานนี้ ไปรับผู้โดยสาร ที่ ${nodeName(trip.target)} เหลือเวลารับ ${thaiNumber(Math.round(pickupLeftRef.current))} วินาที` : `งานนี้ ไปส่งผู้โดยสาร ที่ ${nodeName(trip.target)} เหลือเวลาส่ง ${thaiNumber(secondsLeft)} วินาที`) : 'ยังไม่มีงานที่จับเวลา'}</p>
                        {needsNote(profile) ? <p className="taxi-status">{`สภาพคุณ ${needsNote(profile)}`}</p> : null}
                        {menuData ? (
                            <Menu
                                title={menuData.title}
                                rows={viewRows()}
                                sel={sel}
                                srMode={mode === 'sr'}
                                onSel={(index) => {
                                    if (index === selRef.current) return;
                                    try { audio.uiMove(); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
                                    setSel(index);
                                    voice.sayRow(rowsRef.current[index]?.text ?? '');
                                }}
                                onPick={pick}
                            />
                        ) : null}
                        <div className="taxi-pad" role="group" aria-label="ปุ่มควบคุมบนจอ ใช้แทนคีย์บอร์ดได้ทุกปุ่ม">
                            <button type="button" className="taxi-button" aria-label="ใส่หรือถอดกุญแจ ปุ่ม Shift T" onClick={toggleIgnition}>กุญแจ</button>
                            <button type="button" className="taxi-button" aria-label={profile.ignition === 'running' ? 'ดับเครื่อง ปุ่ม E' : 'สตาร์ทเครื่อง กด E ค้าง'} onClick={() => startEngine()}>สตาร์ทหรือดับเครื่อง</button>
                            <button type="button" className="taxi-button" aria-label="คันเร่ง ปุ่มลูกศรขึ้น" onClick={() => { driveRef.current?.press(); }}>คันเร่ง</button>
                            <button type="button" className="taxi-button" aria-label="เบรก ปุ่มลูกศรลง" onClick={() => { driveRef.current?.brake(); }}>เบรก</button>
                            <button type="button" className="taxi-button" aria-label="เลี้ยวซ้าย ปุ่มลูกศรซ้าย" onClick={() => { driveRef.current?.turn('left'); }}>เลี้ยวซ้าย</button>
                            <button type="button" className="taxi-button" aria-label="เลี้ยวขวา ปุ่มลูกศรขวา" onClick={() => { driveRef.current?.turn('right'); }}>เลี้ยวขวา</button>
                            <button type="button" className="taxi-button" aria-label="ไฟเลี้ยวซ้าย ปุ่ม R" onClick={() => { driveRef.current?.setIndicator('left'); }}>ไฟเลี้ยวซ้าย</button>
                            <button type="button" className="taxi-button" aria-label="ไฟเลี้ยวขวา ปุ่ม L" onClick={() => { driveRef.current?.setIndicator('right'); }}>ไฟเลี้ยวขวา</button>
                            <button type="button" className="taxi-button" aria-label="อ่านตำแหน่งและเส้นทาง ปุ่ม C" onClick={readLocation}>ตำแหน่งและเส้นทาง</button>
                            <button type="button" className="taxi-button" aria-label="อ่านสถานะรถ ปุ่ม S" onClick={readStatus}>อ่านสถานะรถ</button>
                            <button type="button" className="taxi-button" aria-label="อ่านน้ำมันที่เหลือและระยะที่วิ่งได้ ปุ่ม F" onClick={fuelReport}>อ่านน้ำมัน</button>
                            <button type="button" className="taxi-button" aria-label="แตร ปุ่ม Space" onClick={honk}>แตร</button>
                            {!carOf(profile).noDoors && <button type="button" className="taxi-button" aria-label={`ประตู ปุ่ม D${profile.carId === 'ofbus' ? ' หรือ Shift E' : ''} ตอนนี้${profile.doorsLocked ? 'ล็อกอยู่ กดเพื่อปลดล็อก' : 'ปลดล็อกอยู่ กดเพื่อล็อก'}`} onClick={toggleDoors}>{profile.doorsLocked ? 'ปลดล็อกประตู' : 'ล็อกประตู'}</button>}
                            <button type="button" className="taxi-button" aria-label={`เบรกมือ ปุ่ม B ตอนนี้${profile.handbrake ? 'ขึ้นอยู่ กดเพื่อปลด' : 'ลงอยู่ กดเพื่อดึงขึ้น'}`} onClick={toggleHandbrake}>{profile.handbrake ? 'ปลดเบรกมือ' : 'ดึงเบรกมือ'}</button>
                            {!carOf(profile).noDoors && <button type="button" className="taxi-button" aria-label={`เข็มขัดนิรภัย ปุ่ม Shift B ตอนนี้${profile.seatbelt ? 'คาดอยู่ กดเพื่อปลด' : 'ยังไม่คาด กดเพื่อคาด'}`} onClick={toggleSeatbelt}>{profile.seatbelt ? 'ปลดเข็มขัด' : 'คาดเข็มขัด'}</button>}
                            <button type="button" className="taxi-button" aria-label="เปิดแอปหาผู้โดยสาร ปุ่ม N หรือ Enter" onClick={openApp}>แอปหาผู้โดยสาร</button>
                            <button type="button" className="taxi-button" onClick={() => openMenu('guide')} aria-label="ช่วยเหลือ ปุ่ม H">ช่วยเหลือ</button>
                            <button type="button" className="taxi-button" aria-label="กระเป๋า ปุ่ม I" onClick={() => openMenu('inventory')}>กระเป๋า</button>
                            <button type="button" className="taxi-button" aria-label="จีพีเอส ปุ่ม G" onClick={() => openMenu('gps')}>จีพีเอส</button>
                            <button type="button" className="taxi-button" aria-label="ภารกิจที่รับได้ ปุ่ม Y" onClick={openMissions}>ภารกิจ</button>
                            <button type="button" className="taxi-button" aria-label="ความสำเร็จและเครดิต ปุ่ม Shift A" onClick={() => openMenu('achv')}>ความสำเร็จ</button>
                            <button type="button" className="taxi-button" aria-label="ความสำเร็จและเครดิต ปุ่ม Shift A" onClick={() => openMenu('achv')}>ความสำเร็จ</button>
                            <button type="button" className="taxi-button" aria-label={`เกียร์ ปุ่ม PageUp ขึ้น PageDown ลง ตอนนี้เกียร์${profile.gear === 'D' ? 'ขับ' : profile.gear === 'N' ? 'ว่าง' : 'ถอย'}`} onClick={() => shiftGear(1)}>เกียร์ {profile.gear === 'D' ? 'ขับ' : profile.gear === 'N' ? 'ว่าง' : 'ถอย'}</button>
                            <button type="button" className="taxi-button" aria-label={`ระดับเสียง ปุ่ม Home ขึ้น End ลง ตอนนี้ ${thaiNumber(Math.round(profile.volume * 10))} จากสิบ`} onClick={() => changeVolume(1)}>เสียง {thaiNumber(Math.round(profile.volume * 10))}</button>
                            <button type="button" className="taxi-button" aria-label={`ออโตไพลอต ปุ่ม A ตอนนี้${auto ? 'เปิดอยู่ กดเพื่อปิด' : 'ปิดอยู่ กดเพื่อเปิด'}`} onClick={toggleAuto}>{auto ? 'ปิดออโตไพลอต' : 'เปิดออโตไพลอต'}</button>
                            <button type="button" className="taxi-button" aria-label="รายงานเวลา ปุ่ม T" onClick={reportTime}>รายงานเวลา</button>
                            <button type="button" className="taxi-button" aria-label={`เปิดหรือปิดมิเตอร์ ปุ่ม M ตอนนี้${profile.meterOn ? 'เปิดอยู่' : 'ปิดอยู่'}`} onClick={toggleMeter}>มิเตอร์</button>
                            <button type="button" className="taxi-button" aria-label="ตั้งค่าโดยสาร ปุ่ม Shift M" onClick={openFareSetting}>ตั้งค่าโดยสาร</button>
                            {!carOf(profile).noDoors && <button type="button" className="taxi-button" aria-label={`เปิดหรือปิดแอร์ ปุ่ม V ตอนนี้${acLabel(profile.ac)}`} onClick={toggleAc}>แอร์</button>}
                            {!carOf(profile).noDoors && <button type="button" className="taxi-button" aria-label="เพิ่มแอร์ ปุ่ม X" onClick={() => changeAc(1)}>เพิ่มแอร์</button>}
                            {!carOf(profile).noDoors && <button type="button" className="taxi-button" aria-label="ลดแอร์ ปุ่ม Z" onClick={() => changeAc(-1)}>ลดแอร์</button>}
                            {!carOf(profile).noDoors && <button type="button" className="taxi-button" aria-label={`เปิดหรือปิดหน้าต่าง ปุ่ม W${profile.carId === 'taxi5' ? ' หรือ Shift Q' : ''} ตอนนี้${profile.windowOpen ? 'เปิดอยู่' : 'ปิดอยู่'}`} onClick={toggleWindow}>หน้าต่าง</button>}
                            <button type="button" className="taxi-button" aria-label={`หยุดชั่วคราว ปุ่ม Shift P ตอนนี้${paused ? 'หยุดอยู่' : 'เล่นอยู่'}`} onClick={togglePause}>หยุดชั่วคราว</button>
                            <button type="button" className="taxi-button" aria-label="ปิดเมนู ปุ่ม Escape" onClick={closeMenu}>ปิดเมนู</button>
                        </div>
                    </div>

                </Group>
            )}

            <Group label="บันทึกเสียงพูดล่าสุด" heading>
                <p>ทุกประโยคที่เกมพูดถูกบันทึกไว้ที่นี่ ใหม่สุดอยู่บนสุด ใช้ตรวจได้ว่าเกมพูดอะไรออกไปโดยไม่ต้องฟัง</p>
                {logLines.length ? (
                    <ol className="taxi-log">
                        {logLines.map((line, index) => <li key={`${index}-${line}`}>{line}</li>)}
                    </ol>
                ) : <p>ยังไม่มีเสียงพูด</p>}
            </Group>

            <Closing>ร้านค้า อู่รถ โชว์รูม ปั๊มน้ำมัน และที่พัก อยู่บนแผนที่ ขับไปถึงแล้วกด Enter เพื่อเข้า เกมพูดเองด้วยเสียงไทยของเบราว์เซอร์ หรือให้โปรแกรมอ่านหน้าจออ่านแทนได้</Closing>
        </FileCard>
    );
}
