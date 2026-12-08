module.exports = {
  rootDir: process.cwd(),
  // Jest 27 made `node` its default environment and moved the jsdom one out of
  // the core package; this suite always ran in a DOM, which used to be implicit.
  testEnvironment: 'jsdom',
  // The jsdom environment adds the `browser` export condition, and Jest 30 reads
  // `exports` maps at all (the version this used did not). Together they send a
  // CommonJS `require` of preact, or of htm through the library, to the ESM build
  // -- which this suite cannot load, because it runs as CommonJS. Dropping the
  // condition lands those requires on the `require` entry, the same build the
  // old resolver picked by `main`.
  testEnvironmentOptions: {
    customExportConditions: [],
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
