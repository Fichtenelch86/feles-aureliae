"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const html = fs.readFileSync(path.join(__dirname, "..", "villa.html"), "utf8");
let passed = 0, failed = 0;
function ok(cond, label) {
  if (cond) { passed++; console.log("  ok - " + label); }
  else { failed++; console.error("  FALSCH - " + label); }
}
function section(name) { console.log("\n== " + name + " =="); }

function extractScript(id) {
  const re = new RegExp('<script id="' + id + '">([\\s\\S]*?)</script>');
  const m = html.match(re);
  if (!m) throw new Error("Script nicht gefunden: " + id);
  return m[1];
}

section("Syntax");
const dataCode = extractScript("villa-data");
const engineCode = extractScript("villa-engine");
try { new Function(dataCode); ok(true, "villa-data syntaktisch gueltig"); }
catch (e) { ok(false, "villa-data: " + e.message); }
try { new Function(engineCode); ok(true, "villa-engine syntaktisch gueltig"); }
catch (e) { ok(false, "villa-engine: " + e.message); }

const sandbox = { console };
vm.createContext(sandbox);
vm.runInContext(dataCode + "\n;globalThis.__villa = { ITEMS, NEGOTIA, G, SCENES, COMBINES, resetState, intro, agere, conferre };", sandbox);
const { ITEMS, NEGOTIA, G, SCENES, resetState, intro, agere, conferre } = sandbox.__villa;

section("Integritaet der Szenen");
const sceneIds = Object.keys(SCENES);
ok(sceneIds.length === 5, "5 Szenen vorhanden: " + sceneIds.join(", "));
for (const id of sceneIds) {
  const sc = SCENES[id];
  ok(!!sc.name && !!sc.draw && Array.isArray(sc.walkArea), id + ": name/draw/walkArea vorhanden");
  for (const ex of sc.exits) {
    ok(!!SCENES[ex.to], id + "/" + ex.id + ": Zielszene '" + ex.to + "' existiert");
    const target = SCENES[ex.to];
    if (target) {
      const a = target.walkArea;
      ok(ex.spawn[0] >= a[0] && ex.spawn[0] <= a[2] && ex.spawn[1] >= a[1] && ex.spawn[1] <= a[3],
        id + "/" + ex.id + ": Spawn im begehbaren Bereich von " + ex.to);
    }
    const w = sc.walkArea;
    ok(ex.walk[0] >= w[0] && ex.walk[0] <= w[2] && ex.walk[1] >= w[1] && ex.walk[1] <= w[3],
      id + "/" + ex.id + ": Gehziel im begehbaren Bereich");
  }
  resetState();
  for (const s of sc.spots(G)) {
    ok(Array.isArray(s.rect) && s.rect.length === 4, id + "/" + s.id + ": rect vorhanden");
    ok(s.verbs && typeof s.verbs.specta === "function", id + "/" + s.id + ": SPECTA vorhanden");
    const w = sc.walkArea;
    ok(s.walk[0] >= w[0] && s.walk[0] <= w[2] && s.walk[1] >= w[1] && s.walk[1] <= w[3],
      id + "/" + s.id + ": Gehziel im begehbaren Bereich");
  }
}
const seen = new Set(["atrium"]);
const queue = ["atrium"];
while (queue.length) {
  const cur = queue.shift();
  for (const ex of SCENES[cur].exits) {
    if (!seen.has(ex.to)) { seen.add(ex.to); queue.push(ex.to); }
  }
}
ok(seen.size === sceneIds.length, "Alle Szenen von atrium aus erreichbar");
const negIds = NEGOTIA.map(n => n.id);
ok(new Set(negIds).size === negIds.length, "Negotia-IDs eindeutig");

section("Spiellogik: kompletter Durchlauf");
resetState();
const log = { says: [], dialogs: [], activated: [], perfected: [], finis: false };
const api = {
  say(t) { log.says.push(t); },
  dialog(lines, onDone) { log.dialogs.push(lines); if (onDone) onDone(); },
  give(id) {
    if (!ITEMS[id]) throw new Error("Unbekanntes Item: " + id);
    G.add(id);
  },
  take(id) { G.remove(id); },
  sonus() {}, refresh() {},
  activare(id) {
    if (!NEGOTIA.find(n => n.id === id)) throw new Error("Unbekanntes Negotium: " + id);
    if (!G.negotia[id]) { G.negotia[id] = "activus"; log.activated.push(id); }
  },
  perficere(id) {
    if (!NEGOTIA.find(n => n.id === id)) throw new Error("Unbekanntes Negotium: " + id);
    G.negotia[id] = "perfectus"; log.perfected.push(id);
  },
  finis() { log.finis = true; }
};
function spot(sceneId, id) {
  const s = SCENES[sceneId].spots(G).find(s => s.id === id);
  if (!s) throw new Error("Spot fehlt: " + sceneId + "/" + id);
  return s;
}
function act(sceneId, id, verb, item) { agere(api, spot(sceneId, id), verb, item || null); }

ok(G.scene === "atrium", "Start in atrium");
intro(api);
ok(G.negotia.ignis === "activus", "Negotium 'ignis' durch Intro aktiviert");
ok(G.negotia.nuntius === "activus", "Negotium 'nuntius' durch Intro aktiviert");
ok(log.dialogs.length >= 2, "Intro- und Vilicus-Dialog liefen");

act("culina", "focus", "utere");
ok(!G.flag("ignis_accensus"), "Focus ohne Item: kein Feuer, Hinweis erfolgt");
ok(log.says.some(s => s.includes("arca")), "Hinweis: erst Item in der Arca waehlen");

act("hortus", "lignum", "sume");
ok(G.has("lignum"), "Lignum aufgenommen");
ok(!SCENES.hortus.spots(G).some(s => s.id === "lignum"), "Lignum-Hotspot verschwindet nach Aufnahme");

act("culina", "focus", "utere", "lignum");
ok(G.flag("ignis_accensus"), "Feuer entzündet");
ok(!G.has("lignum"), "Lignum verbraucht");
ok(G.negotia.ignis === "perfectus", "Negotium 'ignis' perfekt");

act("culina", "coqua", "loquere");
ok(G.has("panis") && G.has("piscis"), "Coqua gibt Panis et Piscis");

act("via", "nuntius", "da", "panis");
ok(!G.has("panis") && G.has("tabellae"), "Panis gegeben, Tabellae erhalten");
ok(G.negotia.nuntius === "perfectus", "Negotium 'nuntius' perfekt");
ok(G.negotia.sigillum === "activus", "Negotium 'sigillum' aktiviert");

act("tablinum", "armarium", "aperi");
ok(!G.flag("armarium_apertum"), "Armarium ohne Clavis verschlossen");
ok(G.negotia.clavis === "activus", "Negotium 'clavis' aktiviert");

act("hortus", "feles", "da", "piscis");
ok(G.has("clavis") && !G.has("piscis"), "Feles gibt Clavis fuer Piscis");
ok(G.negotia.clavis === "perfectus", "Negotium 'clavis' perfekt");

act("tablinum", "armarium", "aperi", "clavis");
ok(G.flag("armarium_apertum"), "Armarium mit Clavis geoeffnet");
act("tablinum", "anulus", "sume");
ok(G.has("anulus"), "Anulus aufgenommen");
ok(!SCENES.tablinum.spots(G).some(s => s.id === "anulus"), "Anulus-Hotspot verschwindet nach Aufnahme");

conferre(api, "tabellae", "anulus");
ok(G.flag("sigillum_solutum"), "Sigillum geloest");
ok(G.negotia.sigillum === "perfectus", "Negotium 'sigillum' perfekt");
ok(log.finis, "Finis-Bildschirm erreicht");
ok(negIds.every(id => G.negotia[id] === "perfectus"), "Alle 4 Negotia perfekt");

section("Spiellogik: Fehlversuche");
resetState();
log.says.length = 0;
conferre(api, "panis", "lignum");
ok(log.says.some(s => s.includes("non coniunguntur")), "Unpassende Item-Kombination wird abgelehnt");
intro(api);
act("via", "nuntius", "da", "lignum");
ok(G.has("lignum") === false, "Nuntius nimmt falsches Item nicht (nichts erhalten)");
ok(!G.has("tabellae"), "Keine Tabellae ohne Panis");
act("hortus", "feles", "da", "lignum");
ok(!G.has("clavis"), "Feles gibt Clavis nicht fuer falsches Item");
act("culina", "focus", "utere", "panis");
ok(!G.flag("ignis_accensus"), "Focus: falsches Item entzuendet kein Feuer");
ok(G.negotia.ignis !== "perfectus", "Negotium 'ignis' nicht faelschlich perfekt");

console.log("\n" + passed + " geprueft, " + failed + " fehlgeschlagen");
process.exit(failed ? 1 : 0);
