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
vm.runInContext(m[1] + "\n;globalThis.__p = { SPEED, FLOOR, BASIN, VIA, HOTSPOTS, WALK_FRAME_COUNT, IDLE_FRAME_COUNT, STRIDE_LENGTH, PHASE_PER_PIXEL, planPath, stepMove, depthScale, spriteScale, animationFrame, crossesBasin, inBasin };", sandbox);
const P = sandbox.__p;

console.log("\n== Gemalter 2D-Look und Animation ==");
for (const [label, source] of [["HTML", html], ["SVG", svg]]) {
  ok(source.includes('viewBox="0 0 1280 720"'), label + ": native 1280x720-Buehne");
  ok(source.includes('shape-rendering="geometricPrecision"'), label + ": weiche Kantenglaettung");
  ok(!source.includes('crispEdges') && !source.includes('pixelated'), label + ": keine Pixel-Skalierung");
  ok(!source.includes('scale(4)'), label + ": keine skalierte 320x180-Hauptszene mehr");
  ok((source.match(/<(linearGradient|radialGradient)\b/g) || []).length >= 12, label + ": extensive Material- und Lichtverlaeufe");
  ok((source.match(/<filter\b/g) || []).length >= 3, label + ": gezielte weiche Licht- und Schattenebenen");
  ok((source.match(/<path\b/g) || []).length >= 200, label + ": organische Vektorformen statt Rechteckmosaik");
  ok(/<path[^>]*d="[^"]*C/.test(source), label + ": geschwungene Pinsel- und Koerperkonturen");
  const animations = [...source.matchAll(/<animate\b[^>]*>/g)];
  ok(animations.length > 0 && animations.every(a => a[0].includes('calcMode="discrete"')), label + ": Ambient-Animationen bleiben diskret");
}
ok(html.includes("image-rendering: auto"), "HTML: weiche Browser-Skalierung");
ok(html.includes("font-family: Georgia"), "HTML: ruhige Adventure-Typografie statt Pixel-Schrift");
ok(svg.includes('<g id="szene">'), "Szene: natives 1280x720-Koordinatensystem");
ok(svg.includes('id="detaillierungen"'), "Detailebene fuer Holz, Putz, Fresken und Requisiten");
ok(svg.includes('id="detail-fein"'), "Feindetail-Ebene mit weichen Licht- und Wasserformen");
ok(svg.includes('id="wasserMalerei"') && svg.includes('id="steinMalerei"') && svg.includes('id="haarMalerei"'), "Getrennte Materialverlaeufe fuer Wasser, Stein und Haar");
ok(svg.includes('filter="url(#weichesLicht)"') && svg.includes('filter="url(#weicherSchatten)"'), "Licht und Schatten werden separat weich gezeichnet");
ok(/<rect x="416" y="544" width="448" height="104"[^>]*id="hit-impluvium"/.test(svg), "Hotspots liegen direkt im nativen 1280x720-Raster");
ok(!svg.includes('<g id="vignette" transform='), "Vignette ohne nachtraegliche Pixel-Skalierung");
ok(P.WALK_FRAME_COUNT === 12, "Zwoelf ausformulierte Gang-Sprites");
ok(P.IDLE_FRAME_COUNT === 8, "Acht Idle-Sprites inklusive Blinzeln");
function frameMarkup(prefix, count) {
  return Array.from({ length: count }, (_, i) => {
    const start = svg.indexOf('<g id="' + prefix + '-' + i + '"');
    const end = svg.indexOf("</g>", start);
    return start >= 0 && end > start ? svg.slice(start, end) : "";
  });
}
const walkFrames = frameMarkup("walk-frame", P.WALK_FRAME_COUNT);
const idleFrames = frameMarkup("idle-frame", P.IDLE_FRAME_COUNT);
ok(walkFrames.every(Boolean) && new Set(walkFrames).size === 12, "Alle zwoelf Gang-Frames sind vorhanden und unterschiedlich");
ok(walkFrames.every(frame => (frame.match(/<path\b/g) || []).length >= 30), "Jeder Gang-Frame besitzt eine ausformulierte organische Vollfigur");
ok(walkFrames.every(frame => frame.includes('url(#hautFein)') && frame.includes('url(#tunikaFein)')), "Haut und Tunika behalten in jedem Gang-Frame ihre Materialverlaeufe");
ok(walkFrames.every(frame => !frame.includes('<rect') && !frame.includes('<polygon')), "Gang-Figuren bestehen nicht mehr aus Rechtecken oder Pixelpolygonen");
ok(idleFrames.every(Boolean) && idleFrames.every(frame => (frame.match(/<path\b/g) || []).length >= 30), "Alle acht Idle-Frames sind organische Vollfiguren");
ok(svg.includes('id="idle-frame-7" class="idle-frame blink-frame" visibility="hidden" data-blink="true"'), "Achter Idle-Frame ist als Blinzel-Sprite markiert");
ok(idleFrames[7].includes('class="eye-closed"'), "Blinzel-Frame besitzt geschlossene Augenlider statt offener Augen");
ok(P.animationFrame(0, true, Math.PI / 2) === 3 && P.animationFrame(0, true, Math.PI) === 6, "Gangphase waehlt abhaengig von der Strecke die Frames");
ok(P.animationFrame(0, true, Math.PI * 2) === 0, "Vollstaendiger Gangzyklus schliesst nahtlos");
ok(P.animationFrame(0.6, false) === 1 && P.animationFrame(1.1, false) === 2, "Idle-Animation mit 2 Frames/s");
ok(P.spriteScale(500) === 0.75 && P.spriteScale(690) === 1, "Tiefenskalierung in diskreten Sprite-Stufen");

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
ok((svg.match(/class="walk-frame"/g) || []).length === 12, "Figur: zwoelf komplette Gang-Sprites in der SVG");
ok((svg.match(/class="idle-frame(?: blink-frame)?"/g) || []).length === 8, "Figur: acht komplette Idle-Sprites in der SVG");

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
ok(P.SPEED <= 100, "Gemuesliche Geschwindigkeit: " + P.SPEED + " px/s (kein Rennen)");
let st = { x: 200, y: 600, dir: 1, phase: 0, path: [{ x: 1100, y: 600 }], moving: true };
const x0 = st.x;
P.stepMove(st, 0.05);
ok(st.x - x0 <= P.SPEED * 0.05 + 0.001, "Pro Frame hoechstens SPEED * dt");
ok(st.phase > 0, "Laufphase schreitet voran (Bein-Animation)");
let gait = { x: 0, y: 600, dir: 1, phase: 0, path: [{ x: P.STRIDE_LENGTH / 2, y: 600 }], moving: true };
while (gait.path.length) P.stepMove(gait, 0.05);
ok(Math.abs(gait.phase - Math.PI) < 0.001 && P.animationFrame(0, true, gait.phase) === 6,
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
ok(domEl("lucius").getAttribute("transform") === "translate(480 680) scale(1 1)", "Lucius startet auf dem nativen 1280x720-Raster");
ok(domEl("idle-frame-0").getAttribute("visibility") === "visible" && domEl("walk-frame-0").getAttribute("visibility") === "hidden", "Initial ist genau ein Idle-Sprite sichtbar");
pendingFrame(500);
ok(domEl("idle-frame-1").getAttribute("visibility") === "visible" && domEl("idle-frame-0").getAttribute("visibility") === "hidden", "Idle-Atemzug schaltet zum naechsten Vollbild-Sprite");
pendingFrame(3500);
ok(domEl("idle-frame-7").getAttribute("visibility") === "visible" && domEl("idle-frame-1").getAttribute("visibility") === "hidden", "Blinzeln schaltet zum dafuer gezeichneten Idle-Frame");
const hit = domEl("hit-impluvium");
hit.listeners.mouseenter();
ok(domEl("glow-impluvium").getAttribute("opacity") === "1" && domEl("status").textContent === "Impluvium", "Hover zeigt weiche Kontur und lateinischen Namen");
hit.listeners.mouseleave();
ok(domEl("glow-impluvium").getAttribute("opacity") === "0", "Hover-Rahmen wird wieder ausgeblendet");
hit.listeners.click({ stopPropagation() {} });
pendingFrame(4000);
ok(domEl("walk-frame-0").getAttribute("visibility") === "visible" && domEl("idle-frame-7").getAttribute("visibility") === "hidden", "Klick startet den Gang mit dem Kontakt-Sprite");
pendingFrame(4050);
pendingFrame(4100);
ok(domEl("walk-frame-1").getAttribute("visibility") === "visible" && domEl("walk-frame-0").getAttribute("visibility") === "hidden", "Zurueckgelegte Strecke schaltet zum naechsten Gang-Sprite");
ok(domEl("status").textContent === "Lucius ad impluvium ambulat…", "Klick meldet das Ziel auf Latein");

console.log("\n" + passed + " geprueft, " + failed + " fehlgeschlagen");
process.exit(failed ? 1 : 0);
