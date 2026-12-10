import {
  SnippetedHit,
  parseAlgoliaHitSnippet,
} from '@algolia/autocomplete-preset-algolia';

import { AutocompleteRenderer, HighlightHitParams, VNode } from '../types';

export function createSnippetComponent({
  createElement,
  Fragment,
}: AutocompleteRenderer) {
  function Snippet<THit>({
    hit,
    attribute,
    tagName = 'mark',
  }: HighlightHitParams<THit>): VNode<any> {
    return createElement(
      Fragment,
      {},
      // Type-only widening of the hit: see Highlight.ts.
      parseAlgoliaHitSnippet<THit & SnippetedHit<unknown>>({
        hit: hit as THit & SnippetedHit<unknown>,
        attribute,
      }).map((x, index) =>
        x.isHighlighted
          ? createElement(tagName, { key: index }, x.value)
          : x.value
      )
    );
  }

  Snippet.__autocomplete_componentName = 'Snippet';

  return Snippet;
}
