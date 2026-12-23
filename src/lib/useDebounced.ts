import { useEffect, useState } from 'react';

/** 값이 `ms` 동안 바뀌지 않으면 그 값을 돌려준다. */
export function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}
