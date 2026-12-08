/**
 * @jest-environment node
 */
import { safelyRunOnBrowser } from '../safelyRunOnBrowser';

describe('safelyRunOnBrowser', () => {
  // The browser case lives in `safelyRunOnBrowser.test.ts`. This one used to sit
  // next to it and `delete global.window`, which is how a jsdom test pretended to
  // be a server. `window` is an unforgeable accessor in jsdom now, so deleting it
  // quietly does nothing; asking for the Node environment is the honest way to
  // have no `window` at all.
  test('does not run callback on servers', () => {
    const callback = jest.fn(() => ({ env: 'client' }));

    const result = safelyRunOnBrowser(callback);

    expect(callback).toHaveBeenCalledTimes(0);
    expect(result).toBeUndefined();
  });
});
