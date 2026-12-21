import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const edition = JSON.parse(
  readFileSync(new URL("../web/data/edition.json", import.meta.url), "utf8"),
);
import { schoolYear, history } from "../web/model.mjs";
test("entries use the school year ending and keep daily averages separate from enrolment", () => {
  assert.equal(schoolYear(1895), "1894–95");
  const rows = history(
    edition.schools.Langley,
    edition.schools["Langley, East"],
    [1890, 1895],
  );
  assert.equal(rows[1].left.enrolled, 32);
  assert.equal(rows[1].right.daily, 12.85);
  assert.equal(rows[1].left.salary, 50);
  assert.equal(rows[0].left.spending, null);
});
test("a missing school-year remains absent when its comparison school has figures", () => {
  const [row] = history(
    edition.schools["Port Kells"],
    edition.schools.Langley,
    [1890],
  );
  assert.equal(row.left, null);
  assert.equal(row.right.daily, 15.7);
});

import {attendanceValue} from "../web/model.mjs";
test("daily average per hundred uses annual enrolment and preserves gaps", () => {
  assert.equal(attendanceValue({daily: 12.5, enrolled: 25}, "ratio"), 50);
  assert.equal(attendanceValue({daily: 0, enrolled: 5}, "ratio"), 0);
  assert.equal(attendanceValue({daily: 5, enrolled: 0}, "ratio"), null);
  assert.equal(attendanceValue(null, "enrolled"), null);
  assert.equal(attendanceValue({daily: 12.5}, "daily"), 12.5);
});

import { registerRows } from "../web/model.mjs";
test("register orders the chosen school year and keeps gaps distinct from zero", () => {
  const latest = registerRows(edition.schools,1895,"enrolled");
  assert.equal(latest.length,7);
  assert.deepEqual(latest[0], {name:"Cloverdale",value:66});
  const early = registerRows(edition.schools,1890,"daily");
  assert.equal(early.filter(r=>r.value==null).length,2);
  assert.equal(early.find(r=>r.name==="Port Kells").value,null);
  const rows = registerRows({A:{years:{}},B:{years:{1890:{daily:0}}}},1890,"daily");
  assert.deepEqual(rows,[{name:"B",value:0},{name:"A",value:null}]);
});
