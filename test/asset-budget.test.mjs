import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

// Both limits grew in January 2027 by the same eighth as the limit of all code in polish.test.mjs, which names the reason.
test("shared recipe CSS and JavaScript remain within 11.25 KiB gzipped", () => {
    const files = ["../styles.css", "../quantities.js", "../recipe.js"];
    const size = files.reduce((total, file) =>
        total + gzipSync(readFileSync(new URL(file, import.meta.url)), { level: 9 }).length, 0);
    assert.ok(size <= 11.25 * 1024, `Shared CSS and JavaScript total ${size} bytes gzipped, limit 11520`);
});

test("the stylesheet and all site scripts remain within 15.75 KiB gzipped", () => {
    const files = ["../styles.css", "../quantities.js", "../recipe.js", "../site.js", "../steam.js"];
    const size = files.reduce((total, file) =>
        total + gzipSync(readFileSync(new URL(file, import.meta.url)), { level: 9 }).length, 0);
    assert.ok(size <= 15.75 * 1024, `CSS and JavaScript total ${size} bytes gzipped, limit 16128`);
});
