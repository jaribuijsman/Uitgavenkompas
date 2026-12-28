"use strict";
// Compatibility for previously documented explicit Android portal commands.
// The retired default V1 route is intentionally unavailable.
if (!process.argv.includes("--portal")) throw Error("Retired Knowledge V1 browser route; use tests/knowledge-workspace-browser.cjs");
require("./knowledge-workspace-browser.cjs");
