"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
global.window=global;
require("./engine-core.js");
const engine=global.SahroudSteel3D;
function analyze(roll){
 const model={nodes:[{id:"A",x:0,y:0,z:0},{id:"B",x:2,y:0,z:0}],
  members:[{id:"AB",start:"A",end:"B",sectionKey:"test",sectionRollDeg:roll}]};
 return engine.analyze(model,{sectionResolver:()=>({E:200e9,G:77e9,A:.01,Iy:8e-6,Iz:2e-6,J:1e-5}),
  supports:[{nodeId:"A",fixedDofs:[0,1,2,3,4,5]}],
  nodalLoads:[{nodeId:"B",values:[0,-1000,0,0,0,0]}]});
}
function close(a,b){return Math.abs(a-b)<1e-8;}
test("zero-degree section roll preserves the existing solver local axes",()=>{
 const axes=analyze(0).members[0].localAxes;
 assert.deepEqual(axes.x,[1,0,0]);
 assert.deepEqual(axes.y,[0,1,0]);
 assert.deepEqual(axes.z,[0,0,1]);
});
test("90-degree section roll rotates local y and z while preserving a right-handed frame",()=>{
 const axes=analyze(90).members[0].localAxes;
 assert.ok(close(axes.y[0],0)&&close(axes.y[1],0)&&close(axes.y[2],1));
 assert.ok(close(axes.z[0],0)&&close(axes.z[1],-1)&&close(axes.z[2],0));
 const cross=[axes.x[1]*axes.y[2]-axes.x[2]*axes.y[1],axes.x[2]*axes.y[0]-axes.x[0]*axes.y[2],axes.x[0]*axes.y[1]-axes.x[1]*axes.y[0]];
 assert.ok(cross.every((v,i)=>close(v,axes.z[i])));
});
test("numeric-string section roll is accepted but booleans and whitespace are rejected",()=>{
 assert.ok(close(analyze("90").members[0].localAxes.y[2],1));
 for(const bad of [true,false,"   "])assert.throws(()=>analyze(bad),/زاویه چرخش مقطع/);
});
