const fs = require("fs");
const path = require("path");
const vm = require("vm");

// 1. Verify all frontend JS modules parse cleanly with zero syntax errors
const jsDir = path.join(__dirname, "../static/js");
const files = fs.readdirSync(jsDir).filter((f) => f.endsWith(".js"));
if (files.length < 8) throw new Error("Expected modular JS files in static/js");
for (const file of files) {
  const code = fs.readFileSync(path.join(jsDir, file), "utf8");
  new vm.Script(code, { filename: file });
}

// 2. Test api.js helpers (formatDuration, iconFor, offline snapshot cache)
const store = {};
const sandbox = {
  window: {},
  location: { hash: "#abc123" },
  localStorage: {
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
if (API.formatDuration(3661) !== "01:01:01") throw new Error("formatDuration failed");
if (API.formatDuration(0) !== "00:00:00") throw new Error("formatDuration(0) failed");
if (API.iconFor("rain") !== "🌧") throw new Error("iconFor failed");

API.saveSnapshotCache({ test: 123 });
const loaded = API.loadSnapshotCache();
if (!loaded || loaded.data.test !== 123) throw new Error("offline snapshot cache failed");

console.log("PASS: All " + files.length + " frontend modules parsed cleanly and API/cache helpers verified.");
