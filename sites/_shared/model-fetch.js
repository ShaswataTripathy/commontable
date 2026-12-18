// One model request, tried again when the connection drops or the provider is briefly busy.
// It retries only before any answer is read, so nothing is ever answered twice. A stop by the
// visitor and errors such as a refused key are passed on at once.
const BUSY = new Set([429, 502, 503, 504]);
export const WAITS = [800, 2500];

const pause = (ms, signal) => new Promise((resolve, reject) => {
  const stop = () => { clearTimeout(timer); reject(signal.reason); };
  const timer = setTimeout(() => { signal?.removeEventListener("abort", stop); resolve(); }, ms);
  signal?.addEventListener("abort", stop, { once: true });
});

export async function modelFetch(url, options, waits = WAITS) {
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(url, options);
      if (i >= waits.length || !BUSY.has(res.status)) return res;
      await res.body?.cancel().catch(() => {});
    } catch (error) {
      if (i >= waits.length || options?.signal?.aborted || error?.name === "AbortError") throw error;
    }
    options?.signal?.throwIfAborted();
    await pause(waits[i], options?.signal);
  }
}
