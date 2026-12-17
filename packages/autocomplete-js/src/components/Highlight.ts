import {
  HighlightedHit,
  parseAlgoliaHitHighlight,
} from '@algolia/autocomplete-preset-algolia';

import { AutocompleteRenderer, HighlightHitParams, VNode } from '../types';

export function createHighlightComponent({
  createElement,
  Fragment,
}: AutocompleteRenderer) {
  function Highlight<THit>({
    hit,
    attribute,
    tagName = 'mark',
  }: HighlightHitParams<THit>): VNode<any> {
    return createElement(
      Fragment,
      {},
      // `parseAlgoliaHitHighlight` constrains its hit to one with
      // `_highlightResult`, but it copes without it -- it warns and falls back to
      // the raw attribute -- and the public `HighlightHitParams` leaves `THit`
      // unconstrained on purpose, so `Highlight` is usable with any hit.
      // TypeScript 5 stopped letting an unconstrained parameter satisfy that
      // constraint, so the type argument and the hit cross as the shape the
      // parser declares. Types only: the value and the call are untouched.
      parseAlgoliaHitHighlight<THit & HighlightedHit<unknown>>({
        hit: hit as THit & HighlightedHit<unknown>,
        attribute,
      }).map((x, index) =>
        x.isHighlighted
          ? createElement(tagName, { key: index }, x.value)
          : x.value
      )
    );
  }

  Highlight.__autocomplete_componentName = 'Highlight';

  return Highlight;
}
