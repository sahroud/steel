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

test("report includes supplied project metadata and marks missing fields explicitly",()=>{
 const html=buildReport({rows:[{memberId:"C-01",inputStatus:"INCOMPLETE",issues:[]}]},{
  name:"سوله شاهرود",city:"شاهرود",span:"12",length:"36",columnHeight:"6"
 });
 assert.match(html,/سوله شاهرود/);
 assert.match(html,/شاهرود/);
 assert.match(html,/>12</);
 assert.match(html,/>36</);
 assert.match(html,/>6</);
 const incomplete=buildReport({rows:[{memberId:"C-01",inputStatus:"INCOMPLETE",issues:[]}]},{name:"پروژه"});
 assert.match(incomplete,/ثبت نشده/);
});
