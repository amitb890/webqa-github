// Runs once when a server process starts: picks up tests that were waiting when the server last stopped.
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { startRunner } = await import('./server/runner');
  startRunner();
}
