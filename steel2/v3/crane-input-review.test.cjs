"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {review}=require("./crane-input-review.js");
const complete={
 crane:"10", craneRatedCapacity_t:10, craneBridgeWeight_kN:85, craneTrolleyWeight_kN:18,
 craneMaxWheelReaction_kN:92, craneMinWheelReaction_kN:24, craneWheelsPerRail:4,
 craneWheelSpacing_m:2.4, craneRailGauge_m:10.5,
 craneLongitudinalForce_kN:18, craneTransverseForce_kN:27,
 craneDynamicIncluded:"yes", craneSource:"گواهی بار چرخ سازنده، صفحه ۴",
 craneEdition:"کاتالوگ سری X، ویرایش ۱۴۰۵"
};
test("without crane selected, crane inputs are not required",()=>{
 const r=review({crane:"none"});
 assert.equal(r.status,"not_applicable");
 assert.equal(r.blockers.length,0);
});
test("complete manufacturer data is recorded but never marked design verified",()=>{
 const r=review(complete);
 assert.equal(r.status,"input_complete_unverified");
 assert.equal(r.ready,true);
 assert.ok(r.warnings.some(x=>x.includes("منتقل نشده‌اند")));
 assert.equal(r.values.craneMaxWheelReaction_kN,92);
});
test("missing manufacturer source blocks completeness",()=>{
 const r=review({...complete,craneSource:""});
 assert.equal(r.ready,false);
 assert.ok(r.blockers.some(x=>x.includes("منبع")));
});
test("minimum wheel reaction cannot exceed maximum",()=>{
 const r=review({...complete,craneMinWheelReaction_kN:100});
 assert.equal(r.ready,false);
});
test("number of wheels and geometry must be positive integers/values",()=>{
 const r=review({...complete,craneWheelsPerRail:2.5});
 assert.equal(r.ready,false);
});
test("dynamic inclusion must be explicitly declared",()=>{
 const r=review({...complete,craneDynamicIncluded:""});
 assert.equal(r.ready,false);
});
