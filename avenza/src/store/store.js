import { configureStore } from '@reduxjs/toolkit';
import app, { storageUnavailable } from './appSlice.js';
import { loadGuestState, writeGuestState } from '../services/guestStorage.js';

export function createAppStore() {
  let guest = { draft: null, showDemo: false };
  try {
    guest = loadGuestState();
  } catch {
    // Storage can be blocked in private windows; the app still works for this visit.
  }

  const store = configureStore({
    reducer: { app },
    preloadedState: { app: { ...app(undefined, { type: '@@INIT' }), guest } },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(
      ({ getState, dispatch }) => (next) => (action) => {
        const before = getState().app.guest;
        const result = next(action);
        const after = getState().app.guest;
        if (after !== before) {
          try {
            writeGuestState(after);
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
