// Configuration filled in by the user from the manifest `config_schema`.
// Defaults MUST stay consistent with the manifest `default` values.

export const DEFAULT_CONFIG = {
  username: '',
  password: '',
  // Comma-separated NJ Transit station codes, e.g. "NY,NP,TR".
  stations: '',
  // Seconds between two reads. Gladys polls at most once a minute: slower
  // intervals are applied by skipping polls (see createPoller).
  poll_frequency: 300,
};

/** Parse "ny, NP;tr" into ["NY", "NP", "TR"] (unique, upper-case). */
export function parseStations(value) {
  const codes = String(value ?? '')
    .split(/[\s,;]+/)
    .map((code) => code.trim().toUpperCase())
    .filter((code) => /^[A-Z0-9]{1,4}$/.test(code));
  return [...new Set(codes)];
}

export function normalizeConfig(raw = {}) {
  const frequency = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    username: String(raw.username ?? ''),
    password: String(raw.password ?? ''),
    stations: String(raw.stations ?? ''),
    poll_frequency: Number.isFinite(frequency)
      ? Math.min(3600, Math.max(60, frequency))
      : DEFAULT_CONFIG.poll_frequency,
  };
}
