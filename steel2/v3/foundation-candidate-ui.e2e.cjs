"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const {spawn}=require("node:child_process");
const {chromium}=require("playwright");

test("foundation candidate UI builds, exports, imports and clears active SLS/ULS packages in Chromium",async()=>{
  const server=spawn("python3",["-m","http.server","8768","--bind","127.0.0.1"],{cwd:process.cwd(),stdio:"ignore"});
  let browser;
  try{
    let ready=false;
    for(let i=0;i<40;i++){
      try{const response=await fetch("http://127.0.0.1:8768/steel2/v3/index.html");if(response.ok){ready=true;break;}}
      catch{}
      await new Promise(resolve=>setTimeout(resolve,250));
    }
    assert.equal(ready,true,"static test server did not start");
    browser=await chromium.launch({headless:true});
    const page=await browser.newPage({acceptDownloads:true});
    const pageErrors=[];
    page.on("pageerror",error=>pageErrors.push(error.message));
    await page.goto("http://127.0.0.1:8768/steel2/v3/index.html",{waitUntil:"load"});
    await page.waitForFunction(()=>!!window.SahroudFoundationReactionPackage&&!!window.SahroudSteelReactionComboStore);

    await page.locator('[data-step="foundation"]').click();

    const cases=["DEAD_ROOF","LIVE_ROOF","BALANCED_SNOW_ROOF","WIND_FROM_LEFT","WIND_FROM_RIGHT","WIND_FROM_FRONT","WIND_FROM_REAR"];
    // Simulate analysis results already present before the user edits combination factors.
    await page.evaluate(cases=>{
      const select=document.getElementById("foundationReactionNode");
      select.innerHTML="";
      const option=document.createElement("option");
      option.value="SUP-7";option.textContent="گره SUP-7";select.appendChild(option);
      select.value="SUP-7";
      const results={};
      cases.forEach((name,index)=>{
        results[name]={
          success:true,equilibrium:{ok:true},
          supportReactionsAll:[{nodeId:"SUP-7",values:[1000,120000,1500,3000,24000,4000].map(v=>v*(index+1))}]
        };
      });
      window.SahroudSteelV3AnalysisResults=results;
      select.dispatchEvent(new Event("change",{bubbles:true}));
    },cases);
    await page.locator("#reactionComboName").fill("BROWSER-E2E");
    for(const name of cases)await page.locator("#factor"+name).fill("1");
    await page.evaluate(()=>document.activeElement?.blur());
    assert.equal(await page.evaluate(()=>!!window.SahroudSteelV3AnalysisResults),true,
      "editing combination name/factors or selecting a support node must not invalidate roof analysis");

    await page.locator("#reactionComboBuildCandidate").click();
    await page.waitForTimeout(100);
    const buildDebug=await page.evaluate(()=>({
      active:window.SahroudFoundationReactionPackage.getActiveCandidate()?.classification||null,
      message:document.getElementById("reactionComboResult")?.textContent||"",
      node:document.getElementById("foundationReactionNode")?.value||"",
      analysisAvailable:!!window.SahroudSteelV3AnalysisResults,
      cases:Object.keys(window.SahroudSteelV3AnalysisResults||{})
    }));
    assert.equal(buildDebug.active,"ULS","ULS candidate was not activated: "+JSON.stringify(buildDebug));
    const uls=await page.evaluate(()=>window.SahroudFoundationReactionPackage.getActiveCandidate());
    assert.equal(uls.verification.status,"UNVERIFIED");

    const [download]=await Promise.all([
      page.waitForEvent("download"),
      page.locator("#reactionCandidateExport").click()
    ]);
    const downloadPath=await download.path();
    assert.ok(downloadPath,"candidate export did not create a downloadable file");
    const exportedUls=JSON.parse(fs.readFileSync(downloadPath,"utf8"));
    assert.equal(exportedUls.classification,"ULS");
    assert.equal(exportedUls.verification.status,"UNVERIFIED");

    await page.locator("#reactionComboBuildSlsCandidate").click();
    await page.waitForFunction(()=>window.SahroudFoundationReactionPackage.getActiveCandidate()?.classification==="SLS");
    const sls=await page.evaluate(()=>window.SahroudFoundationReactionPackage.getActiveCandidate());
    assert.equal(sls.verification.status,"UNVERIFIED");

    const importInput=page.locator("#reactionCandidateImportFile");
    await importInput.setInputFiles({
      name:"candidate-uls.json",mimeType:"application/json",
      buffer:Buffer.from(JSON.stringify(exportedUls))
    });
    await page.waitForFunction(()=>window.SahroudFoundationReactionPackage.getActiveCandidate()?.classification==="ULS");

    // Rebuild a fresh SLS candidate through the real UI before importing it.
    await page.locator("#reactionComboBuildSlsCandidate").click();
    await page.waitForFunction(()=>window.SahroudFoundationReactionPackage.getActiveCandidate()?.classification==="SLS");
    const slsJson=await page.evaluate(()=>window.SahroudFoundationReactionPackage.serializeServiceCandidate(
      window.SahroudFoundationReactionPackage.getActiveCandidate()
    ));
    await importInput.setInputFiles({
      name:"candidate-sls.json",mimeType:"application/json",
      buffer:Buffer.from(slsJson)
    });
    await page.waitForFunction(()=>document.getElementById("reactionComboResult")?.textContent.includes("بسته نامزد از فایل بازیابی شد"));
    assert.equal(await page.evaluate(()=>window.SahroudFoundationReactionPackage.getActiveCandidate().classification),"SLS");
    assert.equal(await page.evaluate(()=>window.SahroudFoundationReactionPackage.getActiveCandidate().verification.status),"UNVERIFIED");

    await page.locator("#foundationReactionNode").evaluate(el=>{el.value="";});
    await page.locator("#reactionComboBuildCandidate").click();
    await page.waitForFunction(()=>window.SahroudFoundationReactionPackage.getActiveCandidate()===null);
    assert.match(await page.locator("#reactionComboResult").textContent(),/ساخت بسته نامزد ناموفق/);

    await page.locator("#foundationReactionNode").selectOption("SUP-7");
    await page.locator("#reactionComboBuildSlsCandidate").click();
    await page.waitForFunction(()=>window.SahroudFoundationReactionPackage.getActiveCandidate()?.classification==="SLS");
    await importInput.setInputFiles({
      name:"invalid.json",mimeType:"application/json",buffer:Buffer.from("{invalid")
    });
    await page.waitForFunction(()=>document.getElementById("reactionComboResult")?.textContent.includes("بارگذاری بسته نامزد رد شد"));
    assert.equal(await page.evaluate(()=>window.SahroudFoundationReactionPackage.getActiveCandidate()),null);
    assert.deepEqual(pageErrors,[],"browser runtime raised JavaScript errors during candidate UI workflow");
  }finally{
    if(browser)await browser.close();
    server.kill("SIGTERM");
  }
});

test("footing UI blocks legacy ABA tension calculation pending M9 implementation and keeps print gate blocked",async()=>{
  const server=spawn("python3",["-m","http.server","8769","--bind","127.0.0.1"],{cwd:process.cwd(),stdio:"ignore"});
  let browser;
  try{
    let ready=false;
    for(let i=0;i<40;i++){
      try{const response=await fetch("http://127.0.0.1:8769/steel2/v3/index.html");if(response.ok){ready=true;break;}}
      catch{}
      await new Promise(resolve=>setTimeout(resolve,250));
    }
    assert.equal(ready,true,"static test server did not start");
    browser=await chromium.launch({headless:true});
    const page=await browser.newPage();
    const pageErrors=[];
    page.on("pageerror",error=>pageErrors.push(error.message));
    await page.goto("http://127.0.0.1:8769/steel2/v3/index.html",{waitUntil:"load"});
    await page.waitForFunction(()=>!!window.SahroudFoundationAnchorageCalc&&!!window.SahroudFoundationAnchorageReview&&!!window.SahroudSteelFoundationRebar);
    await page.locator('[data-step="foundation"]').click();
    await page.locator("#foundationAnchorageInput").evaluate(el=>{el.closest("details").open=true;});
    const item={type:"starter_bar",barMark:"E2E-S1",anchorageReview:{
      sourceReference:"مبحث نهم - نیازمند بازنویسی موتور",codeEdition:"۱۳۹۹",bendRequired:false,hookRequired:false,
      calculationInputs:{forceType:"tension",barSurface:"deformed",barDiameterMm:16,fyMpa:420,fcMpa:30,clearCoverMm:50,clearSpacingMm:100,
        barGrade:"S420",coating:"uncoated",concreteType:"normal",barOrientation:"vertical",freshConcreteBelowMm:0,providedDevelopmentLengthMm:400,
        lapSplice:{required:true,contactType:"contact",providedToRequiredSteelRatio:2,splicedFraction:0.5,providedLengthMm:400}}
    }};
    await page.locator("#foundationAnchorageInput").fill(JSON.stringify([item]));
    await page.locator("#anchorageReviewNow").click();
    const output=await page.locator("#anchorageEditorList").textContent();
    assert.match(output,/calculated-unverified/);
    assert.match(output,/ld=353\.3 mm/);
    assert.match(output,/lst=353\.3 mm/);
    assert.doesNotMatch(output,/NaN/);
    const gate=await page.evaluate(item=>{
      const audit=window.SahroudFoundationAnchorageReview.review([item],null);
      const readiness=window.SahroudSteelFoundationRebar.assessPrintReadiness({
        axes:[{name:"X",provided:1200,req:1000},{name:"Z",provided:1200,req:1000}],
        verticalLayerCheck:{status:"geometric_fit"},planObstacleCheck:{status:"clear"}
      },audit);
      return {auditStatus:audit.status,auditReady:audit.ready,printReady:readiness.ready,reasons:readiness.reasons};
    },item);
    assert.equal(gate.auditStatus,"incomplete-or-unverified");
    assert.equal(gate.auditReady,false);
    assert.equal(gate.printReady,false);
    assert.match(gate.reasons.join(" "),/مهاری/);
    assert.deepEqual(pageErrors,[]);
  }finally{
    if(browser)await browser.close();
    server.kill("SIGTERM");
  }
});
