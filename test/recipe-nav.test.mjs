import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

for (const recipe of ["futomaki_sushi", "zuppa_toscana"]) {
    test(recipe + " has direct links to both checklists without JavaScript", () => {
        const html = readFileSync(new URL("../recipes_list/" + recipe + ".html", import.meta.url), "utf8");
        const nav = html.match(/<nav .*?<\/nav>/s)?.[0];
        assert.ok(nav);
        for (const id of ["ingredients", "directions"]) {
            assert.ok(nav.includes('href="#' + id + '"'));
            assert.equal(html.split('id="' + id + '"').length, 2);
        }
    });
}
