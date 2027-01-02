import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const pages = ["recipes_list/zuppa_toscana.html", "recipes_list/futomaki_sushi.html", "pl/zuppa_toscana.html", "pl/futomaki_sushi.html"];

test("every lane of the plan says its minutes in words", () => {
    for (const page of pages) {
        const lanes = [...read(page).matchAll(/<div role="listitem" class="([^"]+)" data-from="\d+" data-len="(\d+)".*?<\/div>/g)];
        assert.ok(lanes.length > 3, page);
        for (const [lane, kind, minutes] of lanes) assert.match(lane, kind === "free open" ? /<b>20 min<\/b>/ : new RegExp(`<b>${minutes} min</b>`), page);
    }
});

test("the switch of units shows both sides, and exactly one is on", () => {
    for (const page of pages) {
        const sides = [...read(page).matchAll(/data-units="(\w+)" aria-pressed="(\w+)">([^<]+)</g)].map(([, ...side]) => side);
        assert.deepEqual(sides, page.startsWith("pl/") ? [["us", "true", "łyżki"], ["metric", "false", "ml"]] : [["us", "true", "US"], ["metric", "false", "Metric"]]);
    }
});

test("wherever the sushi photograph stands with its recipe, the page says that the filling differs", () => {
    for (const page of ["index.html", "recipes_list/futomaki_sushi.html"]) assert.match(read(page), /Photo: the filling differs from the recipe/);
    for (const page of ["pl/index.html", "pl/futomaki_sushi.html"]) assert.match(read(page), /Zdjęcie: inne nadzienie niż w\s+przepisie/);
});

test("the red of Next survives the mouse", () => {
    // Specificity 0,2,1: as strong as the hover rule of every button, and later on the page.
    assert.match(read("recipe.css"), /\.strip :is\(\.up, button\.next\) \{ background/);
});
