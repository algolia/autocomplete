// The shared config ships no `exports` map, so Node's ESM resolver needs the
// extension on these subpaths.
import tsPlugin from '@typescript-eslint/eslint-plugin';
import algoliaBase from 'eslint-config-algolia/flat/base.js';
import algoliaJest from 'eslint-config-algolia/flat/jest.js';
import algoliaReact from 'eslint-config-algolia/flat/react.js';
import algoliaTypescript from 'eslint-config-algolia/flat/typescript.js';

const OFF = 0;
// const WARNING = 1;
const ERROR = 2;

// eslint-config-algolia's flat/jest and flat/typescript entries are unscoped,
// while the `algolia/jest` and `algolia/typescript` eslintrc entries they
// replace scoped themselves through `overrides`. The scopes are restored here:
// without them the Jest rules apply to library source, and the TypeScript rules
// -- several of which need type information -- apply to plain JavaScript files
// like this one, where the parser produces none.
const TEST_FILES = ['**/__tests__/**', 'test/**/*'];
const TYPESCRIPT_FILES = ['**/*.ts', '**/*.tsx'];

// eslint-config-algolia 24 enables 35 rules that need type information, and
// neither its eslintrc entry (which this replaces) nor any config here ever gave
// ESLint a TypeScript project to read it from -- `@typescript-eslint/parser` is
// configured without `project` or `projectService`, so those rules throw on load.
// They stay off to keep this change about the toolchain. Switching them on means
// adding a project for ESLint to use and triaging everything they report, which
// is its own change: `strict-boolean-expressions` and `no-unsafe-*` alone touch
// most of the library. Derived from the plugin's own metadata so the list cannot
// drift when it is upgraded.
const TYPE_AWARE_RULES = Object.entries(tsPlugin.rules)
  .filter(([, rule]) => rule.meta?.docs?.requiresTypeChecking)
  .reduce(
    (acc, [name]) => ({ ...acc, [`@typescript-eslint/${name}`]: OFF }),
    {}
  );

export default [
  {
    ignores: [
      '.cache/',
      '.parcel-cache/',
      'build/',
      'coverage/',
      '**/dist/',
      '**/node_modules/',
      // Standalone examples with their own toolchain.
      'examples/twitter-compose-with-typeahead/',
      'examples/slack-with-emojis-and-commands/',
      'examples/react-instantsearch/',
      'examples/vue-instantsearch/',
      'examples/react/',
    ],
  },
  ...algoliaBase,
  ...algoliaTypescript.map((config) => ({
    ...config,
    files: TYPESCRIPT_FILES,
  })),
  { files: TYPESCRIPT_FILES, rules: TYPE_AWARE_RULES },
  ...algoliaReact,
  ...algoliaJest.map((config) => ({ ...config, files: TEST_FILES })),
  // eslint-config-algolia 24 turns on rules the version this repo used did not
  // have. Each one below reports the existing code, and adopting them means
  // rewriting the library: `it` to `test` in 779 places, return types on 789
  // functions, `import type` on 327 imports. Two of them would also reorder
  // emitted declarations (member-ordering, sort-type-constituents), which changes
  // published .d.ts bytes -- the one thing a dependency refresh must not do.
  // Counts are from the first run of the upgraded linter, so a follow-up can
  // judge each one on its own; deleting a line here is all it takes to adopt it.
  // A rule is only resolvable in the files that also register its plugin, so the
  // list is split along the same scopes as the shared configs above: the
  // TypeScript rules under `**/*.ts(x)`, the Jest rules under the test globs,
  // and everything else unscoped, the way its plugin is.
  {
    name: 'autocomplete/typescript rules the upgrade newly switches on',
    files: TYPESCRIPT_FILES,
    rules: {
      '@typescript-eslint/explicit-function-return-type': OFF, // 789
      '@typescript-eslint/consistent-type-imports': OFF, // 327
      '@typescript-eslint/member-ordering': OFF, // 71
      '@typescript-eslint/sort-type-constituents': OFF, // 78
      '@typescript-eslint/no-shadow': OFF, // 43
      '@typescript-eslint/no-restricted-types': OFF, // 10
      '@typescript-eslint/prefer-ts-expect-error': OFF, // 30
    },
  },
  {
    name: 'autocomplete/jest rules the upgrade newly switches on',
    files: TEST_FILES,
    rules: {
      'jest/consistent-test-it': OFF, // 779
      'jest/prefer-to-be': OFF, // 132
      'jest/prefer-spy-on': OFF, // 16
      'jest/require-top-level-describe': OFF, // 14
      'jest/max-nested-describe': OFF, // 9
      'jest/prefer-to-have-length': OFF, // 1
    },
  },
  {
    name: 'autocomplete/rules the upgrade newly switches on',
    rules: {
      // Both would rewrite import specifiers in published modules: `export *`
      // before `import` in the type index files, and `"./"` to `"."`. ESM hoists
      // re-exports, so the order they want is already the order that runs.
      'import/first': OFF, // 4
      'import/no-useless-path-segments': OFF, // 7
      'new-cap': OFF, // 12
      'no-else-return': OFF, // 1
      'no-promise-executor-return': OFF, // 2
      'default-param-last': OFF, // 1

      // JSDoc style, which the library never followed.
      'jsdoc/check-tag-names': OFF, // 192
      'jsdoc/require-description-complete-sentence': OFF, // 12
      'jsdoc/require-hyphen-before-param-description': OFF, // 9
      'jsdoc/match-description': OFF, // 1
      'jsdoc/tag-lines': OFF, // 1

      // React and accessibility rules over components, templates and tests.
      'react/function-component-definition': OFF, // 38
      'react/no-array-index-key': OFF, // 6
      'react/no-unescaped-entities': OFF, // 5
      'react/jsx-sort-props': OFF, // 2
      'react/button-has-type': OFF, // 2
      'react/jsx-fragments': OFF, // 1
      'react/jsx-handler-names': OFF, // 1
      'jsx-a11y/no-noninteractive-element-interactions': OFF, // 2
      'jsx-a11y/anchor-is-valid': OFF, // 1
    },
  },
  {
    languageOptions: {
      globals: {
        __DEV__: 'readonly',
        __TEST__: 'readonly',
      },
    },
    settings: {
      react: {
        pragma: 'React',
        version: 'detect',
      },
      'import/resolver': {
        node: {
          extensions: ['.js', '.ts', '.tsx'],
        },
      },
    },
    rules: {
      curly: 2,
      // eslint-config-algolia 24 restates prettier's options inside the rule --
      // 120 columns, trailing commas everywhere -- while `.prettierrc` says 80
      // and `es5`, and `.prettierrc` is what `yarn format` and every editor in
      // this repo apply. The eslintrc entry this replaces passed no options at
      // all, so the rule read the config file like the CLI does. Reset to no
      // options: eslint-plugin-prettier then resolves `.prettierrc` itself, and
      // `yarn format` and `yarn lint` cannot disagree about a file. The empty
      // object is load-bearing -- a rule given as a bare severity keeps the
      // options of the config it overrides, so `ERROR` alone would have left the
      // 120 columns in place.
      'prettier/prettier': [ERROR, {}],
      'no-param-reassign': OFF,
      // Useful to call functions like `nodeItem?.scrollIntoView()`.
      'no-unused-expressions': OFF,
      complexity: OFF,
      'import/extensions': OFF,
      '@eslint-community/eslint-comments/disable-enable-pair': [
        ERROR,
        { allowWholeFile: true },
      ],
      'import/order': [
        ERROR,
        {
          alphabetize: {
            order: 'asc',
            caseInsensitive: true,
          },
          'newlines-between': 'always',
          groups: ['builtin', 'external', 'parent', 'sibling', 'index'],
          pathGroups: [
            {
              pattern: '@/**/*',
              group: 'parent',
              position: 'before',
            },
          ],
          pathGroupsExcludedImportTypes: ['builtin'],
        },
      ],
    },
  },
  // Jest rule overrides have to live inside the Jest scope, because the Jest
  // plugin is only registered there.
  {
    files: TEST_FILES,
    rules: {
      'jest/no-disabled-tests': OFF,
    },
  },
  {
    // typescript-eslint 8 changed two defaults here: it now reports unused
    // `catch` bindings, and unused values in more positions. The repo's options
    // predate that, so `caughtErrors` is stated to keep the previous rule --
    // `catch (error)` blocks that ignore the error are deliberate here.
    files: TYPESCRIPT_FILES,
    rules: {
      '@typescript-eslint/no-unused-vars': [
        ERROR,
        {
          argsIgnorePattern: '^_',
          ignoreRestSiblings: true,
          caughtErrors: 'none',
        },
      ],
    },
  },
  {
    files: ['packages/autocomplete-js/**/*/setProperties.ts'],
    rules: {
      '@eslint-community/eslint-comments/no-unlimited-disable': OFF,
    },
  },
  {
    files: ['packages/autocomplete-core/**/*', 'packages/autocomplete-js/**/*'],
    rules: {
      'no-restricted-globals': [
        'error',
        {
          name: 'window',
          message: 'Use the `environment` param to access this property.',
        },
        {
          name: 'document',
          message: 'Use the `environment` param to access this property.',
        },
      ],
    },
  },
  {
    files: ['**/__tests__/**'],
    rules: {
      'no-restricted-globals': OFF,
    },
  },
  {
    files: ['**/rollup.config.mjs', '**/__tests__/**', 'test/**/*'],
    rules: {
      'import/no-extraneous-dependencies': OFF,
    },
  },
  {
    // Node scripts that are CommonJS on purpose: they run under `node` directly,
    // before any bundler or module resolution is involved.
    files: [
      'scripts/**/*',
      'test/versions/**/*',
      '*.config.js',
      '*.config.mjs',
    ],
    // The shared TypeScript config registers the plugin for `**/*.ts(x)` only,
    // and these are `.js`/`.mjs`, so the plugin is registered here as well:
    // otherwise the rule below has no plugin to resolve against.
    plugins: { '@typescript-eslint': tsPlugin },
    rules: {
      'import/no-commonjs': OFF,
      '@typescript-eslint/no-require-imports': OFF,
    },
  },
  {
    // These files are loaded by Node itself, which follows `exports` maps. The
    // import plugin's resolver predates them, so it cannot see into a package
    // that ships only an `exports` field -- postcss-preset-env and
    // @typescript-eslint/eslint-plugin both report as unresolvable here, and so
    // do vite 8 and the Vite plugins in the examples' Vite configs, which all
    // resolve fine everywhere else.
    files: ['*.config.js', '*.config.mjs', 'examples/*/vite.config.mjs'],
    rules: {
      'import/no-unresolved': OFF,
    },
  },
  {
    // The examples read top-down: a plugin definition first, the component it
    // renders after. Referencing it before its declaration is the point.
    files: ['examples/**/*'],
    // Same as the Node scripts above: this scope covers plain `.js` examples,
    // which the shared TypeScript config leaves out.
    plugins: { '@typescript-eslint': tsPlugin },
    rules: {
      'spaced-comment': OFF,
      '@typescript-eslint/no-use-before-define': OFF,
    },
  },
];
