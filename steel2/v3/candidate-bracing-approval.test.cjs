"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const api=require("./candidate-bracing-approval.js");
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
