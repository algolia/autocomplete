export function runAllMicroTasks(): Promise<void> {
  // Jest 30's jsdom environment no longer injects `setImmediate`, which is what
  // this used to lean on. A zero-timeout timer waits on the same queue: promise
  // callbacks are microtasks and the queue drains before the timer callback runs,
  // so everything scheduled before this call has settled when it resolves. Fake
  // timers hold both back the same way, so tests that advance the clock keep
  // working exactly as before.
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

// The same drain, for tests that have Jest's fake timers switched on. The modern
// fake timer implementation -- the default since Jest 29, where Jest 26 ran the
// legacy one -- holds back every timer until the clock moves, including the
// zero-delay one the helper above waits on, so on a stopped clock that helper
// never settles. Advancing the clock while it is in flight runs that timer and
// keeps draining the microtask chain behind it, which is the real macrotask the
// legacy implementation used to hand back. Only zero-delay timers move, so nothing
// a test hands to `jest.runAllTimers`, a stall threshold or a debounce fires any
// earlier than it did.
export async function runAllMicroTasksOnFakeClock(): Promise<void> {
  await Promise.all([runAllMicroTasks(), jest.advanceTimersByTimeAsync(0)]);
}
