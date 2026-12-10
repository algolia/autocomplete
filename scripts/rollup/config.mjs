import { babel } from '@rollup/plugin-babel';
import json from '@rollup/plugin-json';
import resolve from '@rollup/plugin-node-resolve';
import replace from '@rollup/plugin-replace';
import terser from '@rollup/plugin-terser';
import filesize from 'rollup-plugin-filesize';

import { getBundleBanner } from '../getBundleBanner.mjs';

const BUILD_MODES = ['development', 'production'];
const extensions = ['.js', '.jsx', '.ts', '.tsx', '.json'];

function createRollupConfig({ mode, pkg, config }) {
  if (!BUILD_MODES.includes(mode)) {
    throw new Error(
      `The Rollup configuration ${JSON.stringify(mode)} mode is not supported.`
    );
  }

  return {
    ...config,
    input: 'src/index.ts',
    output: {
      file: `dist/umd/index.${mode}.js`,
      format: 'umd',
      sourcemap: true,
      name: pkg.name,
      banner: getBundleBanner(pkg),
      ...config.output,
    },
    plugins: [
      replace({
        // `preventAssignment` has been the default since v5, but naming it keeps
        // the intent explicit now that the positional form is gone.
        preventAssignment: true,
        values: {
          'process.env.NODE_ENV': JSON.stringify(mode),
        },
      }),
      json(),
      resolve({
        extensions,
      }),
      babel({
        // Required since @rollup/plugin-babel v6; `bundled` is what
        // rollup-plugin-babel did implicitly.
        babelHelpers: 'bundled',
        exclude: 'node_modules/**',
        extensions,
        rootMode: 'upward',
      }),
      mode === 'production' && terser(),
      filesize({
        showMinifiedSize: false,
        showGzippedSize: true,
      }),
      ...(config.plugins || []),
    ].filter(Boolean),
  };
}

export function createRollupConfigs({ pkg, config = {} }) {
  return [
    createRollupConfig({
      mode: 'development',
      pkg,
      config,
    }),
    createRollupConfig({
      mode: 'production',
      pkg,
      config,
    }),
  ];
}
