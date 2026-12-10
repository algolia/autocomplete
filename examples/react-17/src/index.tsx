import React from 'react';
import ReactDOM from 'react-dom';

import '@algolia/autocomplete-theme-classic';

import './index.css';
import { App } from './App';

// This example exists to show Autocomplete working on React 17, where
// `createRoot` is not available -- `ReactDOM.render` is the point, not an oversight.
// eslint-disable-next-line react/no-deprecated
ReactDOM.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
  document.getElementById('root')
);
