/**
 * Deterministic case generation and exhaustive search helpers.
 *
 * Every function here returns items in a fixed order so a case index always
 * means the same case, run after run.
 */

/** All subsets of `items` of size exactly `k`, in lexicographic index order. */
export function combinations<T>(items: readonly T[], k: number): T[][] {
  const out: T[][] = [];
  const n = items.length;
  if (k > n || k < 0) return out;
  const idx: number[] = [];
  const walk = (start: number): void => {
    if (idx.length === k) {
      out.push(idx.map((i) => items[i] as T));
      return;
    }
    for (let i = start; i < n; i++) {
      idx.push(i);
      walk(i + 1);
      idx.pop();
    }
  };
  walk(0);
  return out;
}

/** All subsets of size `min`..`max`, smaller sizes first. */
export function combinationsRange<T>(items: readonly T[], min: number, max: number): T[][] {
  const out: T[][] = [];
  for (let k = min; k <= max; k++) out.push(...combinations(items, k));
  return out;
}

/**
 * All multisets (repeats allowed, order within the group irrelevant) of size
 * exactly `k`, in lexicographic index order.
 */
export function multisets<T>(items: readonly T[], k: number): T[][] {
  const out: T[][] = [];
  const n = items.length;
  if (k < 0 || n === 0) return out;
  const idx: number[] = [];
  const walk = (start: number): void => {
    if (idx.length === k) {
      out.push(idx.map((i) => items[i] as T));
      return;
    }
    // `i` may repeat the previous pick, which is what makes it a multiset.
    for (let i = start; i < n; i++) {
      idx.push(i);
      walk(i);
      idx.pop();
    }
  };
  walk(0);
  return out;
}

/** All multisets of size `min`..`max`, smaller sizes first. */
export function multisetsRange<T>(items: readonly T[], min: number, max: number): T[][] {
  const out: T[][] = [];
  for (let k = min; k <= max; k++) out.push(...multisets(items, k));
  return out;
}

/** Every ordering of `items`, in a fixed order. */
export function permutations<T>(items: readonly T[]): T[][] {
  if (items.length === 0) return [[]];
  const out: T[][] = [];
  const used = new Array<boolean>(items.length).fill(false);
  const cur: T[] = [];
  const walk = (): void => {
    if (cur.length === items.length) {
      out.push([...cur]);
      return;
    }
    for (let i = 0; i < items.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      cur.push(items[i] as T);
      walk();
      cur.pop();
      used[i] = false;
    }
  };
  walk();
  return out;
}

/**
 * Every ordered arrangement of `k` distinct items drawn from `items`
 * — i.e. P(n, k). Used where a case *is* an arrival order.
 */
export function arrangements<T>(items: readonly T[], k: number): T[][] {
  const out: T[][] = [];
  for (const combo of combinations(items, k)) out.push(...permutations(combo));
  return out;
}

/** All arrangements of size `min`..`max`, smaller sizes first. */
export function arrangementsRange<T>(items: readonly T[], min: number, max: number): T[][] {
  const out: T[][] = [];
  for (let k = min; k <= max; k++) out.push(...arrangements(items, k));
  return out;
}

/** Every subset of `items`, as index masks 0..2^n−1. Used by brute force. */
export function subsets<T>(items: readonly T[]): T[][] {
  const n = items.length;
  const out: T[][] = [];
  for (let mask = 0; mask < 1 << n; mask++) {
    const pick: T[] = [];
    for (let i = 0; i < n; i++) if (mask & (1 << i)) pick.push(items[i] as T);
    out.push(pick);
  }
  return out;
}
