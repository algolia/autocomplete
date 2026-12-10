import { fireEvent, waitFor } from '@testing-library/dom';

import { autocomplete } from '../autocomplete';

// Arbitrary values to mock `getBoundingClientRect` and `clientWidth`
// (by default jest mock everything to 0 but we cannot properly check the calculations if everything is set to 0)
const BOTTOM = 5;
const HEIGHT = 7;
const LEFT = 11;
const RIGHT = 13;
const TOP = 17;
const WIDTH = 19;
const SCROLL = 100;

describe('panelPlacement', () => {
  let container: HTMLDivElement;
  const mockedGetBoundingClientRect = (): DOMRect => ({
    bottom: BOTTOM,
    height: HEIGHT,
    left: LEFT,
    right: RIGHT,
    top: TOP,
    width: WIDTH,
    x: 0,
    y: 0,
    toJSON: () => {},
  });

  beforeAll(() => {
    // `configurable` has to be stated: a descriptor left to its defaults makes
    // the property non-configurable, and the `afterAll` of this file -- which
    // puts the value back -- then throws on the way out.
    Object.defineProperty(document.documentElement, 'clientWidth', {
      get() {
        return 1920;
      },
      configurable: true,
    });
    Object.defineProperty(document.documentElement, 'clientHeight', {
      writable: true,
      configurable: true,
      value: 1080,
    });
  });

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    document.body.innerHTML = '';
    fireEvent.scroll(document.body, { target: { scrollTop: 0 } });
  });

  afterAll(() => {
    Object.defineProperty(document.documentElement, 'clientWidth', {
      get() {
        return 0;
      },
    });
  });

  describe('with `input-wrapper-width` value', () => {
    test('places the panel below the input and takes the input width', async () => {
      autocomplete({
        container,
        panelPlacement: 'input-wrapper-width',
        initialState: {
          isOpen: true,
        },
      });

      // Mock `getBoundingClientRect` for elements used in the panel placement calculation
      document.querySelector('.aa-Form').getBoundingClientRect =
        mockedGetBoundingClientRect;
      document.querySelector('.aa-Autocomplete').getBoundingClientRect =
        mockedGetBoundingClientRect;

      await waitFor(() => {
        expect(document.querySelector('.aa-Panel')).toHaveStyle({
          top: '24px', // TOP + HEIGHT + SCROLL
          left: '11px', // LEFT
          right: '1890px', // CLIENT_WIDTH - (LEFT + WIDTH)
        });
        expectPanelWidthUnset(document.querySelector('.aa-Panel'));
      });
    });

    test('keeps the panel positioned after scrolling', async () => {
      autocomplete({
        container,
        panelPlacement: 'input-wrapper-width',
        initialState: {
          isOpen: true,
        },
      });

      fireEvent.scroll(document.body, { target: { scrollTop: SCROLL } });

      // Mock `getBoundingClientRect` for elements used in the panel placement calculation
      document.querySelector('.aa-Form').getBoundingClientRect =
        mockedGetBoundingClientRect;
      document.querySelector('.aa-Autocomplete').getBoundingClientRect =
        mockedGetBoundingClientRect;

      await waitFor(() => {
        expect(document.querySelector('.aa-Panel')).toHaveStyle({
          top: '124px', // TOP + HEIGHT + SCROLL
          left: '11px', // LEFT
          right: '1890px', // CLIENT_WIDTH - (LEFT + WIDTH)
        });
        expectPanelWidthUnset(document.querySelector('.aa-Panel'));
      });
    });
  });

  describe('with `start` value', () => {
    test('places the panel below the input and aligns it with the input left side', async () => {
      autocomplete({
        container,
        panelPlacement: 'start',
        initialState: {
          isOpen: true,
        },
      });

      // Mock `getBoundingClientRect` for elements used in the panel placement calculation
      document.querySelector('.aa-Form').getBoundingClientRect =
        mockedGetBoundingClientRect;
      document.querySelector('.aa-Autocomplete').getBoundingClientRect =
        mockedGetBoundingClientRect;

      await waitFor(() => {
        expect(document.querySelector('.aa-Panel')).toHaveStyle({
          top: '24px', // TOP + HEIGHT + SCROLL
          left: '11px', // LEFT
        });
      });
    });

    test('keeps the panel positioned after scrolling', async () => {
      autocomplete({
        container,
        panelPlacement: 'start',
        initialState: {
          isOpen: true,
        },
      });

      fireEvent.scroll(document.body, { target: { scrollTop: SCROLL } });

      // Mock `getBoundingClientRect` for elements used in the panel placement calculation
      document.querySelector('.aa-Form').getBoundingClientRect =
        mockedGetBoundingClientRect;
      document.querySelector('.aa-Autocomplete').getBoundingClientRect =
        mockedGetBoundingClientRect;

      await waitFor(() => {
        expect(document.querySelector('.aa-Panel')).toHaveStyle({
          top: '124px', // TOP + HEIGHT + SCROLL
          left: '11px', // LEFT
        });
      });
    });
  });

  describe('with `end` value', () => {
    test('places the panel below the input and aligns it with the input right side', async () => {
      autocomplete({
        container,
        panelPlacement: 'end',
        initialState: {
          isOpen: true,
        },
      });

      // Mock `getBoundingClientRect` for elements used in the panel placement calculation
      document.querySelector('.aa-Form').getBoundingClientRect =
        mockedGetBoundingClientRect;
      document.querySelector('.aa-Autocomplete').getBoundingClientRect =
        mockedGetBoundingClientRect;

      await waitFor(() => {
        expect(document.querySelector('.aa-Panel')).toHaveStyle({
          top: '24px', // TOP + HEIGHT + SCROLL
          right: '1890px', // CLIENT_WIDTH - (LEFT + WIDTH)
        });
      });
    });

    test('keeps the panel positioned after scrolling', async () => {
      autocomplete({
        container,
        panelPlacement: 'end',
        initialState: {
          isOpen: true,
        },
      });

      fireEvent.scroll(document.body, { target: { scrollTop: SCROLL } });

      // Mock `getBoundingClientRect` for elements used in the panel placement calculation
      document.querySelector('.aa-Form').getBoundingClientRect =
        mockedGetBoundingClientRect;
      document.querySelector('.aa-Autocomplete').getBoundingClientRect =
        mockedGetBoundingClientRect;

      await waitFor(() => {
        expect(document.querySelector('.aa-Panel')).toHaveStyle({
          top: '124px', // TOP + HEIGHT + SCROLL
          right: '1890px', // CLIENT_WIDTH - (LEFT + WIDTH)
        });
      });
    });
  });

  describe('with `full-width` value', () => {
    test('places the panel below the input and takes the full page width', async () => {
      autocomplete({
        container,
        panelPlacement: 'full-width',
        initialState: {
          isOpen: true,
        },
      });

      // Mock `getBoundingClientRect` for elements used in the panel placement calculation
      document.querySelector('.aa-Form').getBoundingClientRect =
        mockedGetBoundingClientRect;
      document.querySelector('.aa-Autocomplete').getBoundingClientRect =
        mockedGetBoundingClientRect;

      await waitFor(() => {
        expect(document.querySelector('.aa-Panel')).toHaveStyle({
          top: '24px', // TOP + HEIGHT + SCROLL
          left: 0,
          right: 0,
        });
        expectPanelWidthUnset(document.querySelector('.aa-Panel'));
      });
    });

    test('keeps the panel positioned after scrolling', async () => {
      autocomplete({
        container,
        panelPlacement: 'full-width',
        initialState: {
          isOpen: true,
        },
      });

      fireEvent.scroll(document.body, { target: { scrollTop: SCROLL } });

      // Mock `getBoundingClientRect` for elements used in the panel placement calculation
      document.querySelector('.aa-Form').getBoundingClientRect =
        mockedGetBoundingClientRect;
      document.querySelector('.aa-Autocomplete').getBoundingClientRect =
        mockedGetBoundingClientRect;

      await waitFor(() => {
        expect(document.querySelector('.aa-Panel')).toHaveStyle({
          top: '124px', // TOP + HEIGHT + SCROLL
          left: 0,
          right: 0,
        });
        expectPanelWidthUnset(document.querySelector('.aa-Panel'));
      });
    });
  });

  test('behaves like `input-wrapper-width` if no value is set', async () => {
    autocomplete({
      container,
      initialState: {
        isOpen: true,
      },
    });

    // Mock `getBoundingClientRect` for elements used in the panel placement calculation
    document.querySelector('.aa-Form').getBoundingClientRect =
      mockedGetBoundingClientRect;
    document.querySelector('.aa-Autocomplete').getBoundingClientRect =
      mockedGetBoundingClientRect;

    await waitFor(() => {
      expect(document.querySelector('.aa-Panel')).toHaveStyle({
        top: '24px', // TOP + HEIGHT + SCROLL
        left: '11px', // LEFT
        right: '1890px', // CLIENT_WIDTH - (LEFT + WIDTH)
      });
      expectPanelWidthUnset(document.querySelector('.aa-Panel'));
    });
  });

  test('throws an error if an invalid value is used', async () => {
    // Jest 30 rejects a test that both takes `done` and returns a promise, and the
    // callback was only ever a signal that the listener ran: the assertions below
    // say that themselves now.
    const onError = jest.fn((error: ErrorEvent) => {
      error.preventDefault();
    });
    window.addEventListener('error', onError, { once: true });

    autocomplete({
      container,
      // @ts-expect-error
      panelPlacement: 'invalid',
      initialState: {
        isOpen: true,
      },
    });

    await waitFor(() => {
      expect(document.querySelector('.aa-Panel')).toBeInTheDocument();
    });

    // The placement runs in a frame, so the error arrives asynchronously: the
    // `done` callback used to be what kept the test alive until it did, and the
    // wait has to be said out loud now.
    await waitFor(() => {
      expect(onError).toHaveBeenCalledTimes(1);
    });

    expect(onError.mock.calls[0][0].message).toEqual(
      '[Autocomplete] The `panelPlacement` value "invalid" is not valid.'
    );

    // The panel is left without a position, which is the point of this test, but
    // jest-dom 8 fails a `toHaveStyle` call that has nothing to compare, so the
    // empty declaration is checked directly.
    expect(
      (document.querySelector('.aa-Panel') as HTMLElement).style.cssText
    ).toBe('');
  });

  test('default value keeps the panel positioned after scrolling', async () => {
    autocomplete({
      container,
      initialState: {
        isOpen: true,
      },
    });

    fireEvent.scroll(document.body, { target: { scrollTop: SCROLL } });

    // Mock `getBoundingClientRect` for elements used in the panel placement calculation
    document.querySelector('.aa-Form').getBoundingClientRect =
      mockedGetBoundingClientRect;
    document.querySelector('.aa-Autocomplete').getBoundingClientRect =
      mockedGetBoundingClientRect;

    await waitFor(() => {
      expect(document.querySelector('.aa-Panel')).toHaveStyle({
        top: '124px', // TOP + HEIGHT + SCROLL
        left: '11px', // LEFT
        right: '1890px', // CLIENT_WIDTH - (LEFT + WIDTH)
      });
      expectPanelWidthUnset(document.querySelector('.aa-Panel'));
    });
  });
});

// jsdom's `getComputedStyle` resolves a declared `unset` to nothing, and jest-dom 8
// compares computed values only, so the two keywords the panel placement writes are
// read off the style declaration instead of through `toHaveStyle`.
function expectPanelWidthUnset(panel: Element | null) {
  expect((panel as HTMLElement).style.width).toBe('unset');
  expect((panel as HTMLElement).style.maxWidth).toBe('unset');
}
