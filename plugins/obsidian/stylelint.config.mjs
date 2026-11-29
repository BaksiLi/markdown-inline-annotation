export default {
  extends: ["stylelint-config-obsidianmd"],
  rules: {
    // Older iOS WebViews still need the prefixed forms for bouten.
    "property-no-vendor-prefix": [
      true,
      { ignoreProperties: ["-webkit-text-emphasis", "-webkit-text-emphasis-position"] },
    ],
    "plugin/no-unsupported-browser-features": [
      true,
      {
        severity: "warning",
        // The official workflow maps the manifest's 1.5.1 minimum to Electron 25.
        browsers: ["electron >= 25"],
        ignore: ["css-nesting", "css-cascade-layers"],
      },
    ],
  },
};
