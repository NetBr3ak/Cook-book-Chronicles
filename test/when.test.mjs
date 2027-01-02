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

test("an hour out of reach lays every row out for the hour on the button, with no minute done", () => {
    // 04:32 now and a meal at 05:00. Futomaki take 45 minutes and an hour of cooling, the soup 75 minutes.
    const now = at(4, 32);
    const row = (page, cool) => [...readFileSync(new URL(`../recipes_list/${page}.html`, import.meta.url), "utf8").matchAll(/class="(\w+)[^"]*" data-from="(\d+)" data-len="(\d+)"/g)]
        .filter(([, name]) => name !== "free")
        .map(([, name, from, len]) => ({ from: Number(from) + (name === "board" && cool), len: name === "cool" ? cool : Number(len) }));
    for (const [page, cool, minutes, hours, meal] of [
        ["futomaki_sushi", 60, 105, ["04:45", "05:05", "06:05"], "06:30"],
        ["zuppa_toscana", 0, 75, ["04:45", "05:05", "05:20", "05:30", "05:35"], "06:00"],
    ]) {
        const plan = WHEN.plan("05:00", minutes, now);
        const rows = row(page, cool).map(({ from, len }, n) => {
            const { shift, done } = WHEN.row(n, from, len, { ...plan, start: plan.first, now });
            assert.equal(done, 0);
            return [+plan.first + (from + shift) * 60000, len];
        });
        assert.equal(plan.late, true);
        assert.deepEqual(rows.map(([start]) => WHEN.clock(new Date(start))), hours);
        const [last, len] = rows.at(-1);
        assert.deepEqual([last + len * 60000, +plan.soonest].map((end) => WHEN.clock(new Date(end))), [meal, meal]);
        assert.equal(WHEN.clock(plan.table), meal);
    }
});
