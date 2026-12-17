module.exports = {
  rootDir: process.cwd(),
  // Jest 27 made `node` its default environment and moved the jsdom one out of
  // the core package; this suite always ran in a DOM, which used to be implicit.
  testEnvironment: 'jsdom',
  // The jsdom environment resolves `exports` maps with the `browser` condition, and
  // Jest 30 reads those maps at all (the version this used did not). Together they
  // send a CommonJS `require` of preact, or of htm through the library, to the ESM
  // build -- which this suite cannot load, because it runs as CommonJS. Asking for
  // `node` instead of `browser` puts those requires back on the `require` entry the
  // old resolver reached through `main` (neither preact nor htm declare a `node`
  // condition, so it does not disturb them), and it is what lets `algoliasearch` v5
  // find its Node build rather than the browser UMD.
  testEnvironmentOptions: {
    customExportConditions: ['node'],
  },
  setupFilesAfterEnv: [
    // The `/extend-expect` entry this used is gone: the package root now
    // registers its matchers on the global `expect` itself.
    '@testing-library/jest-dom',
    './scripts/jest/setupTests.ts',
  ],
  testPathIgnorePatterns: ['node_modules/', 'dist/'],
  coveragePathIgnorePatterns: ['node_modules/', 'dist/'],
  watchPlugins: [
    'jest-watch-typeahead/filename',
    'jest-watch-typeahead/testname',
  ],
  globals: {
    __DEV__: true,
    __TEST__: true,
  },
  moduleNameMapper: {
    '^@algolia/autocomplete-shared/dist/esm/(.*)$':
      '<rootDir>/packages/autocomplete-shared/src/$1',
    '^@algolia/autocomplete-(.*)$': '<rootDir>/packages/autocomplete-$1/src/',
  },
};
