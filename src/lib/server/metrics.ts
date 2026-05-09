/**
 * Returns a stop function that reports elapsed milliseconds when called.
 *
 * Usage:
 *   const stop = startTimer();
 *   await doWork();
 *   const ms = stop(); // elapsed time in ms
 */
export function startTimer(): () => number {
	const start = Date.now();
	return () => Date.now() - start;
}
