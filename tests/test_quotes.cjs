const fs = require("fs");
const path = require("path");
const vm = require("vm");

const src = fs.readFileSync(path.join(__dirname, "../static/js/ambient.js"), "utf8");
const elements = {
  rest: { style: { display: "block" } },
  restQuote: { style: {}, textContent: "" }
};

const sandbox = {
  window: {},
  document: {
    body: { setAttribute() {} },
    createElement: () => ({ style: {}, setAttribute() {} })
  },
  navigator: {},
  Math,
  clearTimeout: () => {},
  setTimeout: (fn) => fn()
};
sandbox.window = sandbox;
sandbox.ZuhauseAPI = { $: (id) => elements[id], toast: () => {} };

vm.createContext(sandbox);
vm.runInContext(src, sandbox);

const ambient = sandbox.ZuhauseAmbient;
ambient.setItems([
  { kind: "note", id: 1, text: "Guten Morgen" },
  { kind: "note", id: 2, text: "Vergiss den Schlüssel nicht" }
]);

let previous = null;
for (let i = 0; i < 30; i++) {
  ambient.showRestNote();
  const current = ambient._getLastRestNote();
  if (previous === current) throw new Error("repeat detected at iteration " + i);
  previous = current;
}

ambient.setItems([]);
ambient.showRestNote();
if (elements.restQuote.textContent !== "") throw new Error("empty board did not clear quote");

console.log("PASS: 30 switches without immediate repetition; empty board clears quote.");
