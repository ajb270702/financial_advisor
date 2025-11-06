const js = require("@eslint/js");
const ts = require("@typescript-eslint/eslint-plugin");
const tsParser = require("@typescript-eslint/parser");

module.exports = [
	js.configs.recommended,
	{
		files: ["**/*.ts", "**/*.tsx"],
		languageOptions: {
			parser: tsParser
		},
		plugins: {
			"@typescript-eslint": ts
		},
		rules: {
			"semi": ["error", "always"],
			"quotes": ["error", "single"],
			"@typescript-eslint/no-unused-vars": ["off"],
			"@typescript-eslint/explicit-function-return-type": "off",
			"no-undef": "off",
			"no-unused-vars": "off"
		}
	}
];