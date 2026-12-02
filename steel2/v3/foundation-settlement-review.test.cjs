"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
global.window={};
require("./foundation-settlement-review.js");
const review=global.window.SahroudFoundationSettlementReview.review;
const valid={totalSettlementMm:18,totalLimitMm:25,differentialSettlementMm:7,differentialLimitMm:10,sourceReference:"گزارش ژئوتکنیک، صفحه ۳۲"};
test("settlement report values within supplied limits are classified correctly",()=>{
 const r=review(valid);
 assert.equal(r.status,"within_user_supplied_limits");
 assert.equal(r.totalPass,true);
 assert.equal(r.differentialPass,true);
});
test("settlement exceeding either supplied limit is flagged",()=>{
 assert.equal(review({...valid,differentialSettlementMm:12}).status,"exceeds_user_supplied_limits");
 assert.equal(review({...valid,totalSettlementMm:26}).status,"exceeds_user_supplied_limits");
});
test("settlement review rejects missing reference and invalid values",()=>{
 assert.throws(()=>review({...valid,sourceReference:""}),/مرجع گزارش/);
 assert.throws(()=>review({...valid,totalSettlementMm:-1}),/نامنفی/);
 assert.throws(()=>review({...valid,totalLimitMm:"abc"}),/نامنفی/);
});
delete global.window;
