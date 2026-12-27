const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("node:assert/strict");

// 1. Verify all frontend JS modules parse cleanly with zero syntax errors
const jsDir = path.join(__dirname, "../static/js");
const files = fs.readdirSync(jsDir).filter((f) => f.endsWith(".js"));
if (files.length < 8) throw new Error("Expected modular JS files in static/js");
for (const file of files) {
  const code = fs.readFileSync(path.join(jsDir, file), "utf8");
  new vm.Script(code, { filename: file });
}

// 2. Test api.js helpers (formatDuration, iconFor, offline snapshot cache)
const store = {familyKey: "legacy"};
const sandbox = {
  window: {},
  location: { hash: "#abc123", pathname: "/" },
  history: { replaceState: (_, __, url) => { store.url = url; } },
  localStorage: {
    removeItem: k => { delete store[k]; },
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); }
  },
  document: {
    getElementById: () => null,
    addEventListener: () => {}
  }
};
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(jsDir, "api.js"), "utf8"), sandbox);

const API = sandbox.ZuhauseAPI;
assert.equal(store.url, "/");
assert.equal(store.familyKey, undefined);
assert.equal(API.key, undefined);
if (API.formatDuration(3661) !== "01:01:01") throw new Error("formatDuration failed");
if (API.formatDuration(0) !== "00:00:00") throw new Error("formatDuration(0) failed");
if (API.iconFor("rain") !== "🌧") throw new Error("iconFor failed");

API.saveSnapshotCache({ test: 123 });
const loaded = API.loadSnapshotCache();
if (!loaded || loaded.data.test !== 123) throw new Error("offline snapshot cache failed");

const { identify, createGreetingGate } = require(path.join(jsDir, "residents.js"));
const descriptor = (offset) => Array.from({ length: 128 }, (_, i) => i === 0 ? offset : 0);
const resident = { id: "one", samples: [descriptor(0), descriptor(0.1)] };
const second = { id: "two", samples: [descriptor(0.4)] };
assert.equal(identify([resident, second], descriptor(0.12)), resident);
assert.equal(identify([resident, second], descriptor(0.25)), null, "ambiguous match");
assert.equal(identify([resident, second], descriptor(1.0)), null, "unknown face");
const gate = createGreetingGate();
const match = { profile: resident, empty: false };
const unknown = { profile: null, empty: false };
const empty = { profile: null, empty: true };
assert.equal(gate(match), null);
assert.equal(gate(unknown), null, "an unclear frame breaks a run of matches");
assert.equal(gate(match), null);
assert.equal(gate(match), null);
assert.equal(gate(match), resident);
for (const observation of [match, empty, empty, unknown, match, match, match]) {
  assert.equal(gate(observation), null, "a short detection gap must not trigger a new greeting");
}
for (const observation of [empty, empty, empty, match, match]) assert.equal(gate(observation), null);
assert.equal(gate(match), resident, "returns after a confirmed absence are greeted");

console.log("PASS: " + files.length + " frontend modules, API/cache helpers and resident greeting rules.");
