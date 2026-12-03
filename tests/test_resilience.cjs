const assert = require('node:assert/strict');
const M = require('../static/js/resilience.js');
const node = (id, dependsOn=[], plan='') => ({id,label:id,dependsOn,plan});
const state = (nodes,failed=[]) => ({version:1,nodes,failed});
const base=state([node('power'),node('water'),node('router',['power']),node('work',['router']),node('cook',['power','water'])],['power']);
let a=M.analyze(base);
assert.equal(a.direct,1);assert.equal(a.blocked,3);
assert.deepEqual(a.entries.find(n=>n.id==='work').paths,[['work','router','power']]);
assert.deepEqual(a.recovery[0].recovered,['router','work','cook']);
const multi=state(base.nodes,['power','water']);a=M.analyze(multi);
assert.equal(a.blocked,3);
assert.equal(a.recovery.find(n=>n.id==='power').count,2);
assert.equal(a.recovery.find(n=>n.id==='water').count,0);
assert.deepEqual(a.entries.find(n=>n.id==='cook').sources,['power','water']);
// A direct failure also blocked by its own prerequisite cannot be 'restored' by its switch alone.
a=M.analyze(state(base.nodes,['power','router']));assert.equal(a.recovery.find(n=>n.id==='router').count,0);
assert.equal(a.recovery.find(n=>n.id==='power').count,1); // cook only; router still failed
const d=state([node('a'),node('b',['a']),node('c',['a']),node('d',['b','c'])],['a']);
a=M.analyze(d);assert.equal(a.entries[3].sources.length,1);assert.equal(a.entries[3].paths.length,1);
assert.equal(M.analyze(M.defaults()).blocked,0);
assert.equal(M.analyze(state([])).entries.length,0);
for (const bad of [null,{},state([node('a'),node('a')]),state([node('a',['x'])]),state([node('a',['a'])]),state([node('a',['b']),node('b',['a'])]),state([node('a')],['missing']),state([node('a')],['a','a']),state([node('a',['b','b']),node('b')]),state([node('a',[], 'x'.repeat(1201))]),state([node('__proto__')]),state(Array.from({length:51},(_,i)=>node('n'+i)))]) assert.throws(()=>M.validate(bad));
assert.throws(()=>M.upsert(base,node('power',['work'])),/Kreis/);
assert.throws(()=>M.remove(base,'power'),/Voraussetzung/);
const removed=M.remove(base,'cook');assert.equal(removed.nodes.length,4);
assert.equal(base.nodes.length,5,'edits never mutate source');
const next=M.upsert(base,node('lamp',['power'],'Use own plan'));assert.equal(next.nodes.length,6);
const copy=M.validate(next);copy.nodes[0].dependsOn.push('lamp');assert.equal(next.nodes[0].dependsOn.length,0);
let raw=null;const storage={getItem:()=>raw,setItem:(k,v)=>{assert.equal(k,M.KEY);raw=v;}};
assert.equal(M.load(storage).state.nodes.length,8);
assert.equal(M.save(storage,next),'');assert.deepEqual(M.load(storage).state,next);
raw='{bad';assert.match(M.load(storage).warning,/ungültig/);assert.equal(raw,'{bad','invalid backup preserved');
assert.match(M.save(null,next),/nur bis/);assert.ok(M.load(null).warning);
// Bounded dense graph: no exponentially enumerated paths.
const dense=state(Array.from({length:50},(_,i)=>node('n'+i,Array.from({length:Math.min(i,20)},(_,j)=>'n'+j))),['n0']);
const start=performance.now();a=M.analyze(dense);assert.equal(a.blocked,49);assert.ok(a.entries.every(n=>n.paths.length<=50));
console.log('PASS: dependency propagation, multi-failure recovery, bounded paths, validation, editing and persistence. Dense 50-node analysis: '+(performance.now()-start).toFixed(1)+'ms.');
