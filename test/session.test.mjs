import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

// The hours of the clock change below are those of Poland.
process.env.TZ = "Europe/Warsaw";
const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const WHEN = vm.runInNewContext(`${read("when.js")};WHEN`, { Date });
const QTY = vm.runInNewContext(`${read("quantities.js")};QTY`);
const at = (hours, minutes = 0, day = 15, seconds = 0) => new Date(2026, 5, day, hours, minutes, seconds);
const pages = ["recipes_list/zuppa_toscana.html", "recipes_list/futomaki_sushi.html", "pl/zuppa_toscana.html", "pl/futomaki_sushi.html"];

test("the meal offered to a late cook grows with the cooling of the rice", () => {
    // 18:25 and 45 minutes make 19:10, so 19:15; with 30 minutes of cooling 19:40, so 19:45.
    assert.equal(WHEN.clock(WHEN.plan("19:00", 45, at(18, 25)).soonest), "19:15");
    assert.equal(WHEN.clock(WHEN.plan("19:00", 75, at(18, 25)).soonest), "19:45");
});

test("the minute of the start is on time until it ends", () => {
    assert.equal(WHEN.plan("19:00", 75, at(17, 45, 15, 59)).late, false);
    assert.equal(WHEN.plan("19:00", 75, at(17, 46)).late, true);
});

test("the day of a begun meal stays, whatever the clock says", () => {
    const plan = WHEN.plan("19:00", 75, at(19, 5), at(19));
    assert.deepEqual([plan.eat.getDate(), WHEN.clock(plan.eat)], [15, "19:00"]);
});

test("a day other than today is named, and stands before the last word", () => {
    const now = at(0, 10), said = (date) => WHEN.phrase("Zacznij o", WHEN.day(date, now, true));
    assert.equal(said(at(23, 15, 14)), "Zacznij wczoraj o");
    assert.equal(said(at(7, 15)), "Zacznij o");
    assert.equal(said(at(7, 15, 16)), "Zacznij jutro o");
    assert.equal(said(at(7, 15, 12)), "Zacznij 12 czerwca o");
    assert.equal(WHEN.phrase("I want to eat at ", "tomorrow"), "I want to eat tomorrow at ");
});

test("an hour that summer time skips moves on, one that winter time repeats comes again", () => {
    const skipped = WHEN.plan("02:30", 75, new Date(2026, 2, 28, 22));
    assert.equal(WHEN.clock(skipped.eat), "03:30");
    assert.equal(skipped.eat - skipped.start, 75 * 60000);
    // The day after the change has its 02:30 again.
    assert.equal(WHEN.clock(WHEN.plan("02:30", 75, new Date(2026, 2, 29, 12)).eat), "02:30");
    const first = new Date(2026, 9, 25, 2, 30), again = WHEN.plan("02:30", 0, new Date(+first + 10 * 60000));
    assert.equal(again.eat - first, 60 * 60000);
});

test("a step that ends late moves the meal by the same minutes", () => {
    const len = [20, 15, 10, 5, 25], start = at(17, 45), eat = at(19);
    const parts = (...done) => len.map((minutes, i) => ({ len: minutes, done: done[i] ?? 0 }));
    const meal = (list, now) => WHEN.clock(WHEN.follow(list, eat, now).meal);
    assert.equal(meal(parts(+at(18, 5)), at(18, 10)), "19:00");
    // The board took 32 minutes instead of 20.
    assert.equal(meal(parts(+at(18, 17)), at(18, 17)), "19:12");
    // The sausage clock was started at 18:15, ten minutes after its time.
    const late = parts(+at(18, 5));
    late[1].ends = +at(18, 30);
    assert.equal(meal(late, at(18, 15)), "19:10");
    // Work done early gives time back, it does not move the meal forward.
    assert.equal(meal(parts(+at(17, 55)), at(17, 56)), "19:00");
    // A part that should be over and is not ends now at the earliest.
    assert.equal(meal(parts(+at(18, 5)), at(18, 40)), "19:20");
    assert.equal(WHEN.follow(parts(+at(18, 5)), eat, at(18, 10)).at, 1);
    assert.ok(start < eat);
});

test("the pot gets its exact share, the shop sells whole units", () => {
    // 5 cans for 6 servings are 2 1/2 cans for 3, about 1000 ml, and 3 cans to buy.
    assert.equal(QTY.cook("can", 5 * 3 / 6), "2 ½ cans");
    assert.equal(QTY.cook("can", 5 * 3 / 6, "pl", true), "2 ½ puszki");
    assert.equal(QTY.litres(5 * 3 / 6), "1 litre");
    assert.equal(QTY.litres(5 / 6, true), "330 ml");
    assert.equal(QTY.litres(5 * 7 / 6, true), "2,3 l");
    assert.equal(QTY.buy("can", 5 * 3 / 6), "3 cans");
    assert.equal(QTY.buy("can", 5), "");
    assert.equal(QTY.cook("slice", 4 * 5 / 6, "pl"), "3 1⁄3 plastra");
});

test("a small share of a bunch is not rounded up to an eighth", () => {
    // 1/4 of a bunch for 6 servings: 1/24 for one and 1/12 for two.
    assert.equal(QTY.cook("bunch", 0.25 / 6), "1⁄24 bunch");
    assert.equal(QTY.cook("bunch", 0.25 * 2 / 6, "pl"), "1⁄12 pęczka");
});

test("every recipe gives its safe temperatures and times", () => {
    for (const page of pages) {
        const html = read(page), pl = page.startsWith("pl/");
        if (page.includes("zuppa")) {
            assert.match(html, pl ? /wieprzowa musi mieć 71°C, a\s+drobiowa 74°C/ : /71°C \(160°F\) for pork, 74°C \(165°F\) for poultry/);
            assert.match(html, pl ? /w\s+ciągu dwóch godzin/ : /within two hours/);
        } else {
            assert.match(html, pl ? /w\s+ciągu godziny/ : /within an hour/);
            assert.match(html, pl ? /w\s+ciągu 24 godzin/ : /within 24 hours/);
        }
    }
});

test("the words beside the hour of the meal are its name, and one link opens the cooking view", () => {
    for (const page of [...pages, "index.html", "pl/index.html"]) assert.doesNotMatch(read(page), /<select[^>]+aria-label/);
    for (const page of pages) assert.equal(read(page).split('href="#cook"').length, 2);
});

test("the six pages are what build/pages.py writes", () => {
    execFileSync("python3", [fileURLToPath(new URL("build/pages.py", root)), "--check"], { stdio: ["ignore", "ignore", "inherit"] });
});
