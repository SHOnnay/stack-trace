// Progress store shared by the roadmap, nav and bug hunt. Storage is injected so it can be tested.
export const KEY = 'st-progress';
const empty = () => ({ checks: {}, scores: {} });

function read(storage) {
  try {
    const v = JSON.parse(storage.getItem(KEY));
    if (!v || typeof v !== 'object' || Array.isArray(v)) return empty();
    return { checks: v.checks && typeof v.checks === 'object' ? v.checks : {}, scores: v.scores && typeof v.scores === 'object' ? v.scores : {} };
  } catch { return empty(); }
}

// counts: { L0: itemCount, L1: itemCount, ... } in level order.
export function createProgress(storage, counts = {}) {
  let state = read(storage);
  const save = () => { try { storage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep in memory */ } };
  return {
    get: () => state,
    tick(levelId, idx, on) { (state.checks[levelId] ||= {})[idx] = !!on; save(); },
    setScore(round, ok) { state.scores[round] = !!ok; save(); },
    level() {
      const ids = Object.keys(counts);
      for (let i = 0; i < ids.length; i++) {
        const c = state.checks[ids[i]] || {};
        for (let j = 0; j < counts[ids[i]]; j++) if (!c[j]) return i;
      }
      return ids.length ? ids.length - 1 : 0;
    },
  };
}
