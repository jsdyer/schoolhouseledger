import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {annualCosts,deskState,deskLink,winningIndex} from "../web/desk-model.mjs";

const data = JSON.parse(readFileSync(new URL("../web/data/edition.json",import.meta.url)));
const rows = annualCosts(data.schools);
const play = "#desks=1895&view=play", reveal = "#desks=1895&view=answer";

test("The equal totals appear on each school's report page",()=>{
  const {pair} = deskState(rows,play);
  assert.deepEqual(pair.map(r=>[r.name,r.enrolled,r.total,r.printed,r.page]),[
    ["Aldergrove",26,640,260,70],["Cloverdale",66,640,274,84]]);
  assert.equal(winningIndex(pair),2);
  assert.deepEqual(pair.map(r=>r.pupil.toFixed(2)),["24.62","9.70"]);
  assert.equal(winningIndex(pair,true),0);
  assert.equal(winningIndex(pair.slice().reverse(),true),1);
  assert.equal(rows.length,7);
  assert.ok(rows.every(r=>r.total===640));
  assert.equal(rows[0].name,"Port Kells");
  assert.equal(rows[0].enrolled,18);
  assert.equal(rows.at(-1).name,"Cloverdale");
});

test("Shared selections round trip unambiguously, including punctuation in school names",()=>{
  for(const hash of [play, reveal, reveal+"&first=Port+Kells&second=Langley%2C+East&unit=pupil&all=1"])
    assert.equal(deskLink(deskState(rows,hash)),hash);
  assert.equal(deskLink(deskState(rows,play+"&first=Port+Kells&second=Mud+Bay&unit=pupil&all=1")),play);
  assert.equal(deskLink(deskState(rows,reveal+"&first=Mud+Bay&second=Mud+Bay")),reveal);
  assert.equal(deskLink(deskState(rows,reveal+"&first=bad&second=Port+Kells")),reveal);
  for(const hash of ["#schools","#desks=1894","#school=Cloverdale&year=1895",""])
    assert.equal(deskState(rows,hash),null);
  assert.equal(deskState(rows.slice(1,2),reveal),null);
});

test("Additional rows are ranked using their own costs and enrolments",()=>{
  const school = (enrolled,spending) => ({years:{1895:{enrolled,spending}}});
  const more = annualCosts({...data.schools,Highest:school(2,100),Free:school(9,0),
    Missing:school(21,null),Empty:school(0,190),Earlier:{years:{1894:{enrolled:1,spending:1}}}});
  assert.equal(more.length,9);
  assert.equal(more[0].pupil,50);
  assert.equal(more.at(-1).total,0);
  assert.equal(winningIndex(more),1);
  assert.equal(winningIndex(more,true),0);
});
