import {
  HighlightedHit,
  parseAlgoliaHitReverseHighlight,
} from '@algolia/autocomplete-preset-algolia';

import { AutocompleteRenderer, HighlightHitParams, VNode } from '../types';

export function createReverseHighlightComponent({
  createElement,
  Fragment,
}: AutocompleteRenderer) {
  function ReverseHighlight<THit>({
    hit,
    attribute,
    tagName = 'mark',
  }: HighlightHitParams<THit>): VNode<any> {
    return createElement(
      Fragment,
      {},
      // Type-only widening of the hit: see Highlight.ts.
      parseAlgoliaHitReverseHighlight<THit & HighlightedHit<unknown>>({
        hit: hit as THit & HighlightedHit<unknown>,
        attribute,
      }).map((x, index) =>
        x.isHighlighted
          ? createElement(tagName, { key: index }, x.value)
          : x.value
      )
    );
  }

  ReverseHighlight.__autocomplete_componentName = 'ReverseHighlight';

  return ReverseHighlight;
}
