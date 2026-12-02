"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
global.window={};
require("./foundation-settlement-review.js");
const api=global.window.SahroudFoundationSettlementReview;\nconst review=api.review;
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

test("UI adapter prints a readable multiline result and records status",()=>{
 const values={settlementTotalReported:"18",settlementTotalLimit:"25",settlementDifferentialReported:"7",settlementDifferentialLimit:"10",settlementSource:"گزارش ژئوتکنیک صفحه ۳۲"};
 let click;
 const output={textContent:"",dataset:{}};
 const button={addEventListener:(name,fn)=>{if(name==="click")click=fn;}};
 const form={elements:{namedItem:name=>({value:values[name]??""})}};
 const doc={getElementById:id=>({"projectForm":form,"foundationSettlementReviewBtn":button,"foundationSettlementReviewResult":output}[id]||null)};
 api.attach(doc);
 click();
 assert.equal(output.dataset.status,"within_user_supplied_limits");
 assert.equal(output.textContent.split(String.fromCharCode(10)).length,6);
 assert.equal(output.textContent.includes(String.fromCharCode(92)+"n"),false);
});
