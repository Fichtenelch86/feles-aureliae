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
function extractScript(id) {
  const m = html.match(new RegExp('<script id="' + id + '">([\\s\\S]*?)</script>'));
  if (!m) throw new Error("Script nicht gefunden: " + id);
  return m[1];
}

function makeEl(id) {
  const el = {
    id, children: [], style: {}, textContent: "", title: "",
    clientWidth: 960, clientHeight: 540, offsetWidth: 180, offsetHeight: 200,
    _html: "", _ev: {},
    classList: {
      _s: new Set(),
      add(c) { this._s.add(c); },
      remove(c) { this._s.delete(c); },
      contains(c) { return this._s.has(c); },
      toggle(c, f) {
        if (f === undefined) { if (this._s.has(c)) this._s.delete(c); else this._s.add(c); }
        else if (f) this._s.add(c); else this._s.delete(c);
      }
    },
    addEventListener(ev, fn) { this._ev[ev] = fn; },
    appendChild(c) { this.children.push(c); },
    querySelector(sel) { return makeEl(id + " " + sel); },
    getBoundingClientRect() { return { left: 0, top: 0, width: 960, height: 540 }; }
  };
  Object.defineProperty(el, "innerHTML", {
    get() { return this._html; },
    set(v) { this._html = v; if (v === "") this.children = []; }
  });
  return el;
}

const els = {};
const gradient = { addColorStop() {} };
const ctxStub = new Proxy({
  measureText: () => ({ width: 60 }),
  createLinearGradient: () => gradient,
  createRadialGradient: () => gradient
}, {
  get(target, prop) {
    if (prop in target) return target[prop];
    return () => {};
  },
  set(target, prop, v) { target[prop] = v; return true; }
});

const documentStub = {
  getElementById(id) {
    if (!els[id]) {
      els[id] = makeEl(id);
      if (id === "stage") els[id].getContext = () => ctxStub;
    }
    return els[id];
  },
  createElement(tag) { return makeEl(tag); },
  querySelector(sel) { return makeEl(sel); }
};

let rafCb = null;
const sandbox = {
  console,
  document: documentStub,
  window: {},
  requestAnimationFrame(cb) { rafCb = cb; },
  setTimeout: () => 0,
  clearTimeout: () => {}
};
vm.createContext(sandbox);

const code = extractScript("villa-data") + "\n" + extractScript("villa-engine") + "\n" +
  ";globalThis.__x = { G, SCENES, ITEMS, startGame, draw, advanceDlg, clickItem, renderArca, getDlg: () => dlg, getHover: () => hover, getPending: () => pending };";
vm.runInContext(code, sandbox);
const X = sandbox.__x;
const G = X.G;

let ms = 0;
function frames(n) {
  for (let i = 0; i < n; i++) {
    ms += 16;
    const cb = rafCb;
    rafCb = null;
    if (cb) cb(ms);
  }
}
function clickAt(x, y) {
  const ev = { clientX: x, clientY: y, preventDefault() {} };
  els["stage"]._ev.click(ev);
}
function advanceAll() {
  let guard = 0;
  while (X.getDlg() && guard++ < 40) X.advanceDlg();
}

console.log("\n== Engine-Smoke-Test (DOM-Stubs) ==");
ok(typeof rafCb === "function", "Engine gestartet, Loop registriert");

X.startGame();
ok(!!X.getDlg(), "Intro-Dialog nach Start geoeffnet");
advanceAll();
ok(!X.getDlg(), "Intro-Dialog komplett durchgeklickt");
ok(G.negotia.ignis === "activus" && G.negotia.nuntius === "activus", "Quests nach Intro aktiv");

for (const id of Object.keys(X.SCENES)) {
  G.scene = id;
  try { X.draw(1.23); ok(true, "Szene '" + id + "' zeichnet ohne Fehler"); }
  catch (e) { ok(false, "Szene '" + id + "': " + e.message); }
}
G.flags = { ignis_accensus: true, armarium_apertum: true, feles_piscis: true, sigillum_solutum: true };
for (const id of Object.keys(X.SCENES)) {
  G.scene = id;
  try { X.draw(2.5); ok(true, "Szene '" + id + "' mit gesetzten Flags zeichnet"); }
  catch (e) { ok(false, "Szene '" + id + "' mit Flags: " + e.message); }
}
G.flags = {};

G.scene = "atrium";
G.player.x = 480; G.player.y = 480;
els["stage"]._ev.mousemove({ clientX: 632, clientY: 407 });
ok(X.getHover() && X.getHover().obj.id === "vilicus", "Hover erkennt Vilicus");
try { X.draw(3.1); ok(true, "Hover-Darstellung zeichnet"); } catch (e) { ok(false, "Hover: " + e.message); }

clickAt(632, 407);
const popup = els["verb-menu"];
ok(!popup.classList.contains("hidden"), "Verb-Popup oeffnet bei Klick auf Vilicus");
const talkBtn = popup.children.find(c => c.textContent === "LOQVERE");
ok(!!talkBtn, "Popup enthaelt LOQVERE");
if (talkBtn) talkBtn._ev.click();
ok(X.getPending() && X.getPending().type === "verb", "Aktion nach Popup-Klick vorgemerkt");
frames(90);
ok(!!X.getDlg(), "Nach Hinfaufen oeffnet sich der Dialog");
advanceAll();

clickAt(885, 290);
frames(220);
ok(G.scene === "hortus", "Szenenwechsel nach HORTVS durch Exit-Klick");

G.add("lignum");
X.renderArca();
X.clickItem("lignum");
ok(G.selected === "lignum", "Item in Arca selektierbar");
X.clickItem("lignum");
ok(G.selected === null, "Item wieder deselektierbar");

G.add("anulus"); G.add("tabellae");
X.renderArca();
X.clickItem("anulus");
X.clickItem("tabellae");
ok(G.flag("sigillum_solutum"), "Item-Kombination Anulus + Tabellae loest Sigillum");
ok(!!X.getDlg(), "Brief-Dialog nach Kombination geoeffnet");
advanceAll();
ok(!els["finis-screen"].classList.contains("hidden"), "Finis-Bildschirm erscheint");

console.log("\n" + passed + " geprueft, " + failed + " fehlgeschlagen");
process.exit(failed ? 1 : 0);
