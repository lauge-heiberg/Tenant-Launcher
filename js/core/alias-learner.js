'use strict';
/* Ranking inputs from learned searches. */

/* ---------- search/aliasLearner (ranking inputs) ---------- */

// Usage (log-scaled, capped) softened by recency (half-life of roughly six weeks).
function aliasBoost(uses, lastUsed, now) {
  const usage = Math.min(500, 130 * Math.log2(1 + uses));
  const age = Math.max(0, (now - lastUsed) / DAY_MS);
  return usage * (0.6 + 0.4 * Math.exp(-age / 60));
}
