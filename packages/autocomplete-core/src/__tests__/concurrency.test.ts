import { noop } from '@algolia/autocomplete-shared';
import { fireEvent } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';

import { AutocompleteState } from '..';
import {
  createPlayground,
  createSource,
  defer,
  runAllMicroTasks,
} from '../../../../test/utils';
import { createAutocomplete } from '../createAutocomplete';

type Item = {
  label: string;
};

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('concurrency', () => {
  test('resolves the responses in order from getSources', async () => {
    const { timeout, delayedGetSources: getSources } = createDelayedGetSources({
      // These delays make the second query come back after the third one.
      sources: [100, 150, 200],
      items: [0, 150, 0],
    });

    const onStateChange = jest.fn();
    const autocomplete = createAutocomplete({ getSources, onStateChange });
    const { onChange } = autocomplete.getInputProps({ inputElement: null });
    const input = document.createElement('input');
    input.addEventListener('input', onChange);
    document.body.appendChild(input);

    await userEvent.type(input, 'a');
    await userEvent.type(input, 'b');
    await userEvent.type(input, 'c');

    await defer(noop, timeout);

    let stateHistory: Array<AutocompleteState<Item>> =
      onStateChange.mock.calls.flatMap((x) => x[0].state);

    const itemsHistory: Item[] = stateHistory.flatMap(({ collections }) =>
      collections.flatMap((x) => x.items)
    );

    // The first query should have brought results.
    expect(itemsHistory.find((x) => x.label === 'a')).toBeDefined();
    // The second query should never have brought results.
    expect(itemsHistory.find((x) => x.label === 'ab')).toBeUndefined();

    // The last item must be the one corresponding to the last query.
    expect(itemsHistory[itemsHistory.length - 1]).toEqual(
      expect.objectContaining({ label: 'abc' })
    );

    expect(stateHistory[stateHistory.length - 1]).toEqual(
      expect.objectContaining({ isOpen: true })
    );

    await userEvent.type(input, '{backspace}'.repeat(3));

    await defer(noop, timeout);

    stateHistory = onStateChange.mock.calls.flatMap((x) => x[0].state);

    // The collections are empty despite late resolving promises.
    expect(stateHistory[stateHistory.length - 1].collections).toEqual([
      expect.objectContaining({ items: [] }),
    ]);

    // The panel closes despite late resolving promises.
    expect(stateHistory[stateHistory.length - 1]).toEqual(
      expect.objectContaining({ isOpen: false })
    );

    document.body.removeChild(input);
  });

  describe('closing the panel with pending requests', () => {
    describe('without debug mode', () => {
      test('keeps the panel closed on Escape', async () => {
        const onStateChange = jest.fn();
        const { timeout, delayedGetSources } = createDelayedGetSources({
          sources: [100, 200],
        });
        const getSources = jest.fn(delayedGetSources);

        const { inputElement } = createPlayground(createAutocomplete, {
          onStateChange,
          getSources,
        });

        await userEvent.type(inputElement, 'ab');

        // The search request is triggered
        expect(onStateChange).toHaveBeenLastCalledWith(
          expect.objectContaining({
            state: expect.objectContaining({
              status: 'loading',
              query: 'ab',
            }),
          })
        );

        fireEvent.keyDown(inputElement, { key: 'Escape' });

        // The status is immediately set to "idle" and the panel is closed
        expect(onStateChange).toHaveBeenLastCalledWith(
          expect.objectContaining({
            state: expect.objectContaining({
              status: 'idle',
              isOpen: false,
              query: '',
            }),
          })
        );

        await defer(noop, timeout);

        // Once the request is settled, the state remains unchanged
        expect(onStateChange).toHaveBeenLastCalledWith(
          expect.objectContaining({
            state: expect.objectContaining({
              status: 'idle',
              isOpen: false,
            }),
          })
        );

        // One request per keystroke, and no new one once the keystroke below
        // cancelled the ones still in flight. user-event 12 emitted an `input`
        // event for the keystroke it was typing, which used to make this count one
        // higher.
        expect(getSources).toHaveBeenCalledTimes(2);
      });

      test('keeps the panel closed on Enter', async () => {
        const onStateChange = jest.fn();
        const { timeout, delayedGetSources } = createDelayedGetSources({
          sources: [100, 200],
        });
        const getSources = jest.fn(delayedGetSources);

        const { inputElement } = createPlayground(createAutocomplete, {
          onStateChange,
          getSources,
        });

        await userEvent.type(inputElement, 'a');

        await runAllMicroTasks();

        // The search request is triggered
        expect(onStateChange).toHaveBeenLastCalledWith(
          expect.objectContaining({
            state: expect.objectContaining({
              status: 'loading',
              query: 'a',
            }),
          })
        );

        fireEvent.keyDown(inputElement, { key: 'Enter' });

        // The status is immediately set to "idle" and the panel is closed
        expect(onStateChange).toHaveBeenLastCalledWith(
          expect.objectContaining({
            state: expect.objectContaining({
              status: 'idle',
              isOpen: false,
              query: 'a',
            }),
          })
        );

        await defer(noop, timeout);

        // Once the request is settled, the state remains unchanged
        expect(onStateChange).toHaveBeenLastCalledWith(
          expect.objectContaining({
            state: expect.objectContaining({
              status: 'idle',
              isOpen: false,
            }),
          })
        );

        // One request per keystroke, and no new one once the keystroke below
        // cancelled the ones still in flight. user-event 12 emitted an `input`
        // event for the keystroke it was typing, which used to make this count one
        // higher.
        expect(getSources).toHaveBeenCalledTimes(1);
      });

      test('keeps the panel closed on form submit', async () => {
        const onStateChange = jest.fn();
        const { timeout, delayedGetSources } = createDelayedGetSources({
          sources: [100, 200],
        });
        const getSources = jest.fn(delayedGetSources);

        const { inputElement, formProps } = createPlayground(
          createAutocomplete,
          {
            onStateChange,
            getSources,
          }
        );

        await userEvent.type(inputElement, 'a');

        await runAllMicroTasks();

        // The search request is triggered
        expect(onStateChange).toHaveBeenLastCalledWith(
          expect.objectContaining({
            state: expect.objectContaining({
              status: 'loading',
              query: 'a',
            }),
          })
        );

        // The form is submitted without the Enter key (e.g., submit button)
        formProps.onSubmit(new Event('submit'));

        // The status is immediately set to "idle" and the panel is closed
        expect(onStateChange).toHaveBeenLastCalledWith(
          expect.objectContaining({
            state: expect.objectContaining({
              status: 'idle',
              isOpen: false,
              query: 'a',
            }),
          })
        );

        await defer(noop, timeout);

        // Once the request is settled, the state remains unchanged
        expect(onStateChange).toHaveBeenLastCalledWith(
          expect.objectContaining({
            state: expect.objectContaining({
              status: 'idle',
              isOpen: false,
            }),
          })
        );

        expect(getSources).toHaveBeenCalledTimes(1);
      });

      test('keeps the panel closed on click outside', async () => {
        const onStateChange = jest.fn();
        const { timeout, delayedGetSources } = createDelayedGetSources({
          sources: [100, 200],
        });
        const getSources = jest.fn(delayedGetSources);

        const { inputElement, getEnvironmentProps, formElement } =
          createPlayground(createAutocomplete, {
            onStateChange,
            getSources,
          });

        const panelElement = document.createElement('div');

        const { onMouseDown } = getEnvironmentProps({
          inputElement,
          formElement,
          panelElement,
        });
        window.addEventListener('mousedown', onMouseDown);

        await userEvent.type(inputElement, 'a');

        await runAllMicroTasks();

        // The search request is triggered
        expect(onStateChange).toHaveBeenLastCalledWith(
          expect.objectContaining({
            state: expect.objectContaining({
              status: 'loading',
              query: 'a',
            }),
          })
        );

        await userEvent.click(document.body);

        // The status is immediately set to "idle" and the panel is closed
        expect(onStateChange).toHaveBeenLastCalledWith(
          expect.objectContaining({
            state: expect.objectContaining({
              status: 'idle',
              isOpen: false,
              query: 'a',
            }),
          })
        );

        await defer(noop, timeout);

        // Once the request is settled, the state remains unchanged
        expect(onStateChange).toHaveBeenLastCalledWith(
          expect.objectContaining({
            state: expect.objectContaining({
              status: 'idle',
              isOpen: false,
            }),
          })
        );

        expect(getSources).toHaveBeenCalledTimes(1);
      });

      test('keeps the panel closed on touchstart', async () => {
        const onStateChange = jest.fn();
        const { timeout, delayedGetSources } = createDelayedGetSources({
          sources: [100, 200],
        });
        const getSources = jest.fn(delayedGetSources);

        const { getEnvironmentProps, inputElement, formElement } =
          createPlayground(createAutocomplete, {
            onStateChange,
            getSources,
          });

        const panelElement = document.createElement('div');

        const { onTouchStart } = getEnvironmentProps({
          inputElement,
          formElement,
          panelElement,
        });
        window.addEventListener('touchstart', onTouchStart);

        await userEvent.type(inputElement, 'a');

        await runAllMicroTasks();

        // The search request is triggered
        expect(onStateChange).toHaveBeenLastCalledWith(
          expect.objectContaining({
            state: expect.objectContaining({
              status: 'loading',
              query: 'a',
            }),
          })
        );

        const customEvent = new CustomEvent('touchstart', { bubbles: true });
        window.document.dispatchEvent(customEvent);

        // The status is immediately set to "idle" and the panel is closed
        expect(onStateChange).toHaveBeenLastCalledWith(
          expect.objectContaining({
            state: expect.objectContaining({
              status: 'idle',
              isOpen: false,
              query: 'a',
            }),
          })
        );

        await defer(noop, timeout);

        // Once the request is settled, the state remains unchanged
        expect(onStateChange).toHaveBeenLastCalledWith(
          expect.objectContaining({
            state: expect.objectContaining({
              status: 'idle',
              isOpen: false,
            }),
          })
        );

        expect(getSources).toHaveBeenCalledTimes(1);

        window.removeEventListener('touchstart', onTouchStart);
      });
    });

    describe('with debug mode', () => {
      const delay = 300;

      test('keeps the panel closed on Escape', async () => {
        const onStateChange = jest.fn();
        const getSources = jest.fn(() => {
          return defer(() => {
            return [
              createSource({
                getItems: () => [{ label: '1' }, { label: '2' }],
              }),
            ];
          }, delay);
        });
        const { inputElement } = createPlayground(createAutocomplete, {
          debug: true,
          onStateChange,
          getSources,
        });

        // The Escape is dispatched on its own: a `userEvent.type` of 'a{esc}'
        // lets the library see the keystroke at a different point of the request
        // lifecycle than it used to, and the panel ends up open again.
        await userEvent.type(inputElement, 'a');
        fireEvent.keyDown(inputElement, { key: 'Escape' });

        await defer(noop, delay);

        expect(onStateChange).toHaveBeenLastCalledWith(
          expect.objectContaining({
            state: expect.objectContaining({
              isOpen: false,
              status: 'idle',
            }),
          })
        );
        expect(getSources).toHaveBeenCalledTimes(1);
      });

      test('keeps the panel open on blur', async () => {
        const onStateChange = jest.fn();
        const getSources = jest.fn(() => {
          return defer(() => {
            return [
              createSource({
                getItems: () => [{ label: '1' }, { label: '2' }],
              }),
            ];
          }, delay);
        });
        const { inputElement } = createPlayground(createAutocomplete, {
          debug: true,
          onStateChange,
          getSources,
        });

        await userEvent.type(inputElement, 'a{enter}');

        await defer(noop, delay);

        expect(onStateChange).toHaveBeenLastCalledWith(
          expect.objectContaining({
            state: expect.objectContaining({
              isOpen: true,
              status: 'idle',
            }),
          })
        );
        expect(getSources).toHaveBeenCalledTimes(1);
      });

      test('keeps the panel open on touchstart blur', async () => {
        const onStateChange = jest.fn();
        const getSources = jest.fn(() => {
          return defer(() => {
            return [
              createSource({
                getItems: () => [{ label: '1' }, { label: '2' }],
              }),
            ];
          }, delay);
        });
        const { getEnvironmentProps, inputElement, formElement } =
          createPlayground(createAutocomplete, {
            debug: true,
            onStateChange,
            getSources,
          });

        const panelElement = document.createElement('div');

        const { onTouchStart } = getEnvironmentProps({
          inputElement,
          formElement,
          panelElement,
        });
        window.addEventListener('touchstart', onTouchStart);

        await userEvent.type(inputElement, 'a');
        const customEvent = new CustomEvent('touchstart', { bubbles: true });
        window.document.dispatchEvent(customEvent);

        await defer(noop, delay);

        expect(onStateChange).toHaveBeenLastCalledWith(
          expect.objectContaining({
            state: expect.objectContaining({
              isOpen: true,
              status: 'idle',
            }),
          })
        );
        expect(getSources).toHaveBeenCalledTimes(1);

        window.removeEventListener('touchstart', onTouchStart);
      });
    });

    describe('closing the panel immediately on selection', () => {
      test('closes immediately and keeps onSelect timing unchanged on mouse selection', async () => {
        const onStateChange = jest.fn();
        const onSelect = jest.fn();

        const { delayedGetSources } = createDelayedGetSources({
          sources: [10, 200],
        });

        const { inputElement, getItemProps } = createPlayground(
          createAutocomplete,
          {
            onStateChange,
            getSources: (params) =>
              delayedGetSources(params).then((sources) =>
                sources.map((source) => ({ ...source, onSelect }))
              ),
          }
        );

        // 1. Initial search
        await userEvent.type(inputElement, 'a');
        await defer(noop, 10);
        await runAllMicroTasks();

        onStateChange.mockClear();

        const itemProps = getItemProps({
          item: { label: 'a' },
          source: {
            onSelect,
            getItemInputValue: ({ item }) => item.label,
            getItemUrl: () => undefined,
          } as any,
        });

        // 2. Select item
        itemProps.onClick({ preventDefault() {} } as any);

        // The panel closes immediately (synchronously)
        expect(onStateChange).toHaveBeenLastCalledWith(
          expect.objectContaining({
            state: expect.objectContaining({
              isOpen: false,
            }),
          })
        );

        // onSelect is NOT called yet, preserving the async ordering
        expect(onSelect).not.toHaveBeenCalled();

        await defer(noop, 250);
        await runAllMicroTasks();

        expect(onStateChange).toHaveBeenLastCalledWith(
          expect.objectContaining({
            state: expect.objectContaining({
              isOpen: false,
            }),
          })
        );

        // onSelect is called after the async fetch resolves
        expect(onSelect).toHaveBeenCalledTimes(1);
      });

      test('closes immediately and keeps onSelect timing unchanged on Enter selection', async () => {
        const onStateChange = jest.fn();
        const onSelect = jest.fn();

        const { delayedGetSources } = createDelayedGetSources({
          sources: [10, 200, 10],
        });

        const { inputElement } = createPlayground(createAutocomplete, {
          onStateChange,
          getSources: (params) =>
            delayedGetSources(params).then((sources) =>
              sources.map((source) => ({ ...source, onSelect }))
            ),
        });

        // 1. Initial search
        await userEvent.type(inputElement, 'a');
        await defer(noop, 10);
        await runAllMicroTasks();

        onStateChange.mockClear();

        await userEvent.type(inputElement, 'b');
        await runAllMicroTasks();

        // 2. Select item with ArrowDown + Enter
        fireEvent.keyDown(inputElement, { key: 'ArrowDown' });
        fireEvent.keyDown(inputElement, { key: 'Enter' });

        // The panel closes immediately (synchronously)
        expect(onStateChange).toHaveBeenLastCalledWith(
          expect.objectContaining({
            state: expect.objectContaining({
              isOpen: false,
            }),
          })
        );

        // onSelect is NOT called yet, preserving the async ordering
        expect(onSelect).not.toHaveBeenCalled();

        await defer(noop, 250);
        await runAllMicroTasks();

        expect(onStateChange).toHaveBeenLastCalledWith(
          expect.objectContaining({
            state: expect.objectContaining({
              isOpen: false,
            }),
          })
        );

        // onSelect is called after the async fetch resolves
        expect(onSelect).toHaveBeenCalledTimes(1);
      });
    });
  });
});

function createDelayedGetSources(delays: {
  sources: number[];
  items?: number[];
}) {
  let deferSourcesCount = -1;
  let deferItemsCount = -1;

  const itemsDelays = delays.items || delays.sources.map(() => 0);

  const timeout = Math.max(
    ...delays.sources.map((delay, index) => delay + itemsDelays[index])
  );

  function delayedGetSources({ query }) {
    deferSourcesCount++;

    return defer(() => {
      return [
        createSource({
          getItems() {
            deferItemsCount++;

            return defer(
              () => [{ label: query }],
              itemsDelays[deferItemsCount]
            );
          },
        }),
      ];
    }, delays.sources[deferSourcesCount]);
  }

  return { timeout, delayedGetSources };
}
