// สถานที่จริงบนแผนที่ ต้องขับไปถึงแล้วกด Enter จึงจะใช้บริการได้
// ร้านค้า อู่รถ โชว์รูม ที่พัก และปั๊มน้ำมัน กระจายอยู่หลายจุด ไม่กระจุกที่เดียว
import { NODES, route, routeMeters } from './world';

export type PoiKind = 'store' | 'garage' | 'rest' | 'showroom' | 'fuel' | 'coffee' | 'airport' | 'park';

export type Poi = { id: string; kind: PoiKind; nodeId: string; name: string };

const BASE: Poi[] = [
    { id: 'store-silom', kind: 'store', nodeId: 'silom', name: 'ร้านค้าสีลม' },
    { id: 'store-chatuchak', kind: 'store', nodeId: 'chatuchak', name: 'ร้านค้าจตุจักร' },
    { id: 'store-bangna', kind: 'store', nodeId: 'bangna', name: 'ร้านค้าบางนา' },
    { id: 'store-ratchathewi', kind: 'store', nodeId: 'ratchathewi', name: 'ร้านค้าราชเทวี' },
    { id: 'garage-ladprao', kind: 'garage', nodeId: 'ladprao', name: 'อู่รถลาดพร้าว' },
    { id: 'garage-wongwian', kind: 'garage', nodeId: 'wongwian', name: 'อู่รถวงเวียนใหญ่' },
    { id: 'garage-ramkhamhaeng', kind: 'garage', nodeId: 'ramkhamhaeng', name: 'อู่รถรามคำแหง' },
    { id: 'showroom-asok', kind: 'showroom', nodeId: 'asok', name: 'โชว์รูมรถอโศก' },
    { id: 'showroom-bangna', kind: 'showroom', nodeId: 'bangna', name: 'โชว์รูมรถบางนา' },
    { id: 'rest-donmueang', kind: 'rest', nodeId: 'donmueang', name: 'ที่พักดอนเมือง' },
    { id: 'rest-bangkhae', kind: 'rest', nodeId: 'bangkhae', name: 'ที่พักบางแค' },
    { id: 'rest-onnut', kind: 'rest', nodeId: 'onnut', name: 'ที่พักอ่อนนุช' },
    { id: 'fuel-dindaeng', kind: 'fuel', nodeId: 'dindaeng', name: 'ปั๊มน้ำมันดินแดง' },
    { id: 'fuel-ladprao', kind: 'fuel', nodeId: 'ladprao', name: 'ปั๊มน้ำมันลาดพร้าว' },
    { id: 'fuel-bangna', kind: 'fuel', nodeId: 'bangna', name: 'ปั๊มน้ำมันบางนา' },
    { id: 'fuel-talatphlu', kind: 'fuel', nodeId: 'talat phlu', name: 'ปั๊มน้ำมันตลาดพลู' },
    { id: 'fuel-donmueang', kind: 'fuel', nodeId: 'donmueang', name: 'ปั๊มน้ำมันดอนเมือง' },
    { id: 'fuel-suwannaphum', kind: 'fuel', nodeId: 'suwannaphum', name: 'ปั๊มน้ำมันสุวรรณภูมิ' },
    { id: 'fuel-minburi', kind: 'fuel', nodeId: 'minburi', name: 'ปั๊มน้ำมันมีนบุรี' },
    { id: 'fuel-bangkhae', kind: 'fuel', nodeId: 'bangkhae', name: 'ปั๊มน้ำมันบางแค' },
    { id: 'fuel-hualamphong', kind: 'fuel', nodeId: 'hualamphong', name: 'ปั๊มน้ำมันหัวลำโพง' },
    { id: 'park-lumphini', kind: 'park', nodeId: 'silom', name: 'สวนลุมพินี' },
    { id: 'park-chatuchak', kind: 'park', nodeId: 'chatuchak', name: 'สวนจตุจักร' },
    { id: 'park-benjakitti', kind: 'park', nodeId: 'asok', name: 'สวนเบญจกิติ' },
    { id: 'park-ladprao', kind: 'park', nodeId: 'ladprao', name: 'สวนสาธารณะลาดพร้าว' },
    { id: 'park-bangna', kind: 'park', nodeId: 'bangna', name: 'สวนหลวงพระรามเก้า' },
    { id: 'park-onnut', kind: 'park', nodeId: 'onnut', name: 'สวนอ่อนนุช' },
    { id: 'airport-donmueang', kind: 'airport', nodeId: 'donmueang', name: 'ท่าอากาศยานดอนเมือง' },
    { id: 'airport-suwannaphum', kind: 'airport', nodeId: 'suwannaphum', name: 'ท่าอากาศยานสุวรรณภูมิ' },
];

// เพิ่มปั๊มน้ำมันและร้านค้าให้ครบทุกย่าน เพื่อให้ขับจากที่ไหนก็เจอของใช้ใกล้ ๆ
const extra: Poi[] = [];
{
    const haveFuel = new Set(BASE.filter((poi) => poi.kind === 'fuel').map((poi) => poi.nodeId));
    const haveStore = new Set(BASE.filter((poi) => poi.kind === 'store').map((poi) => poi.nodeId));
    const haveGarage = new Set(BASE.filter((poi) => poi.kind === 'garage').map((poi) => poi.nodeId));
    for (const node of NODES) {
        if (node.id.indexOf('place_') === 0) continue;
        if (!haveFuel.has(node.id)) extra.push({ id: `fuel-${node.id}`, kind: 'fuel', nodeId: node.id, name: `ปั๊มน้ำมัน${node.name}` });
        if (!haveStore.has(node.id)) extra.push({ id: `store-${node.id}`, kind: 'store', nodeId: node.id, name: `ร้านค้า${node.name}` });
        if (!haveGarage.has(node.id)) extra.push({ id: `garage-${node.id}`, kind: 'garage', nodeId: node.id, name: `อู่รถ${node.name}` });
    }
}

export const POIS: Poi[] = [...BASE, ...extra];

/** จุดหมายที่ขับไปเองได้ เรียงจากใกล้ไปไกล เอาแปดที่ใกล้ที่สุด */
export function driveTargets(from: string): { poi: Poi; meters: number }[] {
    const all = POIS
        .map((poi) => ({ poi, meters: poi.nodeId === from ? 0 : routeMeters(route(from, poi.nodeId)) }))
        .filter((item) => item.poi.nodeId === from || item.meters > 0)
        .sort((a, b) => a.meters - b.meters);
    // ต้องมีทุกประเภทอย่างน้อยหนึ่งที่ ถึงจะไกลกว่าที่อื่นก็ต้องขึ้นในรายการ
    const kinds: PoiKind[] = ['store', 'showroom', 'garage', 'rest', 'fuel', 'airport'];
    const picked: { poi: Poi; meters: number }[] = [];
    for (const kind of kinds) {
        const found = all.find((item) => item.poi.kind === kind);
        if (found) picked.push(found);
    }
    for (const item of all) {
        if (picked.length >= 8) break;
        if (picked.indexOf(item) < 0) picked.push(item);
    }
    return picked.sort((a, b) => a.meters - b.meters).slice(0, 8);
}

export function poisAt(nodeId: string): Poi[] {
    return POIS.filter((poi) => poi.nodeId === nodeId);
}

export function garages(): Poi[] {
    return POIS.filter((poi) => poi.kind === 'garage');
}

export function fuelStations(): Poi[] {
    return POIS.filter((poi) => poi.kind === 'fuel');
}

export function poiLabel(kind: PoiKind): string {
    if (kind === 'store') return 'ร้านค้า';
    if (kind === 'garage') return 'อู่รถ';
    if (kind === 'rest') return 'ที่พัก';
    if (kind === 'showroom') return 'โชว์รูมรถ';
    if (kind === 'fuel') return 'ปั๊มน้ำมัน';
    if (kind === 'airport') return 'สนามบิน';
    if (kind === 'park') return 'สวนสาธารณะ';
    return 'ร้านกาแฟ';
}

export const FUEL_PRICE = 38;

/** ย่านที่ใช้เป็นจุดเกิดได้ ทุกย่านมีปั๊ม ร้านค้า และอู่รถอยู่ในตัว */
export const SPAWN_NODES: string[] = (() => {
    const showrooms = POIS.filter((poi) => poi.kind === 'showroom').map((poi) => poi.nodeId);
    const ids: string[] = [];
    for (const poi of POIS) {
        if (poi.kind !== 'fuel') continue;
        if (poi.nodeId.indexOf('place_') === 0) continue;
        if (showrooms.indexOf(poi.nodeId) >= 0) continue;
        if (ids.indexOf(poi.nodeId) < 0) ids.push(poi.nodeId);
    }
    return ids;
})();

export function randomSpawn(): string {
    return SPAWN_NODES[Math.floor(Math.random() * SPAWN_NODES.length)] ?? 'silom';
}
