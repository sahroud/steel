const test=require("node:test");
const assert=require("node:assert/strict");
const store=require("./reaction-combo-store.js");
function memory(){const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};}
function combo(signature,nodeId="N1"){return {nodeId,name:"SLS-1",factors:{DEAD_ROOF:1,LIVE_ROOF:1,BALANCED_SNOW_ROOF:0,WIND_FROM_LEFT:0,WIND_FROM_RIGHT:0,WIND_FROM_FRONT:0,WIND_FROM_REAR:0},total:[1,2,3,4,5,6],projectSignature:signature,detail:["G=1"],createdAt:"2026-12-04T00:00:00.000Z"};}
test("signature is stable and excludes combination coefficients and label",()=>{
 const a=[{name:"span",value:"12"},{name:"factorDEAD_ROOF",value:"1.2"},{name:"reactionComboName",value:"SLS"}];
 const b=[{name:"reactionComboName",value:"ULS"},{name:"span",value:"12"},{name:"factorDEAD_ROOF",value:"1.4"}];
 assert.equal(store.signature(a),store.signature(b));
 assert.notEqual(store.signature(a),store.signature([{name:"span",value:"18"}]));
});
test("combos survive reload for the same project signature",()=>{
 const storage=memory(),sig="project-a",items=[combo(sig)];
 assert.equal(store.save(storage,"combos",sig,items),true);
 assert.equal(store.load(storage,"combos",sig).length,1);
});
test("combos from another project are never restored",()=>{
 const storage=memory();store.save(storage,"combos","project-a",[combo("project-a")]);
 assert.deepEqual(store.load(storage,"combos","project-b"),[]);
});
test("corrupt or incomplete stored reactions are rejected",()=>{
 const storage=memory(),sig="project-a";
 storage.setItem("combos",JSON.stringify({version:1,signature:sig,items:[combo(sig),{...combo(sig),total:[1,2]}]}));
 assert.equal(store.load(storage,"combos",sig).length,1);
});
test("stored reactions reject numeric strings, blanks, and empty provenance",()=>{
 const storage=memory(),sig="project-a";
 const good=combo(sig);
 const bad=[
  {...good,total:["",2,3,4,5,6]},
  {...good,total:["1",2,3,4,5,6]},
  {...good,factors:{DEAD_ROOF:"1"}},
  {...good,factors:{DEAD_ROOF:1}},
  {...good,nodeId:"   "},
  {...good,name:" "},
  {...good,projectSignature:""},
  {...good,detail:[]},
  {...good,detail:[" "]}
 ];
 storage.setItem("combos",JSON.stringify({version:1,signature:sig,items:[good,...bad]}));
 assert.equal(store.load(storage,"combos",sig).length,1);
});
test("storage failures are non-fatal",()=>{
 const broken={getItem(){throw Error("blocked")},setItem(){throw Error("blocked")}};
 assert.deepEqual(store.load(broken,"combos","x"),[]);
 assert.equal(store.save(broken,"combos","x",[]),false);
});
