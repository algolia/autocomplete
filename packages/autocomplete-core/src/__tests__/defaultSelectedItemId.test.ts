import { fireEvent } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';

import { createCollection } from '../../../../test/utils';
import { createAutocomplete } from '../createAutocomplete';

describe('defaultActiveItemId', () => {
  test('selects unset defaultActiveItemId on open (onInput)', async () => {
    const onStateChange = jest.fn();
    const autocomplete = createAutocomplete({
      openOnFocus: true,
      onStateChange,
    });
    const inputElement = document.createElement('input');
    const inputProps = autocomplete.getInputProps({ inputElement });
    inputElement.addEventListener('focus', inputProps.onFocus);
    inputElement.addEventListener('blur', inputProps.onBlur);
    document.body.appendChild(inputElement);

    await userEvent.type(inputElement, 'a');

    expect(onStateChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        state: expect.objectContaining({
          activeItemId: null,
        }),
      })
    );
  });

  test('selects provided defaultActiveItemId on open (onInput)', () => {
    const onStateChange = jest.fn();
    const autocomplete = createAutocomplete({
      openOnFocus: true,
      onStateChange,
      defaultActiveItemId: 0,
    });
    const inputElement = document.createElement('input');
    const inputProps = autocomplete.getInputProps({ inputElement });
    inputElement.addEventListener('focus', inputProps.onFocus);
    document.body.appendChild(inputElement);

    inputElement.focus();

    expect(onStateChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        state: expect.objectContaining({
          activeItemId: 0,
        }),
      })
    );
  });

  test('selects defaultActiveItemId with openOnFocus on reset', () => {
    const onStateChange = jest.fn();
    const autocomplete = createAutocomplete({
      openOnFocus: true,
      onStateChange,
      defaultActiveItemId: 0,
    });
    const formElement = document.createElement('form');
    const inputElement = document.createElement('input');
    const formProps = autocomplete.getFormProps({ inputElement });
    const inputProps = autocomplete.getInputProps({ inputElement });
    formElement.addEventListener('reset', formProps.onReset);
    inputElement.addEventListener('focus', inputProps.onFocus);
    document.body.appendChild(formElement);
    formElement.appendChild(inputElement);

    autocomplete.setActiveItemId(null);
    formElement.reset();

    expect(onStateChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        state: expect.objectContaining({
          activeItemId: 0,
        }),
      })
    );
  });

  test('selects defaultActiveItemId on focus', () => {
    const onStateChange = jest.fn();
    const { getInputProps } = createAutocomplete({
      openOnFocus: true,
      onStateChange,
      defaultActiveItemId: 0,
    });
    const inputElement = document.createElement('input');
    const inputProps = getInputProps({ inputElement });
    inputElement.addEventListener('focus', inputProps.onFocus);
    document.body.appendChild(inputElement);

    inputElement.focus();

    expect(onStateChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        state: expect.objectContaining({
          activeItemId: 0,
        }),
      })
    );
  });

  test('selects defaultActiveItemId when ArrowDown on the last', () => {
    const onStateChange = jest.fn();
    const { getInputProps } = createAutocomplete({
      openOnFocus: true,
      onStateChange,
      defaultActiveItemId: 0,
      initialState: {
        activeItemId: 1,
        isOpen: true,
        collections: [
          createCollection({ items: [{ label: '1' }, { label: '2' }] }),
        ],
      },
    });
    const inputElement = document.createElement('input');
    const inputProps = getInputProps({ inputElement });
    inputElement.addEventListener('focus', inputProps.onFocus);
    inputElement.addEventListener('input', inputProps.onChange);
    // The keystroke only reaches the library through its own handler, and the
    // reducer can only wrap around items it is given: user-event 12 focused the
    // field on its way to typing, and the focus -- not the arrow key -- is what
    // used to move the active item here.
    inputElement.addEventListener('keydown', inputProps.onKeyDown);
    document.body.appendChild(inputElement);

    fireEvent.keyDown(inputElement, { key: 'ArrowDown' });

    expect(onStateChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        state: expect.objectContaining({
          activeItemId: 0,
        }),
      })
    );
  });

  test('selects defaultActiveItemId when ArrowUp on the first', () => {
    const onStateChange = jest.fn();
    const { getInputProps } = createAutocomplete({
      openOnFocus: true,
      onStateChange,
      defaultActiveItemId: 0,
      initialState: {
        activeItemId: 1,
        isOpen: true,
        collections: [
          createCollection({ items: [{ label: '1' }, { label: '2' }] }),
        ],
      },
    });
    const inputElement = document.createElement('input');
    const inputProps = getInputProps({ inputElement });
    inputElement.addEventListener('focus', inputProps.onFocus);
    inputElement.addEventListener('input', inputProps.onChange);
    // The keystroke only reaches the library through its own handler, and the
    // reducer can only wrap around items it is given: user-event 12 focused the
    // field on its way to typing, and the focus -- not the arrow key -- is what
    // used to move the active item here.
    inputElement.addEventListener('keydown', inputProps.onKeyDown);
    document.body.appendChild(inputElement);

    fireEvent.keyDown(inputElement, { key: 'ArrowUp' });

    expect(onStateChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        state: expect.objectContaining({
          activeItemId: 0,
        }),
      })
    );
  });
});
