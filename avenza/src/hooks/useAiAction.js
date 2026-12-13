import { useCallback, useEffect, useRef, useState } from 'react';

export default function useAiAction(actionFn) {
  const [state, setState] = useState({ data: null, loading: false, error: '' });
  const abortRef = useRef(null);
  const requestIdRef = useRef(0);
  const lastArgsRef = useRef(null);

  useEffect(() => () => {
    abortRef.current?.abort();
  }, []);

  const run = useCallback(async (...args) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    lastArgsRef.current = args;
    const reqId = ++requestIdRef.current;

    setState((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      const result = await actionFn(...args, controller.signal);
      if (requestIdRef.current !== reqId || controller.signal.aborted) return null;
      setState({ data: result, loading: false, error: '' });
      return result;
    } catch (err) {
      if (err?.name === 'AbortError' || requestIdRef.current !== reqId) return null;
      setState((prev) => ({
        ...prev,
        loading: false,
        error: err?.message || 'AI guidance could not be generated right now.',
      }));
      return null;
    }
  }, [actionFn]);

  const retry = useCallback(() => {
    if (!lastArgsRef.current) return Promise.resolve(null);
    return run(...lastArgsRef.current);
  }, [run]);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    requestIdRef.current += 1;
    setState({ data: null, loading: false, error: '' });
  }, []);

  return {
    data: state.data,
    loading: state.loading,
    error: state.error,
    run,
    retry,
    reset,
  };
}
