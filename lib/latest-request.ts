/** Every new request invalidates callbacks belonging to older requests. */
export function createLatestRequest() {
  let generation = 0;
  return {
    begin() {
      const current = ++generation;
      return () => current === generation;
    },
    cancel() { generation += 1; },
  };
}
