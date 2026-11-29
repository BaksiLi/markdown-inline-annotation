// Writes a shields.io endpoint file with the cross-platform download total.
// Usage: node scripts/download-badge.mjs <output.json>
import { writeFileSync } from "node:fs";
import { aggregateDownloads, compactCount, downloadStats, githubCli } from "./download-stats.mjs";

const output = process.argv[2];
if (!output) throw new Error("Usage: node scripts/download-badge.mjs <output.json>");

const stats = await downloadStats(githubCli);
const missing = stats.filter((item) => item.error !== undefined);
// A partial total would make the public badge drop, so keep the previous file instead.
if (missing.length) {
  throw new Error(`Unavailable sources: ${missing.map((item) => `${item.source} (${item.error})`).join("; ")}`);
}
const { downloads } = aggregateDownloads(stats);
writeFileSync(output, `${JSON.stringify({
  schemaVersion: 1,
  label: "cross-platform downloads",
  message: compactCount(downloads),
  color: "397d54",
  cacheSeconds: 21600,
}, null, 2)}\n`);
console.log(`${downloads.toLocaleString("en-US")} downloads across ${stats.length} sources -> ${output}`);
for (const item of stats) console.log(`${item.source}: ${item.text}`);
