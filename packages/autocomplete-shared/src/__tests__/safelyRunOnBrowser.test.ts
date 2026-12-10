import { safelyRunOnBrowser } from '../safelyRunOnBrowser';

describe('safelyRunOnBrowser', () => {
  test('runs callback on browsers', () => {
    const callback = jest.fn(() => ({ env: 'client' }));

    const result = safelyRunOnBrowser(callback);

    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith({ window });
    expect(result).toEqual({ env: 'client' });
  });
});
