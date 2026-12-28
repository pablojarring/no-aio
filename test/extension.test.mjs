// Tests de la extensión fuera del detector: traducciones, reglas de
// redirección y el content script con una API de chrome simulada.
// Uso: npm test
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";
import { JSDOM } from "jsdom";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const locales = readdirSync(new URL("../_locales", import.meta.url));
const messages = (l) => JSON.parse(read(`_locales/${l}/messages.json`));

test("todos los idiomas tienen exactamente las mismas claves que inglés", () => {
  const en = Object.keys(messages("en")).sort();
  for (const l of locales) assert.deepEqual(Object.keys(messages(l)).sort(), en, l);
});

test("ninguna traducción está vacía", () => {
  for (const l of locales) {
    for (const [k, v] of Object.entries(messages(l))) assert.ok(v.message && v.message.trim(), `${l}.${k}`);
  }
});

test("el popup solo usa claves que existen", () => {
  const en = messages("en");
  const html = read("src/popup.html");
  const js = read("src/popup.js");
  const keys = [...html.matchAll(/data-i18n="([^"]+)"/g), ...js.matchAll(/\bt\("([^"]+)"\)/g)].map((m) => m[1]);
  assert.ok(keys.length > 5);
  for (const k of keys) assert.ok(k in en, k);
});

test("el manifest y la tienda usan claves que existen", () => {
  const en = messages("en");
  const manifest = JSON.parse(read("manifest.json"));
  for (const v of [manifest.name, manifest.short_name, manifest.description]) {
    const m = /^__MSG_(\w+)__$/.exec(v);
    assert.ok(m && m[1] in en, v);
  }
  // La Chrome Web Store limita el nombre a 75 caracteres y la descripción a 132.
  for (const l of locales) {
    assert.ok(messages(l).extName.message.length <= 75, `${l} extName`);
    assert.ok(messages(l).extDescription.message.length <= 132, `${l} extDescription`);
  }
});

test("el manifest cubre todos los dominios de domains.txt", () => {
  const domains = read("domains.txt").split(/\s+/).filter(Boolean);
  const manifest = JSON.parse(read("manifest.json"));
  assert.equal(new Set(domains).size, domains.length, "dominios repetidos");
  assert.equal(manifest.content_scripts[0].matches.length, domains.length);
  assert.equal(manifest.host_permissions.length, domains.length);
  assert.equal(manifest.version, JSON.parse(read("package.json")).version);
});

test("modo Web: redirige búsquedas normales y respeta filtros existentes", () => {
  const [allow, redirect] = JSON.parse(read("rules/udm14.json"));
  const allowRe = new RegExp(allow.condition.regexFilter);
  const redirectRe = new RegExp(redirect.condition.regexFilter);
  assert.ok(allow.priority > redirect.priority);
  const cases = [
    ["https://www.google.com/search?q=gatos", false],
    ["https://www.google.com.ec/search?q=gatos&hl=es", false],
    ["https://www.google.com/search?q=gatos&tbm=isch", true], // Imágenes
    ["https://www.google.com/search?udm=2&q=gatos", true],
    ["https://www.google.com/search?q=gatos&udm=14", true], // ya en Web: sin bucle
    ["https://www.google.com/search?q=tbm%3Disch", false], // el texto buscado no cuenta
  ];
  for (const [url, kept] of cases) {
    assert.ok(redirectRe.test(url), url);
    assert.equal(allowRe.test(url), kept, url);
  }
  assert.ok(!redirectRe.test("https://www.google.com/maps?q=x"));
});

// --- content script con chrome simulado ---
const windows = [];
// Al cerrar, jsdom muta el DOM y el observer agenda otro scan: se apaga el rAF antes.
after(() => windows.forEach((w) => { w.closed_ = true; w.close?.(); }));
function loadContent(html, stored = {}) {
  const dom = new JSDOM(html, { runScripts: "outside-only" });
  windows.push(dom.window);
  const ctx = dom.getInternalVMContext();
  const listeners = [];
  const store = { enabled: true, hideAiMode: true, mode: "hide", ...stored };
  ctx.requestAnimationFrame = (fn) => setTimeout(() => dom.window.closed_ || fn(), 0);
  ctx.chrome = {
    storage: {
      sync: { get: (defaults, cb) => setTimeout(() => cb({ ...defaults, ...store }), 0) },
      onChanged: { addListener: (fn) => listeners.push(fn) },
    },
  };
  vm.runInContext(read("src/detector.js"), ctx);
  vm.runInContext(read("src/content.js"), ctx);
  const change = (patch) => {
    const changes = {};
    for (const [k, v] of Object.entries(patch)) changes[k] = { newValue: v };
    for (const fn of listeners) fn(changes, "sync");
  };
  return { doc: dom.window.document, change };
}
const tick = () => new Promise((r) => setTimeout(r, 20));
const PAGE = `<body><div id="main"><div id="rcnt"><div id="slot"></div>
  <div id="center_col"><div id="rso"><div id="r1"><h3>R1</h3></div></div></div></div></div>
  <div role="list"><div role="listitem" id="aimode"><a href="/search?q=x&udm=50">AI Mode</a></div></div></body>`;

test("content script: oculta el AIO que llega después de la carga (streaming)", async () => {
  const { doc } = loadContent(PAGE);
  await tick();
  doc.getElementById("slot").innerHTML = `<div id="aio"><div role="heading">AI Overview</div><p>x</p></div>`;
  await tick();
  assert.ok(doc.getElementById("slot").classList.contains("noaio-hidden") || doc.getElementById("aio").classList.contains("noaio-hidden"));
  assert.ok(!doc.getElementById("r1").classList.contains("noaio-hidden"));
  assert.ok(doc.getElementById("aimode").classList.contains("noaio-hidden"));
});

test("content script: apagar la extensión vuelve a mostrar todo", async () => {
  const { doc, change } = loadContent(PAGE.replace('<div id="slot"></div>', '<div id="slot"><div role="heading">AI Overview</div></div>'));
  await tick();
  assert.equal(doc.querySelectorAll(".noaio-hidden").length, 2);
  change({ enabled: false });
  await tick();
  assert.equal(doc.querySelectorAll(".noaio-hidden").length, 0);
});

test("content script: la opción 'Modo IA' se respeta", async () => {
  const { doc, change } = loadContent(PAGE, { hideAiMode: false });
  await tick();
  assert.ok(!doc.getElementById("aimode").classList.contains("noaio-hidden"));
  change({ hideAiMode: true });
  await tick();
  assert.ok(doc.getElementById("aimode").classList.contains("noaio-hidden"));
});
