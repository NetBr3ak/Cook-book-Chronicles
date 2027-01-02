import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import vm from "node:vm";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const QTY = vm.runInNewContext(`${read("quantities.js")};QTY`);
const pairs = [["index.html", "pl/index.html"], ...["zuppa_toscana", "futomaki_sushi"].map((name) => [`recipes_list/${name}.html`, `pl/${name}.html`])];
const pages = pairs.flat();
const all = (html, pattern) => [...html.matchAll(pattern)].map((match) => match[1] ?? match[0]);
const words = (html) => html.replace(/<span class="s" hidden>.*?<\/span>/g, "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const data = (html) => JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/s.exec(html)[1]);

test("Polish units follow the number", () => {
    const said = (unit, ...counts) => counts.map((n) => QTY.label(unit, n, "pl"));
    assert.deepEqual(said("tbsp", 1, 2, 5, 12, 22, .5), ["1 łyżka", "2 łyżki", "5 łyżek", "12 łyżek", "22 łyżki", "½ łyżki"]);
    assert.deepEqual(said("can", 1, 3, 5), ["1 puszka", "3 puszki", "5 puszek"]);
    assert.equal(QTY.label("tsp", 1, "pl", true), "1 łyżeczkę");
});

for (const [en, pl] of pairs) {
    test(`${pl}: the same amounts, clocks and plan as the English page`, () => {
        const numbers = (html) => all(html, /\bdata-(?:qty|unit|timer|from|len|clock|total|base)="[^"]*"/g).sort();
        assert.deepEqual(numbers(read(pl)), numbers(read(en)));
        assert.ok(numbers(read(pl)).length > 0);
    });

    test(`${pl}: both languages point at each other`, () => {
        for (const page of [en, pl]) {
            assert.match(read(page), new RegExp(`<html[^>]* lang="${page === pl ? "pl" : "en"}"`));
            for (const [lang, to] of [["en", en], ["pl", pl]]) {
                const path = to.replace(/^index\.html$/, "").replace(/^pl\/index\.html$/, "pl/(?:index\\.html)?");
                assert.match(read(page), new RegExp(`hreflang="${lang}" href="https://netbr3ak\\.github\\.io/Cook-book-Chronicles/${path}"`));
            }
        }
    });
}

for (const [, page] of pairs.slice(1)) {
    test(`${page}: search engines and cooks read the same recipe`, () => {
        const html = read(page), flat = (text) => text.replace(/\s+/g, " ");
        const path = html.slice(html.indexOf('<ol class="path">')), list = html.slice(html.indexOf('<ul class="ingredients">'));
        const lines = (part) => all(part, /<li[^>]*>(.*?)<\/li>/gs).map(words);
        assert.deepEqual(lines(path.slice(0, path.indexOf("</ol>"))), data(html).recipeInstructions.map((step) => flat(step.text)));
        assert.deepEqual(lines(list.slice(0, list.indexOf("</ul>"))), data(html).recipeIngredient.map(flat));
    });
}

for (const page of pages.filter((name) => !name.endsWith("index.html"))) {
    test(`${page}: the lanes fill the stated time and every clock has its lane`, () => {
        const html = read(page);
        const total = Number(/data-total="(\d+)"/.exec(html)[1]);
        const lanes = [...html.matchAll(/data-from="(\d+)" data-len="(\d+)"/g)].map((match) => Number(match[1]) + Number(match[2]));
        const iso = /PT(?:(\d+)H)?(?:(\d+)M)?/.exec(data(html).totalTime ?? "");
        assert.equal(Math.max(...lanes), total);
        if (iso) assert.equal(Number(iso[1] ?? 0) * 60 + Number(iso[2] ?? 0), total);
        const clocks = [...html.matchAll(/data-timer="(\d+)" data-clock="(\w+)"/g)];
        assert.ok(clocks.length > 0);
        for (const [, seconds, id] of clocks) {
            const lane = new RegExp(`data-len="(\\d+)" data-clock="${id}"`).exec(html);
            assert.ok(Number(lane[1]) >= seconds / 60, id);
        }
    });
}

test("the Polish pages keep the policy, and every file they name is there", () => {
    const policy = (html) => /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html)[1];
    for (const [en, pl] of pairs) {
        assert.equal(policy(read(pl)), policy(read(en)));
        assert.doesNotMatch(read(pl), /\sstyle="|<style/);
        for (const path of all(read(pl), /(?:href|src)="(?!https?:|data:|#)([^"#]+)/g)) assert.ok(existsSync(new URL(path, new URL(pl, root))), `${pl} names ${path}`);
    }
});

test("no page or script uses a long dash", () => {
    const files = [...readdirSync(root), ...pages].filter((name) => /\.(html|css|js|md|svg|xml)$/.test(name));
    for (const file of files) assert.ok(!read(file).includes("\u2014"), file);
});

test("everything a page loads as code stays within 36 KiB gzipped", () => {
    const files = readdirSync(root).filter((name) => /\.(css|js)$/.test(name));
    const size = files.reduce((total, file) => total + gzipSync(read(file), { level: 9 }).length, 0);
    // 36 KiB since January 2027: words beside every icon, drawings in the plan and the two-sided switch of units.
    assert.ok(size <= 36 * 1024, `All CSS and JavaScript total ${size} bytes gzipped, limit 36864`);
});
