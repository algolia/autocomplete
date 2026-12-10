import { fireEvent } from '@testing-library/dom';

import { createCollection, createPlayground } from '../../../../test/utils';
import { createAutocomplete } from '../createAutocomplete';

describe('environment', () => {
  test('defaults to the global object', () => {
    jest.spyOn(global, 'setTimeout').mockImplementationOnce(jest.fn());
    const autocomplete = createAutocomplete({ openOnFocus: true });
    const inputElement = document.createElement('input');
    const inputProps = autocomplete.getInputProps({ inputElement });
    inputElement.addEventListener('focus', inputProps.onFocus);
    document.body.appendChild(inputElement);

    // `focus()` triggers `onInput` which calls `environment.setTimeout`
    inputElement.focus();

    expect(global.setTimeout).toHaveBeenCalledTimes(1);
  });

  test('allows providing a custom environment', () => {
    const environment = {
      ...global,
      setTimeout: jest.fn(),
    };
    const autocomplete = createAutocomplete({ environment, openOnFocus: true });
    const inputElement = document.createElement('input');
    const inputProps = autocomplete.getInputProps({ inputElement });
    inputElement.addEventListener('focus', inputProps.onFocus);
    document.body.appendChild(inputElement);

    // `focus()` triggers `onInput` which calls `environment.setTimeout`
    inputElement.focus();

    expect(environment.setTimeout).toHaveBeenCalledTimes(1);
  });

  // The default navigator used to be the one place in core that reached for the
  // environment inferred from `typeof window` rather than the one passed in.
  // Each of these drives a real keystroke and asserts on the object that ends
  // up being navigated.
  describe('the default navigator uses the environment that was provided', () => {
    function setupCustomEnvironmentNavigationTest() {
      const focusNewTab = jest.fn();
      const environment = {
        ...global,
        location: { assign: jest.fn() },
        open: jest.fn(() => ({ focus: focusNewTab })),
      };
      const { inputElement } = createPlayground(createAutocomplete, {
        environment,
        openOnFocus: true,
        defaultActiveItemId: 0,
        initialState: {
          collections: [
            createCollection({
              source: { getItemUrl: ({ item }) => item.url },
              items: [{ url: '#1' }],
            }),
          ],
        },
      });

      inputElement.focus();

      return { environment, focusNewTab, inputElement };
    }

    function pressEnter(inputElement, modifiers) {
      // `fireEvent`, not `userEvent.type`: which object gets navigated is the
      // thing under test, so the keystroke has to stay a single event.
      fireEvent.keyDown(inputElement, { key: 'Enter', ...modifiers });
    }

    test('change location on Enter', () => {
      const { environment, inputElement } =
        setupCustomEnvironmentNavigationTest();

      pressEnter(inputElement, {});

      expect(environment.location.assign).toHaveBeenCalledTimes(1);
      expect(environment.location.assign).toHaveBeenCalledWith('#1');
    });

    test('open location in new tab on Meta+Enter', () => {
      const { environment, focusNewTab, inputElement } =
        setupCustomEnvironmentNavigationTest();

      pressEnter(inputElement, { metaKey: true });

      expect(environment.open).toHaveBeenCalledTimes(1);
      expect(environment.open).toHaveBeenCalledWith('#1', '_blank', 'noopener');
      expect(focusNewTab).toHaveBeenCalledTimes(1);
    });

    test('open location in new window on Shift+Enter', () => {
      const { environment, focusNewTab, inputElement } =
        setupCustomEnvironmentNavigationTest();

      pressEnter(inputElement, { shiftKey: true });

      expect(environment.open).toHaveBeenCalledTimes(1);
      expect(environment.open).toHaveBeenCalledWith('#1', '_blank', 'noopener');
      expect(focusNewTab).toHaveBeenCalledTimes(0);
    });
  });

  test('does not throw without window', () => {
    delete global.window;

    expect(() => {
      createAutocomplete({});
    }).not.toThrow();
  });
});
