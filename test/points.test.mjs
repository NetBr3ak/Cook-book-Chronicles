import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

// Enough of a page for when.js to fill one block of the book.
const book = (kept, now, block) => {
    class Clock extends Date {
        constructor(...parts) { super(...(parts.length ? parts : [now])); }
        static now() { return +now; }
    }
    const node = (rest = {}) => ({ textContent: "", dataset: {}, classList: { toggle() {} }, addEventListener() {}, append() {}, remove() {}, replaceChildren() {}, setAttribute() {}, ...rest });
    const before = node({ textContent: "start before" }), out = node({ previousElementSibling: before });
    const hint = node({ firstChild: { data: "" } }), button = node(), choice = node({ previousSibling: { data: "To eat at " } });
    const parts = { select: choice, output: out, ".hint": hint };
    const events = {};
    vm.runInNewContext(read("when.js"), {
        Date: Clock,
        KEEP: { read: (key) => kept[key] ?? null, write() {} },
        document: { documentElement: { lang: "en", hasAttribute: () => false }, addEventListener() {}, createElement: () => button, querySelectorAll: () => [{ dataset: block, querySelector: (name) => parts[name] }] },
        Option: class {},
        CustomEvent: class { constructor(type, { detail }) { Object.assign(this, { type, detail }); } },
        addEventListener: (type, run) => { events[type] = run; },
        dispatchEvent: ({ type, detail }) => { events[type] = detail; },
        setInterval() {},
    });
    return { start: `${before.textContent} ${out.textContent}`, hint: hint.firstChild.data, button: button.textContent, meal: events.plan.meal, events, out };
};
const at = (hours, minutes = 0) => new Date(2026, 5, 15, hours, minutes);
const sushi = { total: "45", open: "start at" }, soup = { total: "75" };

test("the book counts the cooling that was set on the recipe, and only for the rice", () => {
    assert.equal(book({ cooling: "30" }, at(12), sushi).start, "start at 17:45");
    assert.equal(book({ cooling: "30" }, at(12), soup).start, "start before 17:45");
    // The recipe says "ideally within an hour", so an hour is the plan until the cook sets less.
    assert.equal(book({}, at(12), sushi).start, "start at 17:15");
    assert.equal(book({ cooling: "0" }, at(12), sushi).start, "start before 18:15");
    assert.equal(book({ cooling: "500" }, at(12), sushi).start, "start at 17:15");
});

test("a book that the browser kept reads the hour and the cooling again", () => {
    const kept = {}, page = book(kept, at(12), sushi);
    Object.assign(kept, { eat: "20:00", cooling: "30" });
    page.events.pageshow({ persisted: true });
    assert.equal(page.out.textContent, "18:45");
});

test("a late cook reads the offer and presses the hour", () => {
    const page = book({}, at(18, 25), soup);
    assert.equal(page.hint, "Too late for 19:00. Start now and eat at 19:45.");
    assert.equal(page.button, "Set 19:45");
    assert.equal(+page.meal, +at(19, 40));
});
