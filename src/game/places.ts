// สถานที่จริงหกสิบสองแห่งจากข้อมูลที่ค้นมา ใช้แทนจุดย่านเดิมเมื่อมีที่ใกล้กว่า
// ข้อมูลไม่ได้ให้เส้นถนนระหว่างสถานที่ เราจึงต่อกราฟด้วยระยะทางจริงระหว่างสถานที่ที่ใกล้กัน
// และต่อเข้าจุดย่านเดิมที่อยู่ใกล้ที่สุด ชื่อถนนที่ประกาศจึงเป็นชื่อเขต ไม่ใช่ชื่อถนนที่รังวัดมา
// ตรงนี้ผมบอกตรง ๆ ว่าเป็นกราฟโดยประมาณ ไม่ใช่โครงข่ายถนนที่รังวัดจริง
import { addLink, addNode, BY_ID, NODES } from './world';

export type Place = { id: string; name: string; district: string; lat: number; lon: number; category: string };

export const PLACES: Place[] = [
    { id: 'victory_monument', name: 'อนุสาวรีย์ชัยสมรภูมิ', district: 'ราชเทวี', lat: 13.764911, lon: 100.538285, category: 'จุดสำคัญ' },
    { id: 'democracy', name: 'อนุสาวรีย์ประชาธิปไตย', district: 'พระนคร', lat: 13.756712, lon: 100.501844, category: 'จุดสำคัญ' },
    { id: 'sanamluang', name: 'สนามหลวง', district: 'พระนคร', lat: 13.755869, lon: 100.49328, category: 'จุดสำคัญ' },
    { id: 'watphrakaew', name: 'วัดพระศรีรัตนศาสดาราม (วัดพระแก้ว)', district: 'พระนคร', lat: 13.751644, lon: 100.492704, category: 'วัด' },
    { id: 'watpho', name: 'วัดพระเชตุพน (วัดโพธิ์)', district: 'พระนคร', lat: 13.746424, lon: 100.492773, category: 'วัด' },
    { id: 'watarun', name: 'วัดอรุณราชวราราม', district: 'บางกอกใหญ่', lat: 13.743865, lon: 100.488444, category: 'วัด' },
    { id: 'thatein', name: 'ท่าเตียน', district: 'พระนคร', lat: 13.750129, lon: 100.487994, category: 'จุดสำคัญ' },
    { id: 'khaosan', name: 'ถนนข้าวสาร', district: 'พระนคร', lat: 13.758902, lon: 100.497242, category: 'ย่านกลางคืน' },
    { id: 'yaowarat', name: 'เยาวราช', district: 'สัมพันธวงศ์', lat: 13.737379, lon: 100.512935, category: 'ตลาด' },
    { id: 'siam', name: 'สยามพารากอน', district: 'ปทุมวัน', lat: 13.74613, lon: 100.534779, category: 'ห้างสรรพสินค้า' },
    { id: 'centralworld', name: 'เซ็นทรัลเวิลด์', district: 'ปทุมวัน', lat: 13.746534, lon: 100.539149, category: 'ห้างสรรพสินค้า' },
    { id: 'mbk', name: 'เอ็มบีเคเซ็นเตอร์', district: 'ปทุมวัน', lat: 13.744754, lon: 100.529956, category: 'ห้างสรรพสินค้า' },
    { id: 'lumphini', name: 'สวนลุมพินี', district: 'ปทุมวัน', lat: 13.731428, lon: 100.541698, category: 'สวนสาธารณะ' },
    { id: 'chula', name: 'จุฬาลงกรณ์มหาวิทยาลัย', district: 'ปทุมวัน', lat: 13.738565, lon: 100.532134, category: 'มหาวิทยาลัย' },
    { id: 'hualamphong', name: 'สถานีรถไฟหัวลำโพง', district: 'ปทุมวัน', lat: 13.739321, lon: 100.516806, category: 'สถานีขนส่ง/สถานีรถไฟ' },
    { id: 'thammasat', name: 'มหาวิทยาลัยธรรมศาสตร์ ท่าพระจันทร์', district: 'พระนคร', lat: 13.756801, lon: 100.490809, category: 'มหาวิทยาลัย' },
    { id: 'siriraj', name: 'โรงพยาบาลศิริราช', district: 'บางกอกน้อย', lat: 13.756819, lon: 100.483511, category: 'โรงพยาบาล' },
    { id: 'ramathibodi', name: 'โรงพยาบาลรามาธิบดี', district: 'ราชเทวี', lat: 13.766037, lon: 100.5271, category: 'โรงพยาบาล' },
    { id: 'icon_siam', name: 'ไอคอนสยาม', district: 'คลองสาน', lat: 13.726813, lon: 100.510367, category: 'ห้างสรรพสินค้า' },
    { id: 'silom', name: 'สีลมคอมเพล็กซ์', district: 'บางรัก', lat: 13.728223, lon: 100.535138, category: 'ห้างสรรพสินค้า' },
    { id: 'central_rama3', name: 'เซ็นทรัล พระราม 3', district: 'ยานนาวา', lat: 13.697991, lon: 100.537438, category: 'ห้างสรรพสินค้า' },
    { id: 'asok', name: 'เทอร์มินัล 21 อโศก', district: 'วัฒนา', lat: 13.737963, lon: 100.560406, category: 'ห้างสรรพสินค้า' },
    { id: 'thonglor', name: 'เดอะคอมมอนส์ ทองหล่อ', district: 'วัฒนา', lat: 13.735135, lon: 100.582232, category: 'คาเฟ่' },
    { id: 'nana', name: 'สุขุมวิท ซอย 4 (นานา)', district: 'คลองเตย', lat: 13.738094, lon: 100.553083, category: 'ย่านกลางคืน' },
    { id: 'khlongtoey', name: 'ตลาดคลองเตย', district: 'คลองเตย', lat: 13.719611, lon: 100.560153, category: 'ตลาด' },
    { id: 'ekamai', name: 'สถานีขนส่งเอกมัย', district: 'คลองเตย', lat: 13.719569, lon: 100.584, category: 'สถานีขนส่ง/สถานีรถไฟ' },
    { id: 'saphan_kwai', name: 'สะพานควาย', district: 'พญาไท', lat: 13.793639, lon: 100.549684, category: 'จุดสำคัญ' },
    { id: 'jjmarket', name: 'ตลาดนัดจตุจักร', district: 'จตุจักร', lat: 13.799781, lon: 100.550425, category: 'ตลาด' },
    { id: 'mochit', name: 'สถานีขนส่งหมอชิต', district: 'จตุจักร', lat: 13.813156, lon: 100.5487, category: 'สถานีขนส่ง/สถานีรถไฟ' },
    { id: 'aphiwat', name: 'สถานีกลางกรุงเทพอภิวัฒน์', district: 'จตุจักร', lat: 13.803666, lon: 100.542449, category: 'สถานีขนส่ง/สถานีรถไฟ' },
    { id: 'central_ladprao', name: 'เซ็นทรัล ลาดพร้าว', district: 'จตุจักร', lat: 13.81614, lon: 100.560743, category: 'ห้างสรรพสินค้า' },
    { id: 'ku', name: 'มหาวิทยาลัยเกษตรศาสตร์ บางเขน', district: 'จตุจักร', lat: 13.847979, lon: 100.572276, category: 'มหาวิทยาลัย' },
    { id: 'chaengwattana', name: 'ศูนย์ราชการแจ้งวัฒนะ', district: 'หลักสี่', lat: 13.880211, lon: 100.56823, category: 'หน่วยราชการ' },
    { id: 'donmueang', name: 'ท่าอากาศยานดอนเมือง', district: 'ดอนเมือง', lat: 13.915014, lon: 100.605482, category: 'สนามบิน' },
    { id: 'bangkhae', name: 'เดอะมอลล์ บางแค', district: 'บางแค', lat: 13.713069, lon: 100.408054, category: 'ห้างสรรพสินค้า' },
    { id: 'talatphlu', name: 'ตลาดพลู', district: 'ธนบุรี', lat: 13.718459, lon: 100.474784, category: 'ตลาด' },
    { id: 'wongwianyai', name: 'วงเวียนใหญ่', district: 'ธนบุรี', lat: 13.726304, lon: 100.493116, category: 'จุดสำคัญ' },
    { id: 'saithaimai', name: 'สถานีขนส่งสายใต้ใหม่', district: 'ตลิ่งชัน', lat: 13.780285, lon: 100.424329, category: 'สถานีขนส่ง/สถานีรถไฟ' },
    { id: 'talatnamtalingchan', name: 'ตลาดน้ำตลิ่งชัน', district: 'ตลิ่งชัน', lat: 13.777173, lon: 100.455665, category: 'ตลาด' },
    { id: 'central_rama9', name: 'เซ็นทรัล พระราม 9', district: 'ห้วยขวาง', lat: 13.758595, lon: 100.566177, category: 'ห้างสรรพสินค้า' },
    { id: 'rajamangala', name: 'ราชมังคลากีฬาสถาน', district: 'บางกะปิ', lat: 13.75526, lon: 100.622348, category: 'สนามกีฬา' },
    { id: 'ramkhamhaeng', name: 'มหาวิทยาลัยรามคำแหง', district: 'บางกะปิ', lat: 13.758701, lon: 100.618149, category: 'มหาวิทยาลัย' },
    { id: 'mall_bangkhapi', name: 'เดอะมอลล์ บางกะปิ', district: 'บางกะปิ', lat: 13.766016, lon: 100.642585, category: 'ห้างสรรพสินค้า' },
    { id: 'minburi', name: 'ตลาดมีนบุรี', district: 'มีนบุรี', lat: 13.813125, lon: 100.728363, category: 'ตลาด' },
    { id: 'fashionisland', name: 'แฟชั่นไอส์แลนด์', district: 'คันนายาว', lat: 13.827062, lon: 100.680288, category: 'ห้างสรรพสินค้า' },
    { id: 'megabangna', name: 'เมกาบางนา', district: 'บางพลี', lat: 13.64628, lon: 100.681223, category: 'ห้างสรรพสินค้า' },
    { id: 'suwannaphum', name: 'ท่าอากาศยานสุวรรณภูมิ', district: 'บางพลี', lat: 13.681897, lon: 100.746869, category: 'สนามบิน' },
    { id: 'paknam', name: 'ศาลากลางจังหวัดสมุทรปราการ (ปากน้ำ)', district: 'เมืองสมุทรปราการ', lat: 13.599417, lon: 100.596888, category: 'หน่วยราชการ' },
    { id: 'phrasamutchedi', name: 'วัดพระสมุทรเจดีย์', district: 'พระสมุทรเจดีย์', lat: 13.600308, lon: 100.586841, category: 'วัด' },
    { id: 'bangpu', name: 'สถานตากอากาศบางปู', district: 'เมืองสมุทรปราการ', lat: 13.513335, lon: 100.65397, category: 'จุดสำคัญ' },
    { id: 'muangthong', name: 'อิมแพ็ค เมืองทองธานี', district: 'ปากเกร็ด', lat: 13.912606, lon: 100.547753, category: 'ศูนย์ประชุม/อารีนา' },
    { id: 'mall_ngamwongwan', name: 'เดอะมอลล์ งามวงศ์วาน', district: 'เมืองนนทบุรี', lat: 13.855371, lon: 100.542028, category: 'ห้างสรรพสินค้า' },
    { id: 'westgate', name: 'เซ็นทรัล เวสต์เกต', district: 'บางใหญ่', lat: 13.876322, lon: 100.411371, category: 'ห้างสรรพสินค้า' },
    { id: 'futurepark', name: 'ฟิวเจอร์พาร์ค รังสิต', district: 'ธัญบุรี', lat: 13.989164, lon: 100.617858, category: 'ห้างสรรพสินค้า' },
    { id: 'rangsit_market', name: 'ตลาดรังสิต', district: 'ธัญบุรี', lat: 13.986396, lon: 100.613513, category: 'ตลาด' },
    { id: 'tu_rangsit', name: 'มหาวิทยาลัยธรรมศาสตร์ รังสิต', district: 'คลองหลวง', lat: 14.072193, lon: 100.60563, category: 'มหาวิทยาลัย' },
    { id: 'talad_thai', name: 'ตลาดไท', district: 'คลองหลวง', lat: 14.082023, lon: 100.629687, category: 'ตลาด' },
    { id: 'dreamworld', name: 'ดรีมเวิลด์', district: 'ธัญบุรี', lat: 13.988155, lon: 100.675222, category: 'สวนสนุก' },
    { id: 'mahidol_salaya', name: 'มหาวิทยาลัยมหิดล ศาลายา', district: 'พุทธมณฑล', lat: 13.794381, lon: 100.325627, category: 'มหาวิทยาลัย' },
    { id: 'samphran', name: 'สวนสามพราน', district: 'สามพราน', lat: 13.73601, lon: 100.243734, category: 'สถานที่ท่องเที่ยว' },
    { id: 'phrapathom', name: 'องค์พระปฐมเจดีย์', district: 'เมืองนครปฐม', lat: 13.820394, lon: 100.059989, category: 'วัด' },
    { id: 'mahasai', name: 'ตลาดมหาชัย', district: 'เมืองสมุทรสาคร', lat: 13.545377, lon: 100.275731, category: 'ตลาด' },
];

const METERS_PER_DEG = 110540;

function dist(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
    const dLat = (b.lat - a.lat) * METERS_PER_DEG;
    const dLon = (b.lon - a.lon) * METERS_PER_DEG * Math.cos((a.lat * Math.PI) / 180);
    return Math.sqrt(dLat * dLat + dLon * dLon);
}

let built = false;

/** ต่อสถานที่จริงเข้าตารางเส้นทาง ทำครั้งเดียวตอนโหลด */
export function buildPlaceGraph(): number {
    if (built) return PLACES.length;
    built = true;
    const districts = NODES.filter((node) => node.id.indexOf('place_') !== 0);
    for (const place of PLACES) {
        addNode(`place_${place.id}`, place.name, place.lat, place.lon);
    }
    for (const place of PLACES) {
        const id = `place_${place.id}`;
        const near = PLACES
            .filter((other) => other.id !== place.id)
            .map((other) => ({ other, d: dist(place, other) }))
            .sort((a, b) => a.d - b.d)
            .slice(0, 2);
        for (const item of near) {
            addLink(id, `place_${item.other.id}`, `ถนนในเขต${place.district}`);
        }
        const closest = districts
            .map((node) => ({ node, d: dist(place, node) }))
            .sort((a, b) => a.d - b.d)
            .slice(0, 2);
        for (const item of closest) {
            addLink(id, item.node.id, `ถนนในเขต${place.district}`);
        }
    }
    return PLACES.length;
}
