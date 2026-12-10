declare namespace jest {
  // Jest declares its matchers with a result type parameter, and every
  // declaration of `Matchers` has to spell that parameter the same way, so it
  // stays here unused: renaming or dropping it breaks the merge with Jest's own
  // declaration.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface Matchers<R> {
    /**
     * Ensures that a warning is triggered when the callback is called.
     */
    toWarnDev(expectedMessage?: string): CustomMatcherResult;
  }
}
