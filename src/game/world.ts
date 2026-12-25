// @ts-nocheck
import { OSM_EDGES, OSM_NODES, OSM_SNAP } from './osm-roads';
  export var NODES = [
    { id: "bangrak", name: "บางรัก", lat: 13.727, lon: 100.514 },
    { id: "silom", name: "สีลม", lat: 13.7285, lon: 100.534 },
    { id: "sathorn", name: "สาทร", lat: 13.72, lon: 100.529 },
    { id: "hualamphong", name: "หัวลำโพง", lat: 13.738, lon: 100.517 },
    { id: "patumwan", name: "ปทุมวัน", lat: 13.746, lon: 100.534 },
    { id: "ratchathewi", name: "ราชเทวี", lat: 13.752, lon: 100.531 },
    { id: "dindaeng", name: "ดินแดง", lat: 13.769, lon: 100.552 },
    { id: "chatuchak", name: "จตุจักร", lat: 13.8, lon: 100.55 },
    { id: "bang sue", name: "บางซื่อ", lat: 13.807, lon: 100.537 },
    { id: "laksi", name: "หลักสี่", lat: 13.887, lon: 100.578 },
    { id: "donmueang", name: "ดอนเมือง", lat: 13.912, lon: 100.607 },
    { id: "ladprao", name: "ลาดพร้าว", lat: 13.806, lon: 100.574 },
    { id: "ramkhamhaeng", name: "รามคำแหง", lat: 13.756, lon: 100.617 },
    { id: "bang kapi", name: "บางกะปิ", lat: 13.765, lon: 100.643 },
    { id: "minburi", name: "มีนบุรี", lat: 13.813, lon: 100.73 },
    { id: "asok", name: "อโศก", lat: 13.737, lon: 100.561 },
    { id: "ekamai", name: "เอกมัย", lat: 13.719, lon: 100.585 },
    { id: "phrakhanong", name: "พระโขนง", lat: 13.702, lon: 100.601 },
    { id: "bangna", name: "บางนา", lat: 13.668, lon: 100.605 },
    { id: "onnut", name: "อ่อนนุช", lat: 13.705, lon: 100.6 },
    { id: "klongtoey", name: "คลองเตย", lat: 13.708, lon: 100.583 },
    { id: "rama3", name: "พระราม 3", lat: 13.694, lon: 100.54 },
    { id: "wongwian", name: "วงเวียนใหญ่", lat: 13.721, lon: 100.502 },
    { id: "talat phlu", name: "ตลาดพลู", lat: 13.716, lon: 100.478 },
    { id: "bangkhae", name: "บางแค", lat: 13.7, lon: 100.41 },
    { id: "suwannaphum", name: "สุวรรณภูมิ", lat: 13.69, lon: 100.75 }
  ];
  export var ROADS = [
    { name: "ถนนเจริญกรุง", path: ["bangrak", "hualamphong"] },
    { name: "ถนนสีลม", path: ["bangrak", "silom"] },
    { name: "ถนนสาทรใต้", path: ["silom", "sathorn"] },
    { name: "ถนนพระราม 4", path: ["hualamphong", "klongtoey"] },
    { name: "ถนนพระราม 1", path: ["patumwan", "ratchathewi"] },
    { name: "ถนนพญาไท", path: ["ratchathewi", "dindaeng"] },
    { name: "ถนนวิภาวดีรังสิต", path: ["dindaeng", "chatuchak", "laksi"] },
    { name: "ถนนกำแพงเพชร", path: ["chatuchak", "bang sue"] },
    { name: "ถนนพหลโยธิน", path: ["bang sue", "laksi", "donmueang"] },
    { name: "ถนนรัชดาภิเษก", path: ["chatuchak", "ladprao", "ramkhamhaeng", "klongtoey"] },
    { name: "ถนนรามคำแหง", path: ["ramkhamhaeng", "bang kapi", "minburi"] },
    { name: "ถนนสุขุมวิท", path: ["asok", "ekamai", "phrakhanong", "bangna"] },
    { name: "ถนนเพชรบุรี", path: ["ratchathewi", "asok"] },
    { name: "ถนนอโศก-ดินแดง", path: ["asok", "dindaeng"] },
    { name: "ถนนศรีนครินทร์", path: ["bangna", "onnut"] },
    { name: "ถนนสุขุมวิท 77", path: ["onnut", "bang kapi"] },
    { name: "ถนนพระราม 3", path: ["klongtoey", "rama3"] },
    { name: "ถนนสาทร", path: ["sathorn", "rama3"] },
    { name: "ถนนสมเด็จพระเจ้าตากสิน", path: ["sathorn", "wongwian"] },
    { name: "ถนนจรัญสนิทวงศ์", path: ["wongwian", "talat phlu", "bangkhae"] },
    { name: "ถนนบางนา-ตราด", path: ["bangna", "suwannaphum"] },
    { name: "ถนนพระราม 9", path: ["ramkhamhaeng", "bang kapi"] }
  ];
  export var BY_ID = new Map(NODES.map((n) => [n.id, n]));
  var GRAPH = /* @__PURE__ */ new Map();
  export function bearing(a, b) {
    const rad = Math.PI / 180;
    const y = Math.sin((b.lon - a.lon) * rad) * Math.cos(b.lat * rad);
    const x2 = Math.cos(a.lat * rad) * Math.sin(b.lat * rad) - Math.sin(a.lat * rad) * Math.cos(b.lat * rad) * Math.cos((b.lon - a.lon) * rad);
    return (Math.atan2(y, x2) / rad + 360) % 360;
  }
  function meters(a, b) {
    const rad = Math.PI / 180;
    const dLat = (b.lat - a.lat) * rad;
    const dLon = (b.lon - a.lon) * rad;
    const h2 = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
    const straight = 2 * 6371e3 * Math.asin(Math.min(1, Math.sqrt(h2)));
    return Math.round(straight * 1.38 / 50) * 50;
  }
  function link(a, b, road) {
    const na2 = BY_ID.get(a);
    const nb = BY_ID.get(b);
    if (!na2 || !nb) return;
    const forward = meters(na2, nb);
    const dir = bearing(na2, nb);
    const back = bearing(nb, na2);
    if (!GRAPH.has(a)) GRAPH.set(a, []);
    if (!GRAPH.has(b)) GRAPH.set(b, []);
    GRAPH.get(a).push({ to: b, road, meters: forward, bearing: dir });
    GRAPH.get(b).push({ to: a, road, meters: forward, bearing: back });
  }
  ROADS.forEach((road) => {
    for (let i = 0; i < road.path.length - 1; i += 1) link(road.path[i], road.path[i + 1], road.name);
  });
  export function nodeName(id2) {
    return BY_ID.get(id2)?.name ?? id2;
  }
  function angleDiff(a, b) {
    let d = b - a;
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    return d;
  }
  function turnFrom(before, after) {
    const d = angleDiff(before, after);
    if (Math.abs(d) < 25) return "straight";
    if (Math.abs(d) > 150) return "straight";
    return d > 0 ? "right" : "left";
  }
  export function route(from, to2) {
    if (from === to2) return [];
    const dist = /* @__PURE__ */ new Map();
    const prev = /* @__PURE__ */ new Map();
    const done = /* @__PURE__ */ new Set();
    const heap = [];
    const push = (d, id2) => {
      heap.push([d, id2]);
      let i = heap.length - 1;
      while (i > 0) {
        const p = i - 1 >> 1;
        if (heap[p][0] <= heap[i][0]) break;
        const tmp = heap[p]; heap[p] = heap[i]; heap[i] = tmp;
        i = p;
      }
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let i = 0;
        for (;;) {
          const l = i * 2 + 1, r = l + 1;
          let m = i;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === i) break;
          const tmp = heap[m]; heap[m] = heap[i]; heap[i] = tmp;
          i = m;
        }
      }
      return top;
    };
    dist.set(from, 0);
    push(0, from);
    while (heap.length) {
      const [d, cur2] = pop();
      if (done.has(cur2)) continue;
      done.add(cur2);
      if (cur2 === to2) break;
      for (const edge of GRAPH.get(cur2) || []) {
        if (done.has(edge.to)) continue;
        const nd = d + edge.meters;
        if (nd < (dist.get(edge.to) ?? Infinity)) {
          dist.set(edge.to, nd);
          prev.set(edge.to, { node: cur2, edge });
          push(nd, edge.to);
        }
      }
    }
    if (!prev.has(to2)) return [];
    const hops = [];
    const names = [];
    let cur = to2;
    while (cur !== from) {
      const step = prev.get(cur);
      if (!step) return [];
      hops.unshift(step.edge);
      names.unshift(step.node);
      cur = step.node;
    }
    const legs = [];
    for (let i = 0; i < hops.length; i += 1) {
      const hop = hops[i];
      const dir = i === 0 ? "start" : turnFrom(hops[i - 1].bearing, hop.bearing);
      const endNode = i === hops.length - 1 ? to2 : names[i + 1];
      const rawName = nodeName(endNode);
      const endLabel = rawName.indexOf("osm_") === 0 ? hop.road : "แยก" + rawName;
      legs.push({
        dir,
        meters: hop.meters,
        road: hop.road,
        junction: i === hops.length - 1 ? (rawName.indexOf("osm_") === 0 ? hop.road : rawName) : endLabel,
        from: i === 0 ? from : names[i],
        to: endNode
      });
    }
    return legs;
  }
  export function routeMeters(legs) {
    return legs.reduce((sum, leg) => sum + leg.meters, 0);
  }
  export function pickTarget(from, minM, maxM, avoid) {
    const candidates = NODES.filter((n) => n.id.indexOf("osm_") !== 0 && n.id !== from && n.id !== avoid).map((n) => {
      const legs = route(from, n.id);
      return { node: n.id, legs, meters: routeMeters(legs) };
    }).filter((c) => c.meters > 0);
    const inRange = candidates.filter((c) => c.meters >= minM && c.meters <= maxM);
    const pool = inRange.length ? inRange : candidates.sort((a, b) => Math.abs(a.meters - (minM + maxM) / 2) - Math.abs(b.meters - (minM + maxM) / 2)).slice(0, 3);
    const pick = pool[Math.floor(Math.random() * pool.length)];
    return pick ? { node: pick.node, legs: pick.legs, meters: pick.meters } : { node: from, legs: [], meters: 0 };
  }
  export function randomNode() {
    const named = NODES.filter((n) => n.id.indexOf("osm_") !== 0);
    return named[Math.floor(Math.random() * named.length)].id;
  }
  export var COFFEE_NODES = ["silom", "asok", "ladprao", "onnut", "chatuchak", "wongwian", "bangna", "ratchathewi"];
  export function nearestCoffee(from) {
    let best = null;
    for (const id2 of COFFEE_NODES) {
      if (id2 === from) continue;
      const legs = route(from, id2);
      const m = routeMeters(legs);
      if (!legs.length) continue;
      if (!best || m < best.meters) best = { node: id2, legs, meters: m };
    }
    return best ?? { node: from, legs: [], meters: 0 };
  }

  // ต่อตารางถนนจริงจาก OpenStreetMap เข้ากับจุดที่เกมรู้จัก
  export function applyOsmGraph() {
    let added = 0;
    for (const item of OSM_NODES) {
      const id2 = "osm_" + item[0];
      if (BY_ID.has(id2)) continue;
      const node = { id: id2, name: "", lat: item[1], lon: item[2] };
      NODES.push(node);
      BY_ID.set(id2, node);
      added += 1;
    }
    for (const edge of OSM_EDGES) {
      link("osm_" + edge[0], "osm_" + edge[1], edge[2]);
    }
    for (const key in OSM_SNAP) {
      const from = BY_ID.get(key);
      const target = BY_ID.get("osm_" + OSM_SNAP[key]);
      if (!from || !target) continue;
      link(key, target.id, "ถนนเชื่อม");
    }
    return added;
  }

  // เพิ่มจุดและเส้นทางจากภายนอก ใช้ต่อสถานที่จริงเข้าตารางเส้นทาง
  export function addNode(id, name, lat, lon) {
    if (BY_ID.has(id)) return;
    const node = { id, name, lat, lon };
    NODES.push(node);
    BY_ID.set(id, node);
  }
  export function addLink(a, b, road) {
    link(a, b, road);
  }
