import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../when.js", import.meta.url), "utf8");
const WHEN = vm.runInNewContext(`${source};WHEN`, { Date });
const at = (hours, minutes = 0, day = 15) => new Date(2026, 5, day, hours, minutes);

test("the start is the hour of the meal less the time of the recipe", () => {
    const plan = WHEN.plan("19:00", 75, at(16));
    assert.equal(WHEN.clock(plan.start), "17:45");
    assert.equal(plan.late, false);
    assert.equal(plan.wait, 105);
});

test("a start that has passed is late, and the next quarter of an hour that is possible is offered", () => {
    const plan = WHEN.plan("19:00", 75, at(18, 2));
    assert.equal(plan.late, true);
    assert.equal(WHEN.clock(plan.soonest), "19:30");
});

test("the very minute of the start is not late", () => {
    assert.equal(WHEN.plan("19:00", 75, at(17, 45)).late, false);
});

test("an hour that has passed today means tomorrow", () => {
    const plan = WHEN.plan("08:00", 45, at(21));
    assert.deepEqual([plan.eat.getDate(), WHEN.clock(plan.start), plan.late], [16, "07:15", false]);
});

test("a meal just after midnight starts on the day before", () => {
    const plan = WHEN.plan("00:30", 75, at(20));
    assert.deepEqual([plan.start.getDate(), WHEN.clock(plan.start)], [15, "23:15"]);
});

test("a length is said in hours and minutes, in both languages", () => {
    assert.deepEqual([0, 45, 60, 75].map((m) => WHEN.span(m)), ["0 min", "45 min", "1 hr", "1 hr 15 min"]);
    assert.equal(WHEN.span(135, true), "2 godz. 15 min");
});
