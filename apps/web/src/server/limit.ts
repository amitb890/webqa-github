// A small concurrency limiter: at most `n` jobs run at once, the rest wait in order.
export type Limiter = <T>(job: () => Promise<T>) => Promise<T>;

export function createLimiter(n: number): Limiter & { active: () => number; waiting: () => number } {
  let active = 0;
  const queue: (() => void)[] = [];
  const next = () => { if (active < n && queue.length) { active++; queue.shift()!(); } };
  const limit = (<T,>(job: () => Promise<T>) => new Promise<T>((resolve, reject) => {
    queue.push(() => job().then(resolve, reject).finally(() => { active--; next(); }));
    next();
  })) as Limiter & { active: () => number; waiting: () => number };
  limit.active = () => active;
  limit.waiting = () => queue.length;
  return limit;
}
