import {
  SnippetedHit,
  parseAlgoliaHitReverseSnippet,
} from '@algolia/autocomplete-preset-algolia';

import { AutocompleteRenderer, HighlightHitParams, VNode } from '../types';

export function createReverseSnippetComponent({
  createElement,
  Fragment,
}: AutocompleteRenderer) {
  function ReverseSnippet<THit>({
    hit,
    attribute,
    tagName = 'mark',
  }: HighlightHitParams<THit>): VNode<any> {
    return createElement(
      Fragment,
      {},
      // Type-only widening of the hit: see Highlight.ts.
      parseAlgoliaHitReverseSnippet<THit & SnippetedHit<unknown>>({
        hit: hit as THit & SnippetedHit<unknown>,
        attribute,
      }).map((x, index) =>
        x.isHighlighted
          ? createElement(tagName, { key: index }, x.value)
          : x.value
      )
    );
  }

  ReverseSnippet.__autocomplete_componentName = 'ReverseSnippet';

  return ReverseSnippet;
}
