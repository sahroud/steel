const test=require("node:test");
const assert=require("node:assert/strict");
const {buildReport}=require("./member-readiness-report.js");
test("report lists every member and keeps non-assessable status",()=>{
 const html=buildReport({memberCount:2,inputReadyCount:1,inputIncompleteCount:1,errors:[],rows:[
  {memberId:"C-01",sectionKey:"column",sectionProfile:"IPE 300",lengthM:4,inputStatus:"INPUTS_PRESENT",issues:[]},
  {memberId:"R-02",sectionKey:"rafter",sectionProfile:"Built-up",lengthM:8,inputStatus:"INCOMPLETE",issues:["مدرک مهار ثبت نشده"]}
 ]},{name:"سوله آزمایشی"});
 assert.match(html,/C-01/);assert.match(html,/R-02/);
 assert.match(html,/NOT_ASSESSABLE/);
 assert.match(html,/کنترل ظرفیت آیین‌نامه‌ای محاسبه نشده/);
 assert.match(html,/مدرک مهار ثبت نشده/);
 assert.doesNotMatch(html,/>PASS</);
});
test("report escapes untrusted member text",()=>{
 const html=buildReport({rows:[{memberId:"<script>alert(1)</script>",sectionKey:"x",inputStatus:"INCOMPLETE",issues:["<img src=x onerror=alert(1)>"]}]});
 assert.doesNotMatch(html,/<script>alert/);
 assert.match(html,/&lt;script&gt;/);
 assert.match(html,/&lt;img/);
});
test("report refuses to build without readiness rows",()=>{
 assert.throws(()=>buildReport(null),/ممیزی اعضا موجود نیست/);
});
