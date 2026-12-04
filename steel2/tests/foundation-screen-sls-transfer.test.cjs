"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");

test("manual unverified reaction combinations cannot enter SLS bearing transfer",()=>{
  global.window={document:{getElementById:()=>null}};
  global.document=global.window.document;
  delete require.cache[require.resolve("../v3/foundation-screen.js")];
  require("../v3/foundation-screen.js");
  const guard=global.window.SahroudFoundationScreenGuards.assertVerifiedSlsTransfer;
  assert.throws(()=>guard({classification:"user-defined-unverified",status:"not-verified"}),/ترکیب دستی\/تأییدنشده/);
  assert.throws(()=>guard({classification:"ULS",status:"verified",sourceReference:"ref"}),/ترکیب دستی\/تأییدنشده/);
  assert.throws(()=>guard({classification:"single-load-case",status:"unverified"}),/ترکیب دستی\/تأییدنشده/);
  assert.throws(()=>guard({classification:"SLS",status:"verified",sourceReference:""}),/ترکیب دستی\/تأییدنشده/);
  assert.equal(guard({classification:"SLS",status:"verified",sourceReference:"مرجع مصوب، صفحه ۴"}),true);
  delete global.window;
  delete global.document;
});
