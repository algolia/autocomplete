import { fireEvent } from '@testing-library/dom';

import {
  createCollection,
  createPlayground,
  runAllMicroTasks,
} from '../../../../test/utils';
import { createAutocomplete } from '../createAutocomplete';

describe('completion', () => {
  test('updates the completion state', () => {
    const onStateChange = jest.fn();
    const { inputElement } = createPlayground(createAutocomplete, {
      openOnFocus: true,
      onStateChange,
      initialState: {
        collections: [
          createCollection({
            source: {
              getItemInputValue({ item }) {
                return item.label;
              },
            },
            items: [{ label: '1' }, { label: '2' }],
          }),
        ],
      },
    });

    inputElement.focus();
    fireEvent.keyDown(inputElement, { key: 'ArrowDown' });

    expect(onStateChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        state: expect.objectContaining({
          completion: '1',
        }),
      })
    );

    fireEvent.keyDown(inputElement, { key: 'ArrowDown' });

    expect(onStateChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        state: expect.objectContaining({
          completion: '2',
        }),
      })
    );

    fireEvent.keyDown(inputElement, { key: 'ArrowDown' });

    expect(onStateChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        state: expect.objectContaining({
          completion: null,
        }),
      })
    );
  });

  test('does not throw without collections with panel open', async () => {
    const onStateChange = jest.fn();
    const { inputElement } = createPlayground(createAutocomplete, {
      onStateChange,
      openOnFocus: true,
      initialState: {
        collections: [],
      },
      shouldPanelOpen() {
        return true;
      },
    });

    inputElement.focus();
    await runAllMicroTasks();

    fireEvent.keyDown(inputElement, { key: 'ArrowUp' });
    await runAllMicroTasks();
    expect(onStateChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        state: expect.objectContaining({
          completion: null,
        }),
      })
    );
  });

  test('does not set completion when panel is closed', () => {
    const onStateChange = jest.fn();
    const { inputElement } = createPlayground(createAutocomplete, {
      openOnFocus: true,
      onStateChange,
      initialState: {
        collections: [
          createCollection({
            source: {
              getItemInputValue({ item }) {
                return item.label;
              },
            },
            items: [{ label: '1' }, { label: '2' }],
          }),
        ],
      },
    });

    inputElement.focus();
    fireEvent.keyDown(inputElement, { key: 'Escape' });
    fireEvent.keyDown(inputElement, { key: 'ArrowDown' });

    expect(onStateChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        state: expect.objectContaining({
          completion: null,
        }),
      })
    );
  });

  test('does not set completion when no activeItemId', () => {
    const onStateChange = jest.fn();
    const { inputElement } = createPlayground(createAutocomplete, {
      openOnFocus: true,
      onStateChange,
    });

    inputElement.focus();
    fireEvent.keyDown(inputElement, { key: 'ArrowDown' });

    expect(onStateChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        state: expect.objectContaining({
          completion: null,
        }),
      })
    );
  });

  test('does not set completion without itemInputValue', () => {
    const onStateChange = jest.fn();
    const { inputElement } = createPlayground(createAutocomplete, {
      openOnFocus: true,
      onStateChange,
      initialState: {
        collections: [
          createCollection({
            items: [{ label: '1' }, { label: '2' }],
          }),
        ],
      },
    });

    inputElement.focus();
    fireEvent.keyDown(inputElement, { key: 'ArrowDown' });

    expect(onStateChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        state: expect.objectContaining({
          completion: null,
        }),
      })
    );
  });

  test('clears completion on "reset"', () => {
    const { inputElement, resetElement } = createPlayground(
      createAutocomplete,
      {
        openOnFocus: true,
        initialState: {
          collections: [
            createCollection({
              source: {
                getItemInputValue({ item }) {
                  return item.label;
                },
              },
              items: [{ label: '1' }, { label: '2' }],
            }),
          ],
        },
      }
    );
    inputElement.focus();

    // An `input` event carries the text here: `userEvent.type` awaits each
    // character, which lets the request the focus started resolve and take the
    // items away before ArrowDown gets to complete one of them.
    fireEvent.input(inputElement, {
      target: { value: 'Some text to make sure reset shows' },
    });
    expect(inputElement).toHaveValue('Some text to make sure reset shows');

    fireEvent.keyDown(inputElement, { key: 'ArrowDown' });
    expect(inputElement).toHaveValue('1');

    resetElement.click();
    expect(inputElement).toHaveValue('');
  });
});
