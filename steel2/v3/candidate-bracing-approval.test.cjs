"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const api=require("./candidate-bracing-approval.js");

global.window=global;
require("./engine-core.js");
const solver=global.SahroudSteel3D;
function solverModel(){
 return {nodes:[{id:"A",x:0,y:0,z:0},{id:"B",x:2,y:0,z:0}],
  members:[{id:"BR-01",start:"A",end:"B",sectionKey:"test",candidate:true,type:"wallBrace"}]};
}
function solve(model){
 return solver.analyze(model,{sectionResolver:()=>({E:200e9,G:77e9,A:.01,Iy:8e-6,Iz:2e-6,J:1e-5}),
  supports:[{nodeId:"A",fixedDofs:[0,1,2,3,4,5]}],
  nodalLoads:[{nodeId:"B",values:[0,-1000,0,0,0,0]}]});
}
test("integration: solver refuses the geometry candidate until documented approval is attached",()=>{
 const m=solverModel(),blocked=api.attach(m,null);
 assert.equal(blocked.members[0].candidateApproved,false);
 assert.throws(()=>solve(blocked),/تحلیل متوقف شد.*پیشنهادی هندسی.*BR-01/);
});
test("integration: solver receives explicit approval and source from the approval adapter",()=>{
 const m=solverModel(),p=api.createTemplate(m);
 p.members["BR-01"]={approved:true,source:"Approved drawing BR-01 revision A"};
 const approved=api.attach(m,p);
 assert.equal(approved.members[0].candidateApproved,true);
 assert.equal(solve(approved).success,true);
});
const model=()=>({members:[
 {id:"B1",candidate:true,type:"wallBrace"},
 {id:"B2",candidate:true,type:"roofBrace"},
 {id:"C1",candidate:false,type:"column"}
]});
test("creates a blank approval template for exact candidate IDs only",()=>{
 const p=api.createTemplate(model());
 assert.equal(p.schema,api.SCHEMA);
 assert.deepEqual(Object.keys(p.members),["B1","B2"]);
 assert.deepEqual(p.members.B1,{approved:false,source:""});
});
test("keeps all candidate braces unapproved when no documentary payload is supplied",()=>{
 const out=api.attach(model(),null);
 assert.equal(out.members[0].candidateApproved,false);
 assert.equal(out.members[1].candidateApproved,false);
 assert.equal(out.members[2].candidate, false);
});
test("attaches explicit approval and source to candidate braces only",()=>{
 const m=model(),p=api.createTemplate(m);
 p.members.B1={approved:true,source:"Approved bracing drawing BR-01, revision A"};
 const out=api.attach(m,p);
 assert.equal(out.members[0].candidateApproved,true);
 assert.equal(out.members[0].candidateApprovalSource,"Approved bracing drawing BR-01, revision A");
 assert.equal(out.members[1].candidateApproved,false);
 assert.equal(out.members[2].candidateApproved,undefined);
 assert.equal(m.members[0].candidateApproved,undefined);
});
test("rejects approval without a documentary source",()=>{
 const p=api.createTemplate(model());p.members.B1={approved:true,source:" "};
 assert.throws(()=>api.attach(model(),p),/بدون مرجع مستند/);
});
test("rejects unknown IDs, invalid flags and wrong schema",()=>{
 const p=api.createTemplate(model());p.members.EXTRA={approved:true,source:"drawing"};
 assert.throws(()=>api.attach(model(),p),/خارج از مدل/);
 const q=api.createTemplate(model());q.members.B1={approved:"yes",source:"drawing"};
 assert.throws(()=>api.attach(model(),q),/باید صریحاً true یا false/);
 assert.throws(()=>api.attach(model(),{schema:"wrong",members:{}}),/نسخه قالب/);
});
test("rejects invalid or duplicate candidate identities",()=>{
 assert.throws(()=>api.createTemplate({members:[{id:"",candidate:true}]}),/خالی یا تکراری/);
 assert.throws(()=>api.createTemplate({members:[{id:"B1",candidate:true},{id:"B1",candidate:true}]}),/خالی یا تکراری/);
});
