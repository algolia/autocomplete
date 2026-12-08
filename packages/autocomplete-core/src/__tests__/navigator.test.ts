import { fireEvent } from '@testing-library/dom';

import {
  createCollection,
  createNavigator,
  createPlayground,
} from '../../../../test/utils';
import { createAutocomplete } from '../createAutocomplete';

describe('navigator', () => {
  describe('default navigator', () => {
    let focusNewTab;
    let openOriginal;

    beforeEach(() => {
      focusNewTab = jest.fn();
      // The default navigator reads `location` and `open` off the module-level
      // `window`, not off the `environment` option. jsdom made `location`
      // unforgeable -- `location.assign` is a non-configurable own property, so
      // it can neither be assigned nor shadowed -- but `open` stayed an ordinary
      // writable property, so that one can still be replaced by a spy.
      openOriginal = window.open;
      window.open = jest.fn(() => ({
        focus: focusNewTab,
      })) as unknown as typeof window.open;
    });

    afterEach(() => {
      window.open = openOriginal;
    });

    function setupTestWithUrlItems() {
      return createPlayground(createAutocomplete, {
        openOnFocus: true,
        defaultActiveItemId: 0,
        initialState: {
          collections: [
            createCollection({
              source: {
                getItemUrl: ({ item }) => item.url,
              },
              items: [{ url: '#1' }, { url: '#2' }],
            }),
          ],
        },
      });
    }

    test('change location on Enter', () => {
      const { inputElement } = setupTestWithUrlItems();

      inputElement.focus();
      fireEvent.keyDown(inputElement, { key: 'Enter' });

      // Every fixture URL is a hash, and jsdom resolves a hash navigation, so
      // the assertion is on the effect of `location.assign` -- the function
      // itself cannot be replaced (see the `beforeEach` above).
      expect(window.location.hash).toBe('#1');
    });

    test('open location in new tab on Meta+Enter', () => {
      const { inputElement } = setupTestWithUrlItems();

      inputElement.focus();
      fireEvent.keyDown(inputElement, { key: 'Enter', metaKey: true });

      expect(window.open).toHaveBeenCalledTimes(1);
      expect(window.open).toHaveBeenCalledWith('#1', '_blank', 'noopener');
      expect(focusNewTab).toHaveBeenCalledTimes(1);
    });

    test('open location in new tab on Ctrl+Enter', () => {
      const { inputElement } = setupTestWithUrlItems();

      inputElement.focus();
      fireEvent.keyDown(inputElement, { key: 'Enter', ctrlKey: true });

      expect(window.open).toHaveBeenCalledTimes(1);
      expect(window.open).toHaveBeenCalledWith('#1', '_blank', 'noopener');
      expect(focusNewTab).toHaveBeenCalledTimes(1);
    });

    test('open location in new window on Shift+Enter', () => {
      const { inputElement } = setupTestWithUrlItems();

      inputElement.focus();
      fireEvent.keyDown(inputElement, { key: 'Enter', shiftKey: true });

      expect(window.open).toHaveBeenCalledTimes(1);
      expect(window.open).toHaveBeenCalledWith('#1', '_blank', 'noopener');
      expect(focusNewTab).toHaveBeenCalledTimes(0);
    });
  });

  describe('custom navigator', () => {
    describe('without url', () => {
      function setupCustomNavigatorWithoutUrlTest(props) {
        return createPlayground(createAutocomplete, {
          openOnFocus: true,
          defaultActiveItemId: 0,
          initialState: {
            collections: [
              createCollection({
                items: [{ url: '#1' }, { url: '#2' }],
              }),
            ],
          },
          ...props,
        });
      }

      test('triggers navigate on Enter', () => {
        const navigator = createNavigator();
        const { inputElement } = setupCustomNavigatorWithoutUrlTest({
          navigator,
        });

        inputElement.focus();
        fireEvent.keyDown(inputElement, { key: 'Enter' });

        expect(navigator.navigate).toHaveBeenCalledTimes(0);
      });

      test('triggers navigateNewTab on Meta+Enter', () => {
        const navigator = createNavigator();
        const { inputElement } = setupCustomNavigatorWithoutUrlTest({
          navigator,
        });

        inputElement.focus();
        fireEvent.keyDown(inputElement, { key: 'Enter', metaKey: true });

        expect(navigator.navigateNewTab).toHaveBeenCalledTimes(0);
      });

      test('triggers navigateNewTab on Ctrl+Enter', () => {
        const navigator = createNavigator();
        const { inputElement } = setupCustomNavigatorWithoutUrlTest({
          navigator,
        });

        inputElement.focus();
        fireEvent.keyDown(inputElement, { key: 'Enter', ctrlKey: true });

        expect(navigator.navigateNewTab).toHaveBeenCalledTimes(0);
      });

      test('triggers navigateNewWindow on Shift+Enter', () => {
        const navigator = createNavigator();
        const { inputElement } = setupCustomNavigatorWithoutUrlTest({
          navigator,
        });

        inputElement.focus();
        fireEvent.keyDown(inputElement, { key: 'Enter', shiftKey: true });

        expect(navigator.navigateNewWindow).toHaveBeenCalledTimes(0);
      });
    });
  });

  describe('with url', () => {
    function setupCustomNavigatorWithUrlTest(props) {
      return createPlayground(createAutocomplete, {
        openOnFocus: true,
        defaultActiveItemId: 0,
        initialState: {
          collections: [
            createCollection({
              source: {
                getItemUrl: ({ item }) => item.url,
              },
              items: [{ url: '#1' }, { url: '#2' }],
            }),
          ],
        },
        ...props,
      });
    }

    test('triggers navigate on Enter', () => {
      const navigator = createNavigator();
      const { inputElement } = setupCustomNavigatorWithUrlTest({ navigator });

      inputElement.focus();
      fireEvent.keyDown(inputElement, { key: 'Enter' });

      expect(navigator.navigate).toHaveBeenCalledTimes(1);
      expect(navigator.navigate).toHaveBeenCalledWith({
        item: { url: '#1' },
        itemUrl: '#1',
        state: {
          collections: [
            {
              items: [{ url: '#1' }, { url: '#2' }],
              source: expect.any(Object),
            },
          ],
          completion: null,
          context: {},
          isOpen: true,
          query: '',
          activeItemId: 0,
          status: 'loading',
        },
      });
    });

    test('triggers navigateNewTab on Meta+Enter', () => {
      const navigator = createNavigator();
      const { inputElement } = setupCustomNavigatorWithUrlTest({ navigator });

      inputElement.focus();
      fireEvent.keyDown(inputElement, { key: 'Enter', metaKey: true });

      expect(navigator.navigateNewTab).toHaveBeenCalledTimes(1);
      expect(navigator.navigateNewTab).toHaveBeenCalledWith({
        item: { url: '#1' },
        itemUrl: '#1',
        state: {
          collections: [
            {
              items: [{ url: '#1' }, { url: '#2' }],
              source: expect.any(Object),
            },
          ],
          completion: null,
          context: {},
          isOpen: true,
          query: '',
          activeItemId: 0,
          status: 'loading',
        },
      });
    });

    test('triggers navigateNewTab on Ctrl+Enter', () => {
      const navigator = createNavigator();
      const { inputElement } = setupCustomNavigatorWithUrlTest({ navigator });

      inputElement.focus();
      fireEvent.keyDown(inputElement, { key: 'Enter', ctrlKey: true });

      expect(navigator.navigateNewTab).toHaveBeenCalledTimes(1);
      expect(navigator.navigateNewTab).toHaveBeenCalledWith({
        item: { url: '#1' },
        itemUrl: '#1',
        state: {
          collections: [
            {
              items: [{ url: '#1' }, { url: '#2' }],
              source: expect.any(Object),
            },
          ],
          completion: null,
          context: {},
          isOpen: true,
          query: '',
          activeItemId: 0,
          status: 'loading',
        },
      });
    });

    test('triggers navigateNewWindow on Shift+Enter', () => {
      const navigator = createNavigator();
      const { inputElement } = setupCustomNavigatorWithUrlTest({ navigator });

      inputElement.focus();
      fireEvent.keyDown(inputElement, { key: 'Enter', shiftKey: true });

      expect(navigator.navigateNewWindow).toHaveBeenCalledTimes(1);
      expect(navigator.navigateNewWindow).toHaveBeenCalledWith({
        item: { url: '#1' },
        itemUrl: '#1',
        state: {
          collections: [
            {
              items: [{ url: '#1' }, { url: '#2' }],
              source: expect.any(Object),
            },
          ],
          completion: null,
          context: {},
          isOpen: true,
          query: '',
          activeItemId: 0,
          status: 'loading',
        },
      });
    });
  });
});
