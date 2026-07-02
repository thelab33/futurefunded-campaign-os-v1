/** @type {import("stylelint").Config} */
const config = {
  extends: ["stylelint-config-standard"],
  ignoreFiles: [
    ".next/**",
    "coverage/**",
    "node_modules/**",
    "out/**",
    "public/**",
    "docs/archive/**",
    "docs/qa/**"
  ],
  rules: {
    /*
      FutureFunded uses a hand-authored design-authority CSS system.
      Keep Stylelint focused on real breakage, not mass rewriting visual tokens.
    */
    "alpha-value-notation": null,
    "color-function-alias-notation": null,
    "color-function-notation": null,
    "color-hex-length": null,
    "custom-property-empty-line-before": null,
    "declaration-block-no-redundant-longhand-properties": null,
    "font-family-name-quotes": "always-where-recommended",
    "import-notation": null,
    "keyframes-name-pattern": null,
    "media-feature-range-notation": null,
    "no-descending-specificity": null,
    "no-duplicate-selectors": null,
    "property-no-vendor-prefix": null,
    "selector-class-pattern": null,
    "selector-id-pattern": null,
    "selector-pseudo-class-no-unknown": [
      true,
      {
        ignorePseudoClasses: ["global"]
      }
    ],
    "shorthand-property-no-redundant-values": null,
    "value-keyword-case": null
  }
};

export default config;
