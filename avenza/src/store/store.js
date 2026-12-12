import { configureStore } from '@reduxjs/toolkit';
import app, { storageUnavailable } from './appSlice.js';
import { loadBrowserState, writeBrowserState } from '../services/browserStorage.js';

export async function createAppStore() {
  let stored;
  try {
    stored = await loadBrowserState();
  } catch {
    stored = app(undefined, storageUnavailable());
  }
  const store = configureStore({
    reducer: { app },
    preloadedState: stored ? { app: stored } : undefined,
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(
      ({ getState, dispatch }) => (next) => (action) => {
        const previous = getState().app;
        const result = next(action);
        const current = getState().app;
        if (current !== previous && !storageUnavailable.match(action)) {
          const { accounts, userId, workspaces } = current;
          try {
            writeBrowserState({ accounts, userId, workspaces });
          } catch {
            dispatch(storageUnavailable());
          }
        }
        return result;
      }
    ),
  });

  return store;
}
