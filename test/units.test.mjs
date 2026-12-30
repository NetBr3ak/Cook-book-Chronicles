import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

const folder = new URL("../recipes_list/", import.meta.url);

test("the text beside an amount gives its US measures in metric units too", () => {
    for (const page of readdirSync(folder)) {
        const html = readFileSync(new URL(page, folder), "utf8");
        for (const [text] of html.matchAll(/<\/span>[^<]*\b(?:ounces?|inch(?:es)?)\b[^<]*/g)) assert.match(text, /\([^)]*\d+ (?:ml|g|cm)\)/, page);
    }
});
