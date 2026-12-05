"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const api=require("./code-equation-registry.js");
const unverified={codeId:"IR-NBR10-1401-V5",codeEdition:"پنجم",publicationYear:1401,sourceDocumentId:"pending-primary-pdf",clauseId:"10-2-3",equationId:"pending",page:0,verificationStatus:"UNVERIFIED"};
test("keeps the Iranian Part 10 equation registry explicitly unverified until the primary source is reviewed",()=>{
 const r=api.validateRecord(unverified);
 assert.equal(r.valid,false);
 assert.equal(api.isExecutable(unverified),false);
 assert.throws(()=>api.assertExecutable(unverified),/اجرای کنترل ظرفیت مسدود است/);
});
test("rejects records with missing source identity or invalid status",()=>{
 const r=api.validateRecord({codeId:"X",verificationStatus:"PASS"});
 assert.equal(r.valid,false);
 assert.ok(r.issues.length>0);
});
test("requires primary source verification, independent review, implementation identity and reviewer before authorization",()=>{
 const candidate={codeId:"X",codeEdition:"1",publicationYear:2020,sourceDocumentId:"doc-sha",clauseId:"1.2",equationId:"eq-1",page:10,verificationStatus:"APPROVED_FOR_IMPLEMENTATION",primarySourceVerified:true,independentReview:true,implementationId:"engine-x-v1",reviewer:"reviewer",reviewDate:"2026-12-05"};
 assert.equal(api.isExecutable(candidate),true);
 assert.equal(api.assertExecutable(candidate),true);
 for(const key of ["primarySourceVerified","independentReview","implementationId","reviewer","reviewDate"]){
  const bad={...candidate,[key]:false};
  assert.equal(api.isExecutable(bad),false,key+" must be required");
 }
});
test("registry rejects duplicate clause-equation identities and audits non-executable records",()=>{
 assert.throws(()=>api.createRegistry([{...unverified,page:2},{...unverified,page:3}]),/تکراری/);
 const registry=api.createRegistry([unverified]);
 assert.equal(registry.find(unverified.codeId,unverified.clauseId,unverified.equationId).verificationStatus,"UNVERIFIED");
 assert.equal(registry.audit()[0].executable,false);
});
test("returns no match for an equation that is not present in the registry",()=>{
 const registry=api.createRegistry([unverified]);
 assert.equal(registry.find("other","10-2-3","pending"),null);
});
