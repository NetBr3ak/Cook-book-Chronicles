import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

test("shared recipe CSS and JavaScript remain within 10 KiB gzipped", () => {
    const files = ["../styles.css", "../quantities.js", "../recipe.js"];
    const size = files.reduce((total, file) =>
        total + gzipSync(readFileSync(new URL(file, import.meta.url)), { level: 9 }).length, 0);
    assert.ok(size <= 10 * 1024, `Shared CSS and JavaScript total ${size} bytes gzipped, limit 10240`);
});
