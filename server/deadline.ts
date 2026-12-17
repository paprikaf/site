// Stop waiting even when an underlying operation (e.g. DNS lookup) cannot
// be cancelled. Pass the same signal to any operation that supports it.
export async function withinDeadline<T>(
  signal: AbortSignal,
  run: () => Promise<T>
): Promise<T> {
  signal.throwIfAborted();
  const pending = run();
  return new Promise<T>((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted) abort();
    pending
      .then(resolve, reject)
      .finally(() => signal.removeEventListener('abort', abort));
  });
}
