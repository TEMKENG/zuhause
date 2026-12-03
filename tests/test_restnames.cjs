const assert = require('node:assert/strict');
const names = require('../static/js/allah-names.js');
const R = require('../static/js/restnames.js');
assert.equal(names.length, 99);
assert.equal(new Set(names.map(n => n.arabic)).size, 99);
for (const [i,n] of names.entries()) {
  assert.equal(n.id, i+1);
  for (const k of ['arabic','transliteration','meaning','explanation','practice']) assert.ok(n[k].trim(), k);
  assert.match(n.arabic, /[\u0600-\u06ff]/);
  assert.doesNotMatch(n.transliteration, /[\u0400-\u04ff]/);
}
function harness(storage, interval = R.INTERVAL_MS) {
  let now=1000, hidden=false, renders=[], id=0;
  const timers = new Map(), dl=new Map(), wl=new Map();
  const events = m => ({addEventListener(k,f) { m.set(k,f); }, removeEventListener(k,f) { assert.equal(m.get(k),f); m.delete(k); }});
  const ctl = R.createController({storage, interval, now:()=>now, random:()=>0.4,
    document: events(dl), window: events(wl), isHidden:()=>hidden,
    setTimeout(f,ms) { timers.set(++id,{f,at:now+ms}); return id; }, clearTimeout(i) { timers.delete(i); }, render:i=>renders.push(i)});
  return {ctl,timers,dl,wl,renders, time(t) { now=t; }, tick() { [...timers.values()].filter(t=>t.at<=now).forEach(t=>t.f()); },
    hidden(v) {hidden=v; if(dl.has('visibilitychange'))dl.get('visibilitychange')();}};
}
let value=null;
const storage={getItem:()=>value,setItem:(k,v)=>{value=v;}};
let h=harness(storage);h.ctl.start();
const first=h.ctl.current(); assert.equal(h.renders.length,1);
for(let i=0;i<20;i++)h.ctl.start();
assert.equal(h.timers.size,1);assert.equal(h.dl.size,1);assert.equal(h.wl.size,1);
h.time(300999);h.ctl.check();assert.equal(h.ctl.current(),first);
h.time(301000);h.tick();assert.notEqual(h.ctl.current(),first);
assert.equal(h.renders.length,2);
const seen=[first,h.ctl.current()];
for(let i=2;i<99;i++){h.time(1000+i*300000);h.tick();seen.push(h.ctl.current());}
assert.equal(new Set(seen).size,99);
h.time(1000+99*300000);h.tick();assert.notEqual(h.ctl.current(),seen[98]);
// Pause retains remaining active time, not idle wall-clock time.
h.time(1000+99*300000+120000);h.ctl.stop();
assert.equal(h.timers.size,0);assert.equal(h.dl.size,0);assert.equal(h.wl.size,0);
let saved=h.ctl.current();h=harness(storage);h.time(99999999);h.ctl.start();assert.equal(h.ctl.current(),saved);
h.time(99999999+180000);h.tick();assert.notEqual(h.ctl.current(),saved);
// Hidden: zero timers, no off-screen advance when hiding overdue, one new name on return after days of sleep.
saved=h.ctl.current();h.time(99999999+500000);h.hidden(true);assert.equal(h.timers.size,0);assert.equal(h.ctl.current(),saved);
h.time(999999999);h.hidden(false);assert.notEqual(h.ctl.current(),saved);assert.equal(h.timers.size,1);
assert.equal(h.renders.length,3);assert.equal(h.ctl.getIntervalMs(),R.INTERVAL_MS);h.ctl.stop();h.ctl.stop();
// Starting while hidden renders current name without scheduling a timer.
const hiddenStart=harness(null,60000);hiddenStart.hidden(true);hiddenStart.ctl.start();
assert.equal(hiddenStart.timers.size,0);assert.equal(hiddenStart.renders.length,1);assert.equal(hiddenStart.ctl.getIntervalMs(),60000);
hiddenStart.ctl.stop();
// Corrupt/unavailable storage, backwards clock, duplicate bag.
for(const bad of ['{','null',JSON.stringify({version:1,bag:Array(99).fill(0),index:0,remaining:300000,deadline:null})]) {
 const b=harness({getItem:()=>bad,setItem(){throw Error('quota');}});b.ctl.start();assert.equal(b.timers.size,1);b.time(0);b.ctl.check();b.ctl.stop();assert.equal(b.timers.size,0);
}
const b=harness(null); b.ctl.start();b.ctl.stop();
console.log('PASS: 99 complete names, five minutes, stable render, shuffle cycles, persistence, lifecycle, background and storage fallbacks.');
