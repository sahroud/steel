"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const api=require("./member-stability-input.js");
const model=()=>({members:[{id:"M1",length:6},{id:"M2",length:4}]});
test("template follows actual member IDs and leaves every engineering choice blank",()=>{
 const p=api.createTemplate(model());
 assert.equal(p.schema,api.SCHEMA);
 assert.deepEqual(Object.keys(p.members),["M1","M2"]);
 assert.equal(p.members.M1.compression.applicable,null);
 assert.equal(p.members.M1.compression.effectiveLengthY_m,"");
 assert.equal(p.members.M1.lateralTorsional.unbracedLength_m,"");
 assert.equal(p.members.M1.torsional.restraintVerified,false);
});
test("template refuses blank or duplicate model member identity",()=>{
 assert.throws(()=>api.createTemplate({members:[{id:"M1"},{id:"M1"}]}),/خالی یا تکراری/);
 assert.throws(()=>api.createTemplate({members:[{id:""}]}),/خالی یا تکراری/);
});
test("attaches member stability data by exact ID without mutating source model",()=>{
 const m=model(),payload=api.createTemplate(m);
 payload.members.M1.compression.applicable=true;
 const out=api.attach(m,payload);
 assert.equal(out.members[0].stability.compression.applicable,true);
 assert.equal(out.members[1].stability.compression.applicable,null);
 assert.equal(m.members[0].stability,undefined);
});
test("missing member data stays absent so readiness audit can fail closed",()=>{
 const m=model(),out=api.attach(m,{schema:api.SCHEMA,members:{M1:{}}});
 assert.deepEqual(out.members[0].stability,{});
 assert.equal(out.members[1].stability,undefined);
});
test("rejects wrong schema and IDs not present in the current model",()=>{
 assert.throws(()=>api.attach(model(),{schema:"old",members:{}}),/schema/);
 assert.throws(()=>api.attach(model(),{schema:api.SCHEMA,members:{M9:{}}}),/خارج از مدل/);
});
