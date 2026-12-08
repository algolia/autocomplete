import fs from 'fs';
import path from 'path';
import util from 'util';

import postcss from 'postcss';

import postCssConfig from '../postcss.config.mjs';

import { getBundleBanner } from './getBundleBanner.mjs';

const readFile = util.promisify(fs.readFile);
const writeFile = util.promisify(fs.writeFile);
const mkdir = util.promisify(fs.mkdir);

const { plugins, ...cssConfig } = postCssConfig;

async function ensureDir(file) {
  const directory = path.dirname(file);

  if (!fs.existsSync(directory)) {
    await mkdir(directory);
  }
}

async function buildCss() {
  const [, , input, output] = process.argv;

  await ensureDir(output);

  const css = await readFile(input);
  const result = await postcss(plugins).process(css, {
    ...cssConfig,
    from: input,
    to: output,
  });

  // A comment inside a rule used to stay glued to the declarations around it. The
  // current Sass compiler lifts it out, which leaves behind a rule whose only
  // content is that comment: fourteen in the theme, where the old one left two.
  // Such a rule matches nothing and declares nothing, and the minified build
  // already discards them, so both builds do: the comment goes with the rule, as
  // these are stylelint directives that mean something only in the source.
  result.root.walkRules((rule) => {
    if (rule.some((node) => node.type !== 'comment')) {
      return;
    }
    rule.remove();
  });

  const banner = getBundleBanner(
    JSON.parse(await readFile(path.join(process.cwd(), 'package.json')))
  );

  await writeFile(
    output,
    [banner, result.root.toString()].join('\n'),
    () => true
  );
}

buildCss();
