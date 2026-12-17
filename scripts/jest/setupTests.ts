import { createMatchMedia } from '../../test/utils';

import { toWarnDev } from './matchers';

expect.extend({ toWarnDev });

global.console.warn = jest.fn();

// This file runs for every test, and a file can ask for the Node environment
// (`@jest-environment node`) when it needs an absence -- a server-side code path,
// or a bundle that gets its own jsdom instance. There is no `window` there to
// extend.
if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: createMatchMedia({}),
  });
}
