// A round is identified by its originating installation and start time.
// Keep the clock separate from answer timings, which exclude some transitions.
export const rapidKey = (r) => r.writer + ":" + r.start;
export function records(rounds, limit) {
  const list = rounds.filter((r) => r.limit === limit);
  let best = null,
    fastest = null;
  for (const r of list) {
    if (
      !best ||
      r.score > best.score ||
      (r.score === best.score && (r.ms ?? Infinity) < (best.ms ?? Infinity))
    )
      best = r;
    if (
      r.ms != null &&
      (!fastest ||
        r.ms < fastest.ms ||
        (r.ms === fastest.ms && r.score > fastest.score))
    )
      fastest = r;
  }
  return { list, best, fastest };
}

export function combineRounds(left = [], right = []) {
  const byId = new Map();
  for (const r of [...left, ...right]) {
    const key = rapidKey(r),
      previous = byId.get(key);
    if (
      previous &&
      ["limit", "answered", "score", "ms"].some((k) => previous[k] !== r[k])
    )
      throw Error("Conflicting Rapid fire results. Nothing was changed.");
    byId.set(key, r);
  }
  const sorted = [...byId.values()].sort(
    (a, b) => a.start - b.start || (a.writer < b.writer ? -1 : 1),
  );
  if (sorted.length <= 3000) return sorted;
  const keep = new Set(sorted.slice(-3000));
  for (const limit of [120, 180]) {
    const { best, fastest } = records(sorted, limit);
    keep.add(best);
    keep.add(fastest);
  }
  return sorted.filter((r) => keep.has(r));
}

export function saveRapid(db, round, finishedAt) {
  if (
    round?.mode !== "rapid" ||
    !Array.isArray(round.deck) ||
    round.rapidResult
  )
    return false;
  const { limit, deadline, rows } = round;
  const start = deadline - limit * 1000;
  const answered = rows.length;
  if (
    ![120, 180].includes(limit) ||
    !Number.isSafeInteger(start) ||
    start < 0 ||
    answered > 10
  )
    return false;
  if (finishedAt === undefined && answered === 10) {
    // Only a still-saved previous result has a known start and exact set of answers.
    const last = rows.at(-1);
    const matched = db.history.filter(
      (r) =>
        r.mode === "rapid" &&
        r.source === db.writer &&
        r.seed === last.seed &&
        r.at >= start &&
        r.at <= deadline,
    );
    if (matched.length !== 1) return false;
    finishedAt = matched[0].at;
  }
  const run = {
    writer: db.writer,
    start,
    limit,
    answered,
    score: rows.filter((r) => r.ok).length,
    ms:
      answered === 10
        ? Math.max(0, Math.min(limit * 1000, finishedAt - start))
        : null,
  };
  db.rapidRuns = combineRounds(db.rapidRuns, [run]);
  round.rapidResult = run;
  return true;
}
