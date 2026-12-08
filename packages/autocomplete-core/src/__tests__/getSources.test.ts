import { fireEvent } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';

import {
  createSource,
  createPlayground,
  runAllMicroTasks,
} from '../../../../test/utils';
import { createAutocomplete } from '../createAutocomplete';
import * as handlers from '../onInput';

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('getSources', () => {
  test('gets calls on input', async () => {
    const getSources = jest.fn((..._args: any[]) => {
      return [createSource()];
    });
    const { inputElement } = createPlayground(createAutocomplete, {
      getSources,
    });

    inputElement.focus();
    await userEvent.type(inputElement, 'a');

    expect(getSources).toHaveBeenCalledTimes(1);
    expect(getSources).toHaveBeenCalledWith({
      query: 'a',
      navigator: expect.any(Object),
      refresh: expect.any(Function),
      setCollections: expect.any(Function),
      setContext: expect.any(Function),
      setIsOpen: expect.any(Function),
      setQuery: expect.any(Function),
      setActiveItemId: expect.any(Function),
      setStatus: expect.any(Function),
      state: {
        collections: [],
        completion: null,
        context: {},
        isOpen: false,
        query: 'a',
        activeItemId: null,
        status: 'loading',
      },
    });
  });

  test('provides a default source implementations', async () => {
    const onStateChange = jest.fn();
    const { inputElement } = createPlayground(createAutocomplete, {
      getSources: () => {
        return [
          {
            sourceId: 'testSource',
            getItems() {
              return [];
            },
            templates: {
              item() {},
            },
          },
        ];
      },
      onStateChange,
    });

    inputElement.focus();
    await userEvent.type(inputElement, 'a');

    await runAllMicroTasks();

    expect(onStateChange).toHaveBeenCalledWith(
      expect.objectContaining({
        state: expect.objectContaining({
          collections: expect.arrayContaining([
            expect.objectContaining({
              source: {
                getItemInputValue: expect.any(Function),
                getItemUrl: expect.any(Function),
                getItems: expect.any(Function),
                onActive: expect.any(Function),
                onSelect: expect.any(Function),
                onResolve: expect.any(Function),
                templates: expect.objectContaining({
                  item: expect.any(Function),
                }),
                sourceId: expect.any(String),
              },
            }),
          ]),
        }),
      })
    );
  });

  test('concat getSources from plugins', async () => {
    const onStateChange = jest.fn();
    const plugin = {
      getSources: () => {
        return [createSource({ sourceId: 'source1' })];
      },
    };
    const { inputElement } = createPlayground(createAutocomplete, {
      onStateChange,
      getSources: () => {
        return [createSource({ sourceId: 'source2' })];
      },
      plugins: [plugin],
    });

    inputElement.focus();
    await userEvent.type(inputElement, 'a');

    await runAllMicroTasks();

    expect(onStateChange.mock.calls.pop()[0].state.collections).toHaveLength(2);
  });

  test('with circular references returned from getItems does not throw', async () => {
    const spy = jest.spyOn(handlers, 'onInput');
    const { inputElement } = createPlayground(createAutocomplete, {
      getSources() {
        return [
          createSource({
            sourceId: 'source1',
            getItems: () => {
              const circular = { a: 'b', self: null };
              circular.self = circular;

              return [circular];
            },
          }),
        ];
      },
    });

    inputElement.focus();
    fireEvent.input(inputElement, { target: { value: 'a' } });

    // The promise is taken off the spy, and the spy comes off the module, before
    // anything is awaited: a spy left installed leaks into the next test, which
    // then spies the spy.
    const request = requestOf(spy);
    spy.mockRestore();

    // The point is that the request settles: an item list is only ever described
    // by stringifying it when it is not an array, and a cycle would throw there.
    await expect(request).resolves.toBeUndefined();
  });

  test('with nothing returned from getItems throws', async () => {
    const spy = jest.spyOn(handlers, 'onInput');

    const { inputElement } = createPlayground(createAutocomplete, {
      getSources() {
        return [
          createSource({
            sourceId: 'source1',
            // @ts-expect-error
            getItems: () => {},
          }),
        ];
      },
    });

    // The keystroke is dispatched rather than typed, and the promise is picked up
    // in the same task: the library's chain rejects while user-event 14 is still
    // working through an interaction, and a rejection nothing is watching yet
    // fails the run on its own.
    inputElement.focus();
    fireEvent.input(inputElement, { target: { value: 'a' } });

    const request = requestOf(spy);
    spy.mockRestore();

    await expect(request).rejects.toThrow(
      '[Autocomplete] The `getItems` function from source "source1" must return an array of items but returned undefined.\n\nDid you forget to return items?\n\nSee: https://www.algolia.com/doc/ui-libraries/autocomplete/core-concepts/sources/#param-getitems'
    );
  });
});

// The promise the first `onInput` call started. The tests above hand it to
// `expect` so that the rejection has somewhere to go.
function requestOf(spy: jest.SpyInstance): Promise<unknown> {
  return spy.mock.results[0].value as Promise<unknown>;
}
