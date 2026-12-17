import fs from 'fs';

import { createRollupConfigs } from '../../scripts/rollup/config.mjs';

// Rollup 4 loads `.mjs` configs natively, and a native import of JSON needs an
// import attribute. Reading the file keeps this portable across Node versions.
const pkg = JSON.parse(
  fs.readFileSync(new URL('./package.json', import.meta.url), 'utf-8')
);

export default createRollupConfigs({ pkg });
