"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const html = fs.readFileSync(path.join(__dirname, "..", "prototyp", "atrium.html"), "utf8");
const svg = fs.readFileSync(path.join(__dirname, "..", "prototyp", "atrium.svg"), "utf8");
let passed = 0, failed = 0;
function ok(cond, label) {
  if (cond) { passed++; console.log("  ok - " + label); }
  else { failed++; console.error("  FALSCH - " + label); }
}

const m = html.match(/<script id="proto-js">([\s\S]*?)<\/script>/);
if (!m) { console.error("proto-js nicht gefunden"); process.exit(1); }
try { new Function(m[1]); ok(true, "proto-js syntaktisch gueltig"); }
catch (e) { ok(false, "proto-js: " + e.message); process.exit(1); }

const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(m[1] + "\n;globalThis.__p = { SPEED, FLOOR, BASIN, VIA, HOTSPOTS, WALK_FRAME_COUNT, IDLE_FRAME_COUNT, STRIDE_LENGTH, PHASE_PER_PIXEL, planPath, stepMove, movementView, depthScale, spriteScale, animationFrame, crossesBasin, inBasin };", sandbox);
const P = sandbox.__p;

console.log("\n== Pixel-Look und Richtungsansichten ==");
for (const [label, source] of [["HTML", html], ["SVG", svg]]) {
  ok(source.includes('viewBox="0 0 2560 1440"'), label + ": 2560x1440-Ausgabebuehne");
  ok(source.includes('shape-rendering="geometricPrecision"'), label + ": fein aufgeloeste Kanten statt grober Treppenstufen");
  ok(source.includes('image-rendering="auto"'), label + ": hochwertige Skalierung der hohen Aufloesung");
  ok(!/<(linearGradient|radialGradient)\b/.test(source) && !/<filter\b/.test(source), label + ": keine Weichzeichner oder Materialverlaeufe");
  ok((source.match(/class="fein-pixel"/g) || []).length >= 900, label + ": zusaetzliche Halb pixel-Details in den Flaechen");
  ok((source.match(/<rect\b/g) || []).length >= 1000, label + ": sichtbare Pixel-Cluster statt glatter Flaechen");
  ok(source.includes('#081a1c') && source.includes('#39c6a5') && source.includes('#d87a3f'), label + ": duestere Gruen-Tuerkis-Palette mit warmen Akzenten");
  const animations = [...source.matchAll(/<animate\b[^>]*>/g)];
  ok(animations.length > 0 && animations.every(a => a[0].includes('calcMode="discrete"')), label + ": Nebel und Ambient-Animationen mit diskreten Frames");
}
ok(html.includes("font-family: 'Courier New'"), "HTML: Pixel-passende Monospace-Typografie");
ok(svg.includes('id="geist-nebel"'), "Szene: diskrete Geister- und Nebelschwaden");
ok(svg.includes('<g id="welt" transform="scale(2)">'), "Welt: 1280x720-Logik auf 2560x1440-Ausgabe abgebildet");
ok(svg.includes('<g id="szene" transform="scale(2)">'), "Szene: feines 640x360-Raster in der Weltlogik");
ok(svg.includes('<rect x="0" y="0" width="640" height="360" fill="#081a1c"/>'), "Szene: vorhandenen Bildaufbau und Spielkoordinaten erhalten");
ok(svg.includes('<g id="detaillierungen" transform="scale(2)">'), "Detailebene bleibt auf dem gemeinsamen 640x360-Raster");
ok(svg.includes('<g id="hotspots" transform="scale(2)">'), "Hotspots bleiben im selben feinen Pixel-Raster");
ok(P.WALK_FRAME_COUNT === 24, "24 Gang-Frames pro Ansicht");
ok(P.IDLE_FRAME_COUNT === 16, "16 Idle-Frames pro Ansicht");
function frameMarkup(prefix, count) {
  return Array.from({ length: count }, (_, i) => {
    const start = svg.indexOf('<g id="' + prefix + '-' + i + '"');
    const end = svg.indexOf("</g>", start);
    return start >= 0 && end > start ? svg.slice(start, end) : "";
  });
}
const viewFrames = {
  side: { walk: frameMarkup("walk-frame", 24), idle: frameMarkup("idle-frame", 16) },
  front: { walk: frameMarkup("walk-front-frame", 24), idle: frameMarkup("idle-front-frame", 16) },
  back: { walk: frameMarkup("walk-back-frame", 24), idle: frameMarkup("idle-back-frame", 16) }
};
for (const [view, frames] of Object.entries(viewFrames)) {
  ok(frames.walk.every(Boolean) && new Set(frames.walk).size === 24, view + ": 24 unterschiedliche Gang-Sprites");
  ok(frames.idle.every(Boolean) && frames.idle.length === 16, view + ": 16 Idle-Sprites");
  ok([...frames.walk, ...frames.idle].every(frame => (frame.match(/<rect\b/g) || []).length >= 20), view + ": alle Sprites bestehen aus ausformulierten Pixel-Clustern");
  ok([...frames.walk, ...frames.idle].every(frame => frame.includes('transform="scale(2)"') && frame.includes('data-view="' + view + '"')), view + ": einheitliches feines Pixel-Raster und eindeutige Ansicht");
}
ok(viewFrames.side.walk[0].includes('class="side-eye"') && viewFrames.front.walk[0].includes('class="front-eye"'), "Seiten- und Vorderansicht besitzen sichtbare Augen");
ok(!viewFrames.back.walk[0].includes('side-eye') && !viewFrames.back.walk[0].includes('front-eye'), "Rueckansicht zeigt kein Gesicht");
ok(viewFrames.side.idle[14].includes('eye-closed') && viewFrames.front.idle[14].includes('eye-closed'), "Blinzeln ist in Profil und Vorderansicht vorhanden");
ok(P.movementView(0, 20) === "front" && P.movementView(0, -20) === "back", "Vertikale Bewegung waehlt Vorder- oder Rueckansicht");
ok(P.movementView(20, 2) === "side" && P.movementView(-20, -2) === "side", "Ueberwiegende Horizontalbewegung waehlt das Profil");
ok(P.movementView(0, 0, "back") === "back", "Ohne Bewegung bleibt die letzte Ansicht erhalten");
ok(P.animationFrame(0, true, Math.PI / 2) === 6 && P.animationFrame(0, true, Math.PI) === 12, "Gangphase waehlt abhaengig von der Strecke die Frames");
ok(P.animationFrame(0, true, Math.PI * 2) === 0, "Vollstaendiger Gangzyklus schliesst nahtlos");
ok(P.animationFrame(0.6, false) === 2 && P.animationFrame(1.1, false) === 4, "Idle-Animation mit 4 Frames/s");
ok(P.spriteScale(500) === 0.97 && P.spriteScale(690) === 1.03 && Math.abs(P.spriteScale(595) - 1) < 0.000001, "Kontinuierliche Perspektivskalierung von 0,97 bis 1,03");
ok(P.spriteScale(501) > P.spriteScale(500) && P.spriteScale(500) !== 0.75, "Perspektivskalierung ohne diskrete Größensprünge");

console.log("\n== Hotspots ==");
ok(P.HOTSPOTS.length >= 8, P.HOTSPOTS.length + " Interaktions-Objekte definiert");
ok(new Set(P.HOTSPOTS.map(h => h.id)).size === P.HOTSPOTS.length, "Hotspot-IDs eindeutig");
for (const h of P.HOTSPOTS) {
  ok(h.name && h.acc, h.id + ": Name und Akkusativ vorhanden");
  ok(h.walk.x >= P.FLOOR.x1 && h.walk.x <= P.FLOOR.x2 && h.walk.y >= P.FLOOR.y1 && h.walk.y <= P.FLOOR.y2,
    h.id + ": Gehziel im begehbaren Bereich");
  ok(!P.inBasin(h.walk), h.id + ": Gehziel nicht im Impluvium");
  ok(svg.includes('id="hit-' + h.id + '"'), h.id + ": Klickflaeche in der SVG vorhanden");
  ok(svg.includes('id="glow-' + h.id + '"'), h.id + ": Hover-Glow in der SVG vorhanden");
}
ok(svg.includes('id="lucius"'), "Figur: Sprite-Container #lucius vorhanden");
ok(Object.values(viewFrames).every(frames => frames.walk.length === 24 && frames.walk.every(Boolean)), "Figur: 24 komplette Gang-Sprites pro Ansicht");
ok(Object.values(viewFrames).every(frames => frames.idle.length === 16 && frames.idle.every(Boolean)), "Figur: 16 komplette Idle-Sprites pro Ansicht");

console.log("\n== Wegfindung ==");
function checkPath(label, from, to) {
  const path = P.planPath(from, to);
  const pts = [from, ...path];
  let clean = true;
  for (let i = 0; i < pts.length - 1; i++) {
    if (P.crossesBasin(pts[i], pts[i + 1])) clean = false;
  }
  ok(clean, label + ": keine Strecke schneidet das Becken (" + (path.length - 1) + " Umwegpunkt/e)");
  const last = path[path.length - 1];
  ok(Math.abs(last.x - to.x) < 0.01 && Math.abs(last.y - to.y) < 0.01, label + ": Ziel wird exakt erreicht");
  const viasOk = path.slice(0, -1).every(p => P.VIA.some(v => Math.abs(v.x - p.x) < 0.01 && Math.abs(v.y - p.y) < 0.01));
  ok(viasOk, label + ": Umwege nutzen nur festgelegte Wegpunkte");
  return path;
}
let p = P.planPath({ x: 200, y: 512 }, { x: 424, y: 512 });
ok(p.length === 1, "Freier Weg ohne Umweg");
ok(P.crossesBasin({ x: 200, y: 600 }, { x: 1100, y: 600 }), "Direktweg wuerde Becken schneiden");
checkPath("Quer durchs Atrium", { x: 200, y: 600 }, { x: 1100, y: 600 });
checkPath("Zum Impluvium von hinten", { x: 640, y: 512 }, { x: 640, y: 672 });
checkPath("Von der Amphore zum Tablinum", { x: 196, y: 648 }, { x: 640, y: 512 });
checkPath("Von der Lucerna zum Lararium", { x: 1092, y: 652 }, { x: 190, y: 512 });

console.log("\n== Bewegung ==");
let toward = { x: 640, y: 500, dir: 1, view: "side", phase: 0, path: [{ x: 640, y: 600 }], moving: true };
P.stepMove(toward, 0.05);
ok(toward.view === "front" && toward.y > 500, "Bewegung nach unten laeuft mit Vorderansicht auf die Kamera zu");
let away = { x: 640, y: 600, dir: 1, view: "front", phase: 0, path: [{ x: 640, y: 500 }], moving: true };
P.stepMove(away, 0.05);
ok(away.view === "back" && away.y < 600, "Bewegung nach oben laeuft mit Rueckansicht von der Kamera weg");
let lateral = { x: 200, y: 600, dir: -1, view: "back", phase: 0, path: [{ x: 300, y: 600 }], moving: true };
P.stepMove(lateral, 0.05);
ok(lateral.view === "side" && lateral.dir === 1, "Horizontale Bewegung wechselt zurueck ins Profil");
ok(P.SPEED <= 100, "Gemuesliche Geschwindigkeit: " + P.SPEED + " px/s (kein Rennen)");
let st = { x: 200, y: 600, dir: 1, phase: 0, path: [{ x: 1100, y: 600 }], moving: true };
const x0 = st.x;
P.stepMove(st, 0.05);
ok(st.x - x0 <= P.SPEED * 0.05 + 0.001, "Pro Frame hoechstens SPEED * dt");
ok(st.phase > 0, "Laufphase schreitet voran (Bein-Animation)");
let gait = { x: 0, y: 600, dir: 1, phase: 0, path: [{ x: P.STRIDE_LENGTH / 2, y: 600 }], moving: true };
while (gait.path.length) P.stepMove(gait, 0.05);
ok(Math.abs(gait.phase - Math.PI) < 0.001 && P.animationFrame(0, true, gait.phase) === 12,
  "Halber Gangzyklus nach " + (P.STRIDE_LENGTH / 2) + " px: Frame und Zuruecklegung sind gekoppelt");
st = { x: 200, y: 600, dir: 1, phase: 0, path: [{ x: 100, y: 600 }], moving: true };
P.stepMove(st, 0.05);
ok(st.dir === -1, "Richtung wechselt nach links");
st = { x: 200, y: 600, dir: 1, phase: 0, path: [{ x: 204, y: 600 }], moving: true };
const arrived = P.stepMove(st, 0.05);
ok(arrived === true && st.path.length === 0 && st.moving === false, "Ankunft am Ziel wird gemeldet");
ok(Math.abs(st.x - 204) < 0.01, "Figur steht exakt am Gehziel");
st = { x: 200, y: 600, dir: 1, phase: 0, path: [], moving: false };
ok(P.stepMove(st, 0.05) === false && st.x === 200, "Ohne Klick kein Bewegungsbefehl");
let simul = { x: 200, y: 600, dir: 1, phase: 0, path: P.planPath({ x: 200, y: 600 }, { x: 1100, y: 600 }), moving: true };
let frames = 0;
while (simul.path.length && frames < 2000) { P.stepMove(simul, 0.05); frames++; }
ok(simul.path.length === 0 && Math.abs(simul.x - 1100) < 0.01 && Math.abs(simul.y - 600) < 0.01,
  "Simulierter Lauf erreicht Ziel ueber Umweg nach " + frames + " Frames");
const sekunden = (frames * 0.05).toFixed(1);
ok(frames * 0.05 > 5, "Lauf dauert " + sekunden + " s fuer ca. 900 px – gemueslich, nicht rennend");
ok(P.depthScale(690) > P.depthScale(500), "Tiefenskalierung: vorn groesser als hinten");

console.log("\n== HTML-Interaktion ==");
class FakeElement {
  constructor(id, classes = []) {
    this.id = id;
    this.attributes = {};
    this.listeners = {};
    this.textContent = "";
    this.classList = { contains: name => classes.includes(name) };
  }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  getAttribute(name) { return this.attributes[name]; }
  addEventListener(name, fn) { this.listeners[name] = fn; }
}
const domElements = new Map();
for (const match of html.matchAll(/\bid="([^"]+)"/g)) {
  const id = match[1];
  const classes = id.startsWith("hit-") ? ["hotspot"] : id.startsWith("glow-") ? ["glow"] : [];
  domElements.set(id, new FakeElement(id, classes));
}
const domSvg = new FakeElement("svg");
let pendingFrame = null;
const domSandbox = {
  document: {
    readyState: "complete",
    querySelector: selector => selector === "#buehne svg" ? domSvg : null,
    getElementById: id => domElements.get(id) || null
  },
  requestAnimationFrame: fn => { pendingFrame = fn; }
};
vm.createContext(domSandbox);
vm.runInContext(m[1], domSandbox);
const domEl = id => domElements.get(id);
const initialTransform = domEl("lucius").getAttribute("transform");
const initialScale = Number(initialTransform.match(/scale\([-0-9.]+ ([-0-9.]+)\)/)[1]);
ok(initialTransform.startsWith("translate(480 680) scale(") && Math.abs(initialScale - 1.0268421052631579) < 0.000001, "Lucius startet vorn mit dezenter kontinuierlicher Perspektivskalierung");
ok(domEl("lucius").getAttribute("data-view") === "side", "Lucius startet im Seitenprofil");
ok(domEl("idle-frame-0").getAttribute("visibility") === "visible" && domEl("walk-frame-0").getAttribute("visibility") === "hidden", "Initial ist genau ein Idle-Sprite sichtbar");
pendingFrame(500);
ok(domEl("idle-frame-2").getAttribute("visibility") === "visible" && domEl("idle-frame-0").getAttribute("visibility") === "hidden", "Idle-Atemzug schaltet zum naechsten Vollbild-Sprite");
pendingFrame(3500);
ok(domEl("idle-frame-14").getAttribute("visibility") === "visible" && domEl("idle-frame-2").getAttribute("visibility") === "hidden", "Blinzeln schaltet zum dafuer gezeichneten Idle-Frame");
const hit = domEl("hit-impluvium");
hit.listeners.mouseenter();
ok(domEl("glow-impluvium").getAttribute("opacity") === "1" && domEl("status").textContent === "Impluvium", "Hover zeigt Pixelrahmen und lateinischen Namen");
hit.listeners.mouseleave();
ok(domEl("glow-impluvium").getAttribute("opacity") === "0", "Hover-Rahmen wird wieder ausgeblendet");
hit.listeners.click({ stopPropagation() {} });
pendingFrame(4000);
ok(domEl("walk-frame-1").getAttribute("visibility") === "visible" && domEl("idle-frame-14").getAttribute("visibility") === "hidden", "Klick startet den Gang mit dem Kontakt-Sprite");
pendingFrame(4050);
pendingFrame(4100);
ok(domEl("walk-frame-2").getAttribute("visibility") === "visible" && domEl("walk-frame-1").getAttribute("visibility") === "hidden", "Zurueckgelegte Strecke schaltet zum naechsten Gang-Sprite");
ok(domEl("status").textContent === "Lucius ad impluvium ambulat…", "Klick meldet das Ziel auf Latein");

console.log("\n== Perspektivische HTML-Ansichten ==");
function visibleFrame(prefix, count) {
  return Array.from({ length: count }, (_, i) => domEl(prefix + i)).some(node => node.getAttribute("visibility") === "visible");
}
const backViews = new Set();
let backSprite = false;
domEl("hit-tablinum").listeners.click({ stopPropagation() {} });
for (let i = 0; i < 260; i++) {
  pendingFrame(5000 + i * 50);
  const view = domEl("lucius").getAttribute("data-view");
  backViews.add(view);
  if (view === "back" && (visibleFrame("walk-back-frame-", 24) || visibleFrame("idle-back-frame-", 16))) backSprite = true;
}
ok(backViews.has("back") && backSprite, "Der Weg nach oben zeigt und rendert die Rueckansicht");
const frontViews = new Set();
const perspectiveScales = new Set();
let frontSprite = false;
domEl("hit-impluvium").listeners.click({ stopPropagation() {} });
for (let i = 0; i < 300; i++) {
  pendingFrame(20000 + i * 50);
  const view = domEl("lucius").getAttribute("data-view");
  frontViews.add(view);
  const transform = domEl("lucius").getAttribute("transform");
  const scale = transform && transform.match(/scale\([-0-9.]+ ([-0-9.]+)\)/);
  if (scale) perspectiveScales.add(scale[1]);
  if (view === "front" && (visibleFrame("walk-front-frame-", 24) || visibleFrame("idle-front-frame-", 16))) frontSprite = true;
}
ok(frontViews.has("front") && frontSprite, "Der Weg nach unten zeigt und rendert die Vorderansicht");
const scales = [...perspectiveScales].map(Number);
ok(scales.length > 10 && scales.every(s => s >= 0.97 && s <= 1.03) && Math.max(...scales) - Math.min(...scales) < 0.06, "Die Figur skaliert kontinuierlich und ohne sichtbare Größensprünge");

console.log("\n" + passed + " geprueft, " + failed + " fehlgeschlagen");
process.exit(failed ? 1 : 0);
