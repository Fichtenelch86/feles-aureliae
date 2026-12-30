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
vm.runInContext(m[1] + "\n;globalThis.__p = { SPEED, ACCEL, DECEL, FLOOR, BASIN, VIA, HOTSPOTS, STRIDE_LENGTH, PHASE_PER_PIXEL, planPath, stepMove, movementView, depthScale, spriteScale, crossesBasin, inBasin, motionPose, gaitFoot, solveLimb, blinkAmount, remainingDistance, STANCE_PHASE, pixel, pixelAngle, G, ITEMS, itemLabel, agere };", sandbox);
const P = sandbox.__p;

console.log("\n== 8-Bit-Pixel-Art und Rig-Struktur ==");
for (const [label, source] of [["HTML", html], ["SVG", svg]]) {
  ok(source.includes('viewBox="0 0 2560 1440"'), label + ": 2560x1440-Ausgabebuehne");
  ok(source.includes('width="2560" height="1440"'), label + ": verdoppelte physische SVG-Ausgabegroesse");
  ok(source.includes('shape-rendering="crispEdges"'), label + ": harte 8-Bit-Pixelkanten");
  ok(source.includes('image-rendering="pixelated"'), label + ": Pixel-Skalierung ohne Weichzeichnung");
  ok(!/<(linearGradient|radialGradient)\b/.test(source) && !/<filter\b/.test(source), label + ": keine Verlaeufe oder Weichzeichner");
  ok((source.match(/<rect\b/g) || []).length >= 100, label + ": sichtbare Pixelbloecke statt glatter Flaechen");
  ok((source.match(/class="pixel-8bit"/g) || []).length >= 10, label + ": gebündelte 8-Bit-Szene");
  ok(source.includes('data-pixel-grid="8"') && source.includes('data-palette="16"'), label + ": gemeinsames Raster und 16-Farben-Palette");
  ok(source.includes('#18142c') && source.includes('#f4d7a1') && source.includes('#63356d'), label + ": Retro-Palette mit Tunika und Clavus");
  const animations = [...source.matchAll(/<animate\b[^>]*>/g)];
  ok(animations.length > 0 && animations.every(a => a[0].includes('calcMode="discrete"')), label + ": Nebel und Ambient-Animationen mit diskreten Frames");
  ok(!/id="(?:walk|idle)(?:-front|-back)?-frame-/.test(source), label + ": keine starr umgeschalteten Vollbild-Sprites mehr");
  ok((source.match(/class="rig-limb"/g) || []).length === 48, label + ": 48 dynamisch verbundene Gliedmassen-Segmente");
}
const paletteColors = new Set([...svg.matchAll(/(?:fill|stroke)="(#[0-9a-fA-F]{6})"/g)].map(match => match[1]));
ok(paletteColors.size <= 16, "SVG: tatsaechlich hoechstens 16 Farben");
ok((svg.match(/<[a-zA-Z][^>]*>/g) || []).length < 1000, "SVG: reduzierte Elementzahl gegen Rasterierungsartefakte");
ok(html.includes("font-family: 'Courier New'"), "HTML: Pixel-passende Monospace-Typografie");
ok(html.match(/<svg\b[\s\S]*?<\/svg>/)[0] === svg.trim(), "HTML und SVG enthalten dieselbe Szene");
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
ok(ids.length === new Set(ids).size, "Alle HTML-IDs sind eindeutig");
ok(svg.includes('id="geist-nebel"'), "Szene: diskrete 8-Bit-Nebelschwaden");
ok(svg.includes('<g id="welt" transform="scale(2)">'), "Welt: 1280x720-Logik auf 2560x1440-Ausgabe abgebildet");
ok(svg.includes('<g id="szene" transform="scale(1)" class="pixel-8bit">'), "Szene: grobes 8-Bit-Raster in der Weltlogik");
ok(svg.includes('<rect x="0" y="0" width="1280" height="720" fill="#18142c"/>'), "Szene: einfarbiger 8-Bit-Hintergrund");
ok(svg.includes('<g id="detaillierungen" transform="scale(1)" class="pixel-8bit" pointer-events="none">'), "Detailebene: sparsame Pixelcluster");
ok(svg.includes('<g id="hotspots" transform="scale(1)">'), "Hotspots bleiben positionsgleich im Raster");
ok(svg.includes('<g id="lucius-rig" transform="scale(2)" shape-rendering="crispEdges" data-pixel-grid="2" data-garment="tunica" data-style="8bit">'), "Figur: 8-Bit-Rig mit römischer Tunika");
ok((svg.match(/class="rig-pixel"/g) || []).length >= 100, "Figur: über 100 quantisierte Pixelcluster");
ok((svg.match(/class="roman-clavus"/g) || []).length === 3, "Figur: Clavus-Streifen in allen drei Ansichten");
ok(svg.includes('data-age="15"') && svg.includes('data-garment="tunica"'), "Figur: 15-jähriger römischer Bürger statt Magier");
const luciusSvg = svg.slice(svg.indexOf('<g id="lucius"'));
ok(!/magia|flamma|flame|ignis|cappa/i.test(luciusSvg), "Figur: keine Flamme, kein Umhang und keine Magie-Attribute");
for (const view of ["side", "front", "back"]) {
  ok(svg.includes('id="' + view + '-head-form" transform="scale(0.85)"'), view + ": jugendliche Kopfproportion für den 15-Jährigen");
}
for (const view of ["side", "front", "back"]) {
  ok(svg.includes('id="rig-' + view + '" class="rig-view" data-view="' + view + '"'), view + ": eigene Rig-Ansicht vorhanden");
  ok(svg.includes('id="' + view + '-torso"') && svg.includes('id="' + view + '-head"') && svg.includes('id="' + view + '-shadow"'), view + ": Torso, Kopf und Schatten sind getrennt animierbar");
  const segments = (svg.match(new RegExp('id="' + view + '-(?:leg|arm)-(?:far|near)-(?:upper|lower)(?:-fill)?"', "g")) || []).length;
  ok(segments === 16, view + ": 16 obere/untere Gliedmassen-Pfade mit Kontur und Fuellung");
  for (const limb of ["leg-far", "leg-near", "arm-far", "arm-near"]) {
    ok(svg.includes('id="' + view + '-' + limb + '-upper"') && svg.includes('id="' + view + '-' + limb + '-lower"'), view + ": " + limb + " mit zwei Gelenksegmenten");
  }
}
ok(svg.includes('id="side-eyes-open"') && svg.includes('id="front-eyes-open"'), "Seiten- und Vorderansicht besitzen sichtbare Augen");
ok(svg.includes('id="side-eyes-closed"') && svg.includes('id="front-eyes-closed"'), "Blinzeln wird kontinuierlich ueber eigene Augengruppen gesteuert");
ok(!svg.includes('id="back-eyes-open"') && !svg.includes('id="back-eyes-closed"'), "Rueckansicht zeigt kein Gesicht");

console.log("\n== Kontinuierliche Posen und Gelenke ==");
ok(P.movementView(0, 20) === "front" && P.movementView(0, -20) === "back", "Vertikale Bewegung waehlt Vorder- oder Rueckansicht");
ok(P.movementView(20, 2) === "side" && P.movementView(-20, -2) === "side", "Ueberwiegende Horizontalbewegung waehlt das Profil");
ok(P.movementView(0, 0, "back") === "back", "Ohne Bewegung bleibt die letzte Ansicht erhalten");
ok(P.spriteScale(500) === 0.97 && P.spriteScale(690) === 1.03 && Math.abs(P.spriteScale(595) - 1) < 0.000001, "Kontinuierliche Perspektivskalierung von 0,97 bis 1,03");
ok(P.spriteScale(501) > P.spriteScale(500) && P.spriteScale(500) !== 0.75, "Perspektivskalierung ohne diskrete Groessenspruenge");
ok(P.STRIDE_LENGTH === 96 && Math.abs(P.PHASE_PER_PIXEL - Math.PI * 2 / 96) < 0.000001, "Kuerzerer, naturlicherer Gangzyklus mit streckengekoppelter Phase");
ok(P.STANCE_PHASE === 0.6, "60 Prozent des Gangzyklus sind auf den bodenfesten Standfuß ausgelegt");
ok(P.pixel(1.4) === 2 && P.pixel(3) === 4 && P.pixelAngle(1.26) === 1.5, "Gelenkkoordinaten werden auf das grobe 8-Bit-Raster quantisiert");
const idleA = P.motionPose(0, { moveBlend: 0, phase: 0, speed: 0 });
const idleB = P.motionPose(0.5, { moveBlend: 0, phase: 0, speed: 0 });
ok(idleA.blend === 0 && idleA.blink === 0, "Idle startet ohne Ganganteil und ohne Blinzeln");
ok(Math.abs(idleA.bob - idleB.bob) > 0.1 && Math.abs(idleA.hipX - idleB.hipX) > 0.01, "Atemzug und Gewichtsverlagerung laufen kontinuierlich");
ok(P.motionPose(4, { moveBlend: 0, phase: 0 }).blink > 0.99, "Blinzeln erreicht bei 4 s vollstaendigen Lidschluss");
ok(P.blinkAmount(3.85) === 0 && P.blinkAmount(4.15) < 0.0001, "Blinzeln oeffnet und schliesst weich statt frameartig");
const poseA = P.motionPose(1, { moveBlend: 1, phase: 1, speed: 95 });
const poseB = P.motionPose(1.016, { moveBlend: 1, phase: 1.01, speed: 95 });
ok(Math.abs(poseA.bob - poseB.bob) < 0.2 && Math.abs(poseA.hipX - poseB.hipX) < 0.2 && Math.abs(poseA.torsoRoll - poseB.torsoRoll) < 0.2, "Kleine Zeit-/Phasenschritte erzeugen kleine Posenänderungen");
ok(P.motionPose(0, { moveBlend: 4, phase: 0 }).blend === 1 && P.motionPose(0, { moveBlend: -2, phase: 0 }).blend === 0, "Gang-zu-Idle-Ueberblendung bleibt auf 0 bis 1 begrenzt");
const contact = P.gaitFoot(0, 0, "side", 5, 1);
const swing = P.gaitFoot(Math.PI * 2 * 0.8, 0, "side", 5, 1);
ok(contact.y === 0 && contact.x > 0, "Kontaktphase hält den Fuss auf dem Boden");
ok(swing.lift > 5 && swing.swinging, "Schwungphase hebt den Fuss spürbar an");
const plantedStart = P.gaitFoot(0, 0, "side", 5, 1);
const planted = [12, 24, 48].every(distance => {
  const foot = P.gaitFoot(distance * P.PHASE_PER_PIXEL, 0, "side", 5, 1);
  return foot.y === 0 && Math.abs(distance + foot.x - plantedStart.x) < 0.001;
});
ok(planted, "Der Standfuß rutscht während der Standphase nicht mit der Figur mit");
const cycleEnd = P.gaitFoot(Math.PI * 2 * 0.9999, 0, "side", 5, 1);
const cycleStart = P.gaitFoot(0, 0, "side", 5, 1);
ok(Math.abs(cycleEnd.x - cycleStart.x) < 0.2 && Math.abs(cycleEnd.y - cycleStart.y) < 0.01, "Gangzyklus schliesst ohne Positionssprung");
const frontLeft = P.gaitFoot(0, 0.5, "front", -7, 1);
const frontRight = P.gaitFoot(0, 0, "front", 7, 1);
ok(frontLeft.x < 0 && frontRight.x > 0, "Vorderansicht erhält den natürlichen Fussabstand");
const solved = P.solveLimb({ x: 0, y: 0 }, { x: 0, y: 50 }, 30, 30, -1);
ok(Math.abs(solved.end.x) < 0.001 && Math.abs(solved.end.y - 50) < 0.001 && solved.joint.x > 0, "Zwei-Knochen-IK erreicht das Ziel mit vorn gebeugtem Knie");
ok(Math.abs(Math.hypot(solved.joint.x, solved.joint.y) - 30) < 0.001 && Math.abs(Math.hypot(solved.end.x - solved.joint.x, solved.end.y - solved.joint.y) - 30) < 0.001, "Ober- und Unterschenkel behalten ihre Laengen");
const limited = P.solveLimb({ x: 0, y: 0 }, { x: 0, y: 100 }, 30, 30, -1);
ok(Math.hypot(limited.end.x, limited.end.y) <= 60, "IK begrent unerreichbare Ziele auf die Gliedmasse");

console.log("\n== Hotspots ==");
ok(P.HOTSPOTS.length >= 8, P.HOTSPOTS.length + " Interaktions-Objekte definiert");
ok(new Set(P.HOTSPOTS.map(h => h.id)).size === P.HOTSPOTS.length, "Hotspot-IDs eindeutig");
for (const h of P.HOTSPOTS) {
  ok(h.name && h.acc, h.id + ": Name und Akkusativ vorhanden");
  ok(h.walk.x >= P.FLOOR.x1 && h.walk.x <= P.FLOOR.x2 && h.walk.y >= P.FLOOR.y1 && h.walk.y <= P.FLOOR.y2, h.id + ": Gehziel im begehbaren Bereich");
  ok(!P.inBasin(h.walk), h.id + ": Gehziel nicht im Impluvium");
  ok(svg.includes('id="hit-' + h.id + '"'), h.id + ": Klickflaeche in der SVG vorhanden");
  ok(svg.includes('id="glow-' + h.id + '"'), h.id + ": Hover-Glow in der SVG vorhanden");
}
ok(svg.includes('id="lucius"'), "Figur: Container #lucius vorhanden");

console.log("\n== Wegfindung ==");
function checkPath(label, from, to) {
  const planned = P.planPath(from, to);
  const pts = [from, ...planned];
  let clean = true;
  for (let i = 0; i < pts.length - 1; i++) if (P.crossesBasin(pts[i], pts[i + 1])) clean = false;
  ok(clean, label + ": keine Strecke schneidet das Becken (" + (planned.length - 1) + " Umwegpunkt/e)");
  const last = planned[planned.length - 1];
  ok(Math.abs(last.x - to.x) < 0.01 && Math.abs(last.y - to.y) < 0.01, label + ": Ziel wird exakt erreicht");
  const viasOk = planned.slice(0, -1).every(p => P.VIA.some(v => Math.abs(v.x - p.x) < 0.01 && Math.abs(v.y - p.y) < 0.01));
  ok(viasOk, label + ": Umwege nutzen nur festgelegte Wegpunkte");
  return planned;
}
let planned = P.planPath({ x: 200, y: 512 }, { x: 424, y: 512 });
ok(planned.length === 1, "Freier Weg ohne Umweg");
ok(P.crossesBasin({ x: 200, y: 600 }, { x: 1100, y: 600 }), "Direktweg wuerde Becken schneiden");
checkPath("Quer durchs Atrium", { x: 200, y: 600 }, { x: 1100, y: 600 });
checkPath("Zum Impluvium von hinten", { x: 640, y: 512 }, { x: 640, y: 672 });
checkPath("Von der Amphore zum Tablinum", { x: 196, y: 648 }, { x: 640, y: 512 });
checkPath("Von der Lucerna zum Lararium", { x: 1092, y: 652 }, { x: 190, y: 512 });

console.log("\n== Bewegung mit Anlauf und Auslauf ==");
let toward = { x: 640, y: 500, dir: 1, view: "side", phase: 0, path: [{ x: 640, y: 600 }], moving: true, speed: 0, moveBlend: 0 };
P.stepMove(toward, 0.05);
ok(toward.view === "front" && toward.y > 500, "Bewegung nach unten laeuft mit Vorderansicht auf die Kamera zu");
ok(toward.speed > 0 && toward.speed < P.SPEED && toward.moveBlend > 0 && toward.moveBlend < 1, "Anlauf beschleunigt und ueberblendet weich in den Gang");
let away = { x: 640, y: 600, dir: 1, view: "front", phase: 0, path: [{ x: 640, y: 500 }], moving: true, speed: P.SPEED, moveBlend: 1 };
P.stepMove(away, 0.05);
ok(away.view === "back" && away.y < 600, "Bewegung nach oben laeuft mit Rueckansicht von der Kamera weg");
let lateral = { x: 200, y: 600, dir: -1, view: "back", phase: 0, path: [{ x: 300, y: 600 }], moving: true, speed: P.SPEED, moveBlend: 1 };
P.stepMove(lateral, 0.05);
ok(lateral.view === "side" && lateral.dir === 1, "Horizontale Bewegung wechselt zurueck ins Profil");
ok(P.SPEED <= 100 && P.ACCEL > 0 && P.DECEL > P.ACCEL, "Gemuesliche Geschwindigkeit mit kraeftigerem Bremsen als Beschleunigen");
let st = { x: 200, y: 600, dir: 1, phase: 0, path: [{ x: 1100, y: 600 }], moving: true, speed: 0, moveBlend: 0 };
const x0 = st.x;
P.stepMove(st, 0.05);
const firstSpeed = st.speed;
P.stepMove(st, 0.05);
ok(st.speed > firstSpeed && st.x - x0 <= P.SPEED * 0.1 + 0.001, "Geschwindigkeit und Strecke steigen begrenzt und kontinuierlich");
ok(st.phase > 0 && Math.abs(st.phase - (st.x - x0) * P.PHASE_PER_PIXEL) < 0.001, "Gangphase bleibt exakt an die zurueckgelegte Strecke gekoppelt");
let gait = { x: 0, y: 600, dir: 1, phase: 0, path: [{ x: P.STRIDE_LENGTH / 2, y: 600 }], moving: true, speed: P.SPEED, moveBlend: 1 };
let gaitFrames = 0;
while (gait.path.length && gaitFrames < 100) { P.stepMove(gait, 0.05); gaitFrames++; }
ok(Math.abs(gait.phase - Math.PI) < 0.001, "Halber Gangzyklus nach " + (P.STRIDE_LENGTH / 2) + " px");
st = { x: 200, y: 600, dir: 1, phase: 0, path: [{ x: 100, y: 600 }], moving: true, speed: P.SPEED, moveBlend: 1 };
P.stepMove(st, 0.05);
ok(st.dir === -1, "Richtung wechselt nach links");
st = { x: 200, y: 600, dir: 1, phase: 0, path: [{ x: 210, y: 600 }], moving: true, speed: P.SPEED, moveBlend: 1 };
P.stepMove(st, 0.05);
ok(st.speed < P.SPEED && st.path.length === 1, "Figur bremst vor dem Ziel bereits ab");
st = { x: 200, y: 600, dir: 1, phase: 0, path: [{ x: 202, y: 600 }], moving: true, speed: P.SPEED, moveBlend: 1 };
const arrived = P.stepMove(st, 0.05);
ok(arrived === true && st.path.length === 0 && st.moving === false && st.speed === 0, "Ankunft wird gemeldet und Bewegung sauber beendet");
ok(Math.abs(st.x - 202) < 0.01 && st.moveBlend > 0, "Figur steht exakt am Ziel und darf weich in Idle ausklingen");
const settlingBlend = st.moveBlend;
P.stepMove(st, 0.05);
ok(st.moveBlend < settlingBlend && st.x === 202, "Idle-Ueberblendung klingt ohne Positionssprung ab");
st = { x: 200, y: 600, dir: 1, phase: 0, path: [], moving: false, speed: 0, moveBlend: 0 };
ok(P.stepMove(st, 0.05) === false && st.x === 200, "Ohne Klick kein Bewegungsbefehl");
let simul = { x: 200, y: 600, dir: 1, phase: 0, path: P.planPath({ x: 200, y: 600 }, { x: 1100, y: 600 }), moving: true, speed: 0, moveBlend: 0 };
let frames = 0;
while (simul.path.length && frames < 3000) { P.stepMove(simul, 0.05); frames++; }
ok(simul.path.length === 0 && Math.abs(simul.x - 1100) < 0.01 && Math.abs(simul.y - 600) < 0.01, "Simulierter Lauf erreicht Ziel ueber Umweg nach " + frames + " Frames");
const sekunden = (frames * 0.05).toFixed(1);
ok(frames * 0.05 > 5, "Lauf dauert " + sekunden + " s fuer ca. 900 px – gemueslich, nicht rennend");
ok(P.depthScale(690) > P.depthScale(500), "Tiefenskalierung: vorn groesser als hinten");
ok(P.remainingDistance({ x: 0, y: 0, path: [{ x: 3, y: 4 }, { x: 3, y: 9 }] }) === 10, "Reststrecke fuer sanftes Bremsen ueber alle Wegpunkte");

console.log("\n== HTML-Interaktion und Rig-Rendering ==");
class FakeElement {
  constructor(id, classes = []) {
    this.id = id;
    this.attributes = {};
    this.listeners = {};
    this.textContent = "";
    this.children = [];
    this.style = {};
    this._innerHTML = "";
    this.classList = {
      contains: name => classes.includes(name),
      add: name => { if (!classes.includes(name)) classes.push(name); },
      remove: name => {
        const index = classes.indexOf(name);
        if (index >= 0) classes.splice(index, 1);
      },
      toggle: (name, force) => {
        const enabled = force === undefined ? !classes.includes(name) : force;
        if (enabled) this.classList.add(name);
        else this.classList.remove(name);
        return enabled;
      }
    };
  }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  getAttribute(name) { return this.attributes[name]; }
  addEventListener(name, fn) { this.listeners[name] = fn; }
  appendChild(child) { this.children.push(child); return child; }
  set innerHTML(value) {
    this._innerHTML = value;
    if (value === "") this.children = [];
  }
  get innerHTML() { return this._innerHTML; }
}
const domElements = new Map();
for (const match of html.matchAll(/\bid="([^"]+)"/g)) {
  const id = match[1];
  const classes = id.startsWith("hit-") ? ["hotspot"] : id.startsWith("glow-") ? ["glow"] : [];
  domElements.set(id, new FakeElement(id, classes));
}
const domSvg = new FakeElement("svg");
domElements.get("verb-menu").classList.add("hidden");
let pendingFrame = null;
const domSandbox = {
  document: {
    readyState: "complete",
    querySelector: selector => selector === "#buehne svg" ? domSvg : null,
    getElementById: id => domElements.get(id) || null,
    createElement: tag => new FakeElement(tag)
  },
  requestAnimationFrame: fn => { pendingFrame = fn; }
};
vm.createContext(domSandbox);
vm.runInContext(m[1], domSandbox);
const domEl = id => domElements.get(id);
let clock = 0;
function tick(ms = 50) { clock += ms; pendingFrame(clock); }
const initialTransform = domEl("lucius").getAttribute("transform");
const initialScale = Number(initialTransform.match(/scale\([-0-9.]+ ([-0-9.]+)\)/)[1]);
ok(initialTransform.startsWith("translate(480 680) scale(") && Math.abs(initialScale - P.spriteScale(680)) < 0.001, "Lucius startet vorn mit dezenter kontinuierlicher Perspektivskalierung");
ok(domEl("lucius").getAttribute("data-view") === "side" && domEl("lucius").getAttribute("data-motion") === "idle" && domEl("lucius").getAttribute("data-blend") === "0", "Lucius startet im Seitenprofil mit Idle-Blend 0");
ok(domEl("rig-side").getAttribute("visibility") === "visible" && domEl("rig-front").getAttribute("visibility") === "hidden" && domEl("rig-back").getAttribute("visibility") === "hidden", "Initial ist genau eine Rig-Ansicht sichtbar");
ok(domEl("side-leg-near-upper").getAttribute("points") && domEl("side-arm-near-lower-fill").getAttribute("points"), "Alle Gelenksegmente werden beim Start mit Koordinaten gefuellt");
const initialTorso = domEl("side-torso").getAttribute("transform");
const initialLeg = domEl("side-leg-near-upper").getAttribute("points");
tick(500);
ok(domEl("side-torso").getAttribute("transform") !== initialTorso && domEl("side-leg-near-upper").getAttribute("points") !== initialLeg, "Idle veraendert Torso und Gelenke kontinuierlich ohne Framewechsel");
tick(3500);
ok(domEl("side-eyes-closed").getAttribute("opacity") === "1" && domEl("side-eyes-open").getAttribute("opacity") === "0", "Blinzeln steuert Augengruppen zum vollstaendigen Lidschluss");
const hit = domEl("hit-impluvium");
hit.listeners.mouseenter();
ok(domEl("glow-impluvium").getAttribute("opacity") === "1" && domEl("status").textContent === "Impluvium", "Hover zeigt Pixelrahmen und lateinischen Namen");
hit.listeners.mouseleave();
ok(domEl("glow-impluvium").getAttribute("opacity") === "0", "Hover-Rahmen wird wieder ausgeblendet");
hit.listeners.click({ stopPropagation() {} });
tick(16);
ok(domEl("lucius").getAttribute("data-motion") === "walk" && Number(domEl("lucius").getAttribute("data-blend")) > 0 && Number(domEl("lucius").getAttribute("data-blend")) < 1, "Klick startet den Gang mit weicher Ueberblendung");
ok(/translate\(\d+\.\d+/.test(domEl("lucius").getAttribute("transform")), "Figurposition wird mit Subpixel-Genauigkeit statt ganzzahliger Spruenge gerendert");
const gaitPoses = new Set();
for (let i = 0; i < 24; i++) { tick(); gaitPoses.add(domEl("side-leg-near-upper").getAttribute("points")); }
ok(gaitPoses.size > 10, "Gelenkposen aendern sich in vielen feinen Zwischenschritten");
const integerPoses = [...gaitPoses].every(pose => (pose.match(/-?\d+(?:\.\d+)?/g) || []).every(value => Number.isInteger(Number(value)) && Number(value) % 2 === 0));
ok(integerPoses && gaitPoses.size > 0, "Alle gerenderten Gelenkpunkte liegen auf dem groben 8-Bit-Raster");
ok(domEl("status").textContent === "Lucius ad impluvium ambulat…", "Klick meldet das Ziel auf Latein");

console.log("\n== Perspektivische HTML-Ansichten ==");
const backViews = new Set();
let backRig = false;
domEl("hit-tablinum").listeners.click({ stopPropagation() {} });
for (let i = 0; i < 260; i++) {
  tick();
  const view = domEl("lucius").getAttribute("data-view");
  backViews.add(view);
  if (view === "back" && domEl("rig-back").getAttribute("visibility") === "visible") backRig = true;
}
ok(backViews.has("back") && backRig, "Der Weg nach oben zeigt und rendert die Rueckansicht");
const frontViews = new Set();
const perspectiveScales = new Set();
const blendValues = new Set();
let frontRig = false;
domEl("hit-impluvium").listeners.click({ stopPropagation() {} });
for (let i = 0; i < 300; i++) {
  tick();
  const view = domEl("lucius").getAttribute("data-view");
  frontViews.add(view);
  const transform = domEl("lucius").getAttribute("transform");
  const scale = transform && transform.match(/scale\([-0-9.]+ ([-0-9.]+)\)/);
  if (scale) perspectiveScales.add(scale[1]);
  blendValues.add(Number(domEl("lucius").getAttribute("data-blend")));
  if (view === "front" && domEl("rig-front").getAttribute("visibility") === "visible") frontRig = true;
}
ok(frontViews.has("front") && frontRig, "Der Weg nach unten zeigt und rendert die Vorderansicht");
const scales = [...perspectiveScales].map(Number);
ok(scales.length > 10 && scales.every(s => s >= 0.97 && s <= 1.03) && Math.max(...scales) - Math.min(...scales) <= 0.061, "Die Figur skaliert kontinuierlich und ohne sichtbare Groessenspruenge");
ok([...blendValues].some(value => value > 0 && value < 1), "Anlauf und Auslauf erzeugen sichtbare Zwischen-Blends");

console.log("\n== Interaktionslogik ==");
function logicHarness() {
  P.G.inventory = [];
  P.G.selected = null;
  P.G.flags = {};
  const messages = [];
  const api = {
    say: text => messages.push(text),
    give: id => P.G.add(id),
    refresh() {}
  };
  const spot = id => P.HOTSPOTS.find(h => h.id === id);
  return { messages, api, spot };
}
{
  const h = logicHarness();
  ok(P.HOTSPOTS.every(spot => typeof spot.verbs.specta === "function"), "Alle neun Hotspots besitzen SPECTA");
  P.agere(h.api, h.spot("amphora"), "sume");
  P.agere(h.api, h.spot("amphora"), "sume");
  ok(P.G.inventory.filter(id => id === "amphora").length === 1, "SUME nimmt die Amphora genau einmal ins Inventar");
  P.G.selected = "amphora";
  P.agere(h.api, h.spot("impluvium"), "utere");
  ok(P.G.flag("amphora_plena") && P.itemLabel("amphora") === "Amphora plena", "VTERE fuellt die Amphora am Impluvium");
  P.agere(h.api, h.spot("lararium"), "utere");
  ok(P.G.flag("lararium_adoratum") && !P.G.flag("amphora_plena"), "VTERE enables eine Libation und leert die Amphora");
}
{
  const h = logicHarness();
  P.agere(h.api, h.spot("tablinum"), "sume");
  ok(!P.G.has("tabellae") && h.messages[h.messages.length - 1].includes("clausum"), "SUME am geschlossenen Tablinum verhindert die Mitnahme");
  P.agere(h.api, h.spot("tablinum"), "aperi");
  P.agere(h.api, h.spot("tablinum"), "sume");
  ok(P.G.flag("tablinum_apertum") && P.G.has("tabellae"), "APERI und SUME schalten Tablinum und Tabellae frei");
  P.agere(h.api, h.spot("lucerna"), "utere");
  ok(P.G.flag("lucerna_accensa"), "VTERE schaltet die Lucerna ein");
  P.agere(h.api, h.spot("lucerna"), "utere");
  ok(!P.G.flag("lucerna_accensa"), "VTERE schaltet die Lucerna wieder aus");
  P.agere(h.api, h.spot("pictura_laeva"), "sume");
  ok(h.messages[h.messages.length - 1] === "Hoc fieri non potest.", "Unzulaessige Verben werden abgefangen");
}

function bootFreshDom() {
  const elements = new Map();
  for (const match of html.matchAll(/\bid="([^"]+)"/g)) {
    const id = match[1];
    const classes = id.startsWith("hit-") ? ["hotspot"] : id.startsWith("glow-") ? ["glow"] : [];
    elements.set(id, new FakeElement(id, classes));
  }
  elements.get("verb-menu").classList.add("hidden");
  const svg = new FakeElement("svg");
  let pending = null;
  const sandbox = {
    document: {
      readyState: "complete",
      querySelector: selector => selector === "#buehne svg" ? svg : null,
      getElementById: id => elements.get(id) || null,
      createElement: tag => new FakeElement(tag)
    },
    requestAnimationFrame: fn => { pending = fn; }
  };
  vm.createContext(sandbox);
  vm.runInContext(m[1] + "\n;globalThis.__interaction = { G, ITEMS, itemLabel, agere };", sandbox);
  return { el: id => elements.get(id), step: ms => pending(ms), state: sandbox.__interaction };
}

console.log("\n== Interaktions-DOM ==");
const interactionView = bootFreshDom();
interactionView.el("hit-amphora").listeners.click({ stopPropagation() {} });
for (let i = 0; i < 200 && interactionView.el("verb-menu").classList.contains("hidden"); i++) interactionView.step(4000 + i * 50);
ok(!interactionView.el("verb-menu").classList.contains("hidden"), "Das Verb-Menü oeffnet nach der Ankunft");
const menuButtons = interactionView.el("verb-menu").children;
ok(menuButtons.some(node => node.textContent === "SUME"), "Das Menü bietet SUME an");
const sume = menuButtons.find(node => node.textContent === "SUME");
sume.listeners.click();
ok(interactionView.state.G.has("amphora"), "SUME legt die Amphora ins Inventar");
ok(interactionView.el("verb-menu").classList.contains("hidden"), "Das Menü schließt nach der Aktion");
const chip = interactionView.el("arca-chips").children.find(node => node.textContent === "Amphora");
ok(Boolean(chip), "ARCA zeigt die Amphora");
chip.listeners.click();
ok(interactionView.state.G.selected === "amphora", "Die Inventar-Auswahl funktioniert");

console.log("\n" + passed + " geprueft, " + failed + " fehlgeschlagen");
process.exit(failed ? 1 : 0);
