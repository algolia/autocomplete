import { noop } from '@algolia/autocomplete-shared';

import { createCancelablePromise, createCancelablePromiseList } from '..';
import { runAllMicroTasks } from '../../../../../test/utils';

describe('createCancelablePromiseList', () => {
  test('adds cancelable promises to the list', () => {
    const cancelablePromiseList = createCancelablePromiseList();
    const cancelablePromise = createCancelablePromise(noop);

    expect(cancelablePromiseList.isEmpty()).toBe(true);

    cancelablePromiseList.add(cancelablePromise);

    expect(cancelablePromiseList.isEmpty()).toBe(false);
  });

  test('removes the cancelable promise from the list when it resolves', async () => {
    const cancelablePromiseList = createCancelablePromiseList();
    const cancelablePromise = createCancelablePromise.resolve();

    cancelablePromiseList.add(cancelablePromise);

    expect(cancelablePromiseList.isEmpty()).toBe(false);

    await cancelablePromise;

    expect(cancelablePromiseList.isEmpty()).toBe(true);
  });

  test('removes the cancelable promise from the list when it rejects', async () => {
    const cancelablePromiseList = createCancelablePromiseList();
    const cancelablePromise = createCancelablePromise.reject();

    cancelablePromiseList.add(cancelablePromise).catch(noop);

    expect(cancelablePromiseList.isEmpty()).toBe(false);

    await cancelablePromise.catch(noop);

    expect(cancelablePromiseList.isEmpty()).toBe(true);
  });

  test('removes the cancelable promise from the list when it is canceled', () => {
    const cancelablePromiseList = createCancelablePromiseList();
    const cancelablePromise = createCancelablePromise.resolve();

    cancelablePromiseList.add(cancelablePromise);

    expect(cancelablePromiseList.isEmpty()).toBe(false);

    cancelablePromise.cancel();

    expect(cancelablePromiseList.isEmpty()).toBe(true);
  });

  test('cancels all promises and empties the list', () => {
    const cancelablePromiseList = createCancelablePromiseList();
    const cancelablePromise1 = createCancelablePromise.resolve();
    const cancelablePromise2 = createCancelablePromise.reject();
    const cancelablePromise3 = createCancelablePromise(noop);

    cancelablePromiseList.add(cancelablePromise1).catch(noop);
    cancelablePromiseList.add(cancelablePromise2).catch(noop);
    cancelablePromiseList.add(cancelablePromise3).catch(noop);

    expect(cancelablePromise1.isCanceled()).toBe(false);
    expect(cancelablePromise2.isCanceled()).toBe(false);
    expect(cancelablePromise3.isCanceled()).toBe(false);
    expect(cancelablePromiseList.isEmpty()).toBe(false);

    cancelablePromiseList.cancelAll();

    expect(cancelablePromise1.isCanceled()).toBe(true);
    expect(cancelablePromise2.isCanceled()).toBe(true);
    expect(cancelablePromise3.isCanceled()).toBe(true);
    expect(cancelablePromiseList.isEmpty()).toBe(true);
  });

  test('waits for all promises to resolve', async () => {
    const cancelablePromiseList = createCancelablePromiseList();
    const cancelablePromise = createCancelablePromise.resolve();

    cancelablePromiseList.add(cancelablePromise);
    cancelablePromiseList.add(cancelablePromise);

    expect(cancelablePromiseList.isEmpty()).toBe(false);

    await cancelablePromiseList.wait();

    expect(cancelablePromiseList.isEmpty()).toBe(true);
  });

  test('waits for the latest promise to settle even if it rejects, is canceled or older promises never settle', async () => {
    const cancelablePromiseList = createCancelablePromiseList();

    cancelablePromiseList.add(createCancelablePromise.reject()).catch(noop);

    await expect(cancelablePromiseList.wait()).resolves.toBeUndefined();

    cancelablePromiseList.add(createCancelablePromise(noop));
    const waitPromise = cancelablePromiseList.wait();
    cancelablePromiseList.cancelAll();

    await expect(waitPromise).resolves.toBeUndefined();

    // A superseded promise that never settles (e.g., a debounced source).
    cancelablePromiseList.add(createCancelablePromise(noop));
    cancelablePromiseList.add(createCancelablePromise.resolve());

    await expect(cancelablePromiseList.wait()).resolves.toBeUndefined();
  });

  test('waits for the latest promise added after the wait started', async () => {
    const cancelablePromiseList = createCancelablePromiseList();
    const onWaitSettled = jest.fn();
    let resolveOlder: () => void;
    let resolveLatest: () => void;

    // A superseded promise that never settles (e.g., a debounced source).
    cancelablePromiseList.add(createCancelablePromise(noop));
    cancelablePromiseList.wait().then(onWaitSettled);
    cancelablePromiseList.add(
      createCancelablePromise<void>((resolve) => {
        resolveOlder = resolve;
      })
    );
    cancelablePromiseList.add(
      createCancelablePromise<void>((resolve) => {
        resolveLatest = resolve;
      })
    );

    resolveOlder!();
    await runAllMicroTasks();

    expect(onWaitSettled).not.toHaveBeenCalled();

    resolveLatest!();
    await runAllMicroTasks();

    expect(onWaitSettled).toHaveBeenCalledTimes(1);
  });

  test('waits for a timeout before all promises to resolve', async () => {
    const timeout = 50;
    const cancelablePromiseList = createCancelablePromiseList();
    const delayedPromise = createCancelablePromise(
      (resolve) => setTimeout(resolve, timeout * 10) // ensure wait will be later than timeout
    );

    cancelablePromiseList.add(delayedPromise);

    expect(cancelablePromiseList.isEmpty()).toBe(false);

    await cancelablePromiseList.wait(timeout);

    // List is not emptied yet because the timeout triggered first
    expect(cancelablePromiseList.isEmpty()).toBe(false);
  });
});
