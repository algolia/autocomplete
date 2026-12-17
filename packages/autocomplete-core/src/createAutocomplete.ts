import { createAlgoliaInsightsPlugin } from '@algolia/autocomplete-plugin-algolia-insights';

import { checkOptions } from './checkOptions';
import { createStore } from './createStore';
import { getAutocompleteSetters } from './getAutocompleteSetters';
import { getDefaultProps } from './getDefaultProps';
import { getPropGetters } from './getPropGetters';
import { getMetadata, injectMetadata } from './metadata';
import { onInput } from './onInput';
import { stateReducer } from './stateReducer';
import {
  AutocompleteApi,
  AutocompleteOptions as AutocompleteCoreOptions,
  BaseItem,
  AutocompleteSubscribers,
} from './types';

export interface AutocompleteOptionsWithMetadata<
  TItem extends BaseItem,
> extends AutocompleteCoreOptions<TItem> {
  /**
   * @internal
   */
  __autocomplete_metadata?: Record<string, unknown>;
}

export function createAutocomplete<
  TItem extends BaseItem,
  TEvent = Event,
  TMouseEvent = MouseEvent,
  TKeyboardEvent = KeyboardEvent,
>(
  options: AutocompleteOptionsWithMetadata<TItem>
): AutocompleteApi<TItem, TEvent, TMouseEvent, TKeyboardEvent> {
  checkOptions(options);

  const subscribers: AutocompleteSubscribers<TItem> = [];
  const props = getDefaultProps(options, subscribers);
  const store = createStore(stateReducer, props, onStoreStateChange);

  const setters = getAutocompleteSetters({ store });
  const propGetters = getPropGetters<
    TItem,
    TEvent,
    TMouseEvent,
    TKeyboardEvent
  >({ props, refresh, store, navigator: props.navigator, ...setters });

  function onStoreStateChange({ prevState, state }) {
    props.onStateChange({
      prevState,
      state,
      refresh,
      navigator: props.navigator,
      ...setters,
    });

    if (
      !isAlgoliaInsightsPluginEnabled() &&
      state.context?.algoliaInsightsPlugin?.__automaticInsights &&
      props.insights !== false
    ) {
      const plugin = createAlgoliaInsightsPlugin({
        __autocomplete_clickAnalytics: false,
      });

      props.plugins.push(plugin);

      subscribePlugins([plugin]);
    }
  }

  // `AutocompleteApi.refresh` is documented as returning a `Promise`, while
  // `onInput` hands back a `CancelablePromise`: thenable and cancellable, but a
  // plain object literal (see `createCancelablePromise`), so it is not
  // assignable to `Promise`, which declares `[Symbol.toStringTag]`. Nothing in
  // the library cancels a `refresh()` result -- the only consumer outside core
  // is `refresh().then(...)` in autocomplete-js -- so it is handed out as the
  // contract it is documented by, and cancellation stays internal to the request
  // pipeline `onInput` owns. `unknown` is required because the two shapes do not
  // overlap structurally; this narrows the view, it does not convert the value.
  function refresh(): Promise<void> {
    return onInput({
      event: new Event('input'),
      nextState: { isOpen: store.getState().isOpen },
      props,
      navigator: props.navigator,
      query: store.getState().query,
      refresh,
      store,
      ...setters,
    }) as unknown as Promise<void>;
  }

  function subscribePlugins(plugins: typeof props.plugins) {
    plugins.forEach((plugin) =>
      plugin.subscribe?.({
        ...setters,
        navigator: props.navigator,
        refresh,
        onSelect(fn) {
          subscribers.push({ onSelect: fn });
        },
        onActive(fn) {
          subscribers.push({ onActive: fn });
        },
        onResolve(fn) {
          subscribers.push({ onResolve: fn });
        },
      })
    );
  }

  function isAlgoliaInsightsPluginEnabled() {
    return props.plugins.some(
      (plugin) => plugin.name === 'aa.algoliaInsightsPlugin'
    );
  }

  if (props.insights && !isAlgoliaInsightsPluginEnabled()) {
    const insightsParams =
      typeof props.insights === 'boolean' ? {} : props.insights;
    props.plugins.push(createAlgoliaInsightsPlugin(insightsParams));
  }

  subscribePlugins(props.plugins);

  injectMetadata({
    metadata: getMetadata({ plugins: props.plugins, options }),
    environment: props.environment,
  });

  return {
    refresh,
    navigator: props.navigator,
    ...propGetters,
    ...setters,
  };
}
