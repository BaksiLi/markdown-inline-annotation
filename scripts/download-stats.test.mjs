import assert from "node:assert/strict";
import { test } from "node:test";
import { aggregateDownloads, compactCount, downloadStats, npmDownloadRanges, releaseAssetDownloads } from "./download-stats.mjs";

const github = async () => [
  { assets: [
    { name: "logseq-furigana-ruby.zip", download_count: 5 },
    { name: "silverbullet-library.md", download_count: 2 },
    { name: "inline-annotation-silverbullet-trial.zip", download_count: 1 },
    { name: "inline-annotation.js", download_count: 9 },
  ] },
];
const getJson = async (url, options) => {
  if (url.includes("community-plugin-stats")) return { "inline-annotation": { downloads: 1000 } };
  if (url.includes("registry.npmjs")) return { time: { created: "2026-05-29T00:00:00Z" } };
  if (url.includes("last-month")) return { downloads: 30, start: "2026-06-01", end: "2026-06-30" };
  if (url.includes("downloads/point")) return { downloads: 100 };
  assert.equal(options.method, "POST");
  return { results: [{ extensions: [{
    publisher: { publisherName: "baksili" }, extensionName: "vscode-inline-annotation",
    statistics: [{ statisticName: "install", value: 2 }, { statisticName: "downloadCount", value: 288 }],
  }] }] };
};

test("npm lifetime periods cover leap years without gaps, overlap, or oversized requests", () => {
  const ranges = npmDownloadRanges("2024-02-28", "2026-05-29");
  assert.equal(ranges[0][0], "2024-02-28");
  assert.equal(ranges.at(-1)[1], "2026-05-29");
  for (const [index, [start, end]] of ranges.entries()) {
    assert.ok((Date.parse(end) - Date.parse(start)) / 86400000 < 365);
    if (index) assert.equal(Date.parse(start) - Date.parse(ranges[index - 1][1]), 86400000);
  }
  assert.deepEqual(npmDownloadRanges("2026-05-29", "2026-05-29"),
    [["2026-05-29", "2026-05-29"]]);
  assert.throws(() => npmDownloadRanges("2026-05-30", "2026-05-29"));
});

test("release asset counts include only the named assets and skip drafts", () => {
  assert.equal(releaseAssetDownloads([
    { assets: [
      { name: "logseq-furigana-ruby.zip", download_count: 7 },
      { name: "main.js", download_count: 100 },
      { name: "extension.vsix", download_count: 50 },
    ] },
    { draft: true, assets: [{ name: "logseq-furigana-ruby.zip", download_count: 3 }] },
  ], ["logseq-furigana-ruby.zip"]), 7);
  assert.throws(() => releaseAssetDownloads([
    { assets: [{ name: "logseq-furigana-ruby.zip" }] },
  ], ["logseq-furigana-ruby.zip"]), /invalid logseq-furigana-ruby\.zip/);
});

test("the aggregate counts downloads once without adding monthly counts or installs", async () => {
  const stats = await downloadStats(github, getJson);
  assert.deepEqual(stats.map((item) => item.source), ["Obsidian",
    "npm markdown-it-inline-annotation", "npm marked-inline-annotation",
    "VS Code", "Logseq", "SilverBullet"]);
  assert.deepEqual(stats.map((item) => item.downloads), [1000, 100, 100, 288, 10, 3]);
  assert.deepEqual(aggregateDownloads(stats),
    { downloads: 1501, availableSources: 6, totalSources: 6 });
});

test("a failed source keeps the aggregate visibly partial while retaining other counts", async () => {
  const stats = await downloadStats(github, async (url, options) => {
    if (url.includes("community-plugin-stats")) throw new Error("source unavailable");
    return getJson(url, options);
  });
  assert.equal(stats[0].error, "source unavailable");
  assert.match(stats[1].text, /^100 downloads since 2026-05-29 through 2026-06-30; 30 in/);
  assert.match(stats[3].text, /^288 downloads; 2 installs/);
  assert.equal(stats[4].text, "10 ZIP downloads (5 original repo + 5 current repo)");
  assert.match(stats[5].text, /^3 downloads of the Library Manager manifest and trial ZIP/);
  assert.deepEqual(aggregateDownloads(stats),
    { downloads: 501, availableSources: 5, totalSources: 6 });
});

test("no available counters cannot be mistaken for a complete zero", () => {
  assert.deepEqual(aggregateDownloads([
    { source: "Obsidian", error: "unavailable" },
    { source: "npm", error: "unavailable" },
    { source: "VS Code", error: "unavailable" },
    { source: "Logseq", error: "unavailable" },
  ]), { downloads: 0, availableSources: 0, totalSources: 4 });
  assert.throws(() => aggregateDownloads([{ source: "Obsidian" }]), /invalid Obsidian/);
});

test("an absent official counter is an error rather than a misleading zero", async () => {
  const stats = await downloadStats(async () => [], async () => ({}));
  assert.match(stats.find((item) => item.source === "Obsidian").error, /invalid Obsidian/);
  assert.match(stats.find((item) => item.source === "VS Code").error, /invalid Marketplace/);
});

test("badge counts round down so they never overstate the total", () => {
  assert.equal(compactCount(999), "999");
  assert.equal(compactCount(1000), "1k+");
  assert.equal(compactCount(4490), "4.4k+");
  assert.equal(compactCount(4999), "4.9k+");
  assert.equal(compactCount(1_250_000), "1.2M+");
  assert.throws(() => compactCount(-1));
});
