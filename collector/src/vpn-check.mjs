#!/usr/bin/env node
// VPN gate. BEFORE any request to a seed host, two conditions must BOTH hold, otherwise the run aborts (non-zero) and not a single request is made:
//
//   1. the public egress country is Cyprus (CY) — the nearest Levant exit with consistent geolocation (Lebanon exits are not; see docs/vpn-exit.md);
//   2. the egress goes through the VPN tunnel: the public IP is DIFFERENT from the host's own public IP.
//
// A country check alone still cannot tell a tunnel that is up from traffic leaking around it (a split tunnel,
// a stale route, a geolocation database that disagrees). The host's public IP is therefore supplied at run time
// through the environment variable HOST_PUBLIC_IP (e.g.  HOST_PUBLIC_IP="$(curl -s https://ipinfo.io/ip)"  taken BEFORE the tunnel is up).
// HOST_PUBLIC_IP unset / empty / not an IP address → abort. The value is only compared in memory: it is never written to a file or a log,
// and the egress IP is never printed either (only the country code and pass/fail).
//
//   HOST_PUBLIC_IP=... node collector/src/vpn-check.mjs [--expect CY] [--endpoint URL ...]
//   node collector/src/vpn-check.mjs --skip-vpn --dry-run      (ONLY allowed together with --dry-run)
//
// Exit codes: 0 verified · 1 not CY / not via the tunnel / unverifiable / endpoints disagree / HOST_PUBLIC_IP missing · 2 refused (bad usage, e.g. --skip-vpn without --dry-run)
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';

export const EXPECT_COUNTRY = 'CY';
export const HOST_IP_ENV = 'HOST_PUBLIC_IP';
// Endpoints that answer with both the public IP and the country code.
export const DEFAULT_ENDPOINTS = ['https://ipinfo.io/json', 'https://ipwho.is/', 'https://ipapi.co/json/'];

const IPV4 = /^\d{1,3}(?:\.\d{1,3}){3}$/;
const IPV6 = /^[0-9a-f:]+$/i;
/** Canonical form for comparison, or null when the text is not an IP address. */
export function normalizeIp(v) {
  const t = String(v ?? '').trim().toLowerCase();
  if (IPV4.test(t) && t.split('.').every((n) => Number(n) <= 255)) return t.split('.').map(Number).join('.');
  if (t.includes(':') && IPV6.test(t)) return t;
  return null;
}

/** Parse one geolocation answer → { country, ip } (either may be null). Accepts JSON (ipinfo / ipwho.is / ipapi) or a bare 2-letter country. */
export function parseGeo(body) {
  const t = String(body ?? '').trim();
  if (/^[A-Za-z]{2}$/.test(t)) return { country: t.toUpperCase(), ip: null };
  try {
    const j = JSON.parse(t);
    const c = j.country ?? j.country_code ?? j.country_iso ?? j.countryCode;
    return {
      country: typeof c === 'string' && /^[A-Za-z]{2}$/.test(c.trim()) ? c.trim().toUpperCase() : null,
      ip: normalizeIp(j.ip ?? j.query ?? null),
    };
  } catch { return { country: null, ip: null }; }
}

export async function lookupGeo(endpoints, { fetchImpl = fetch, timeoutMs = 8000 } = {}) {
  const results = [];
  for (const url of endpoints) {
    try {
      const res = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs), headers: { 'user-agent': 'curl/8', accept: 'application/json,text/plain' } });
      if (!res.ok) { results.push({ url, error: `HTTP ${res.status}` }); continue; }
      const g = parseGeo(await res.text());
      results.push(g.country ? { url, country: g.country, ip: g.ip } : { url, error: 'unparseable response' });
    } catch (e) {
      results.push({ url, error: e?.name === 'TimeoutError' ? 'timeout' : 'unreachable' });
    }
  }
  return results;
}

/**
 * Pure decision logic (testable).
 * ok only if: HOST_PUBLIC_IP is a valid IP, ≥1 endpoint answered, every answered country equals `expect` (CY),
 * at least one endpoint reported the egress IP, all reported IPs agree, and that IP differs from the host's public IP.
 * Reasons never contain an IP address.
 */
export function decide(results, { expect = EXPECT_COUNTRY, hostIp } = {}) {
  const host = normalizeIp(hostIp);
  if (!String(hostIp ?? '').trim()) return { ok: false, reason: `${HOST_IP_ENV} is not set — the host's own public IP is required to prove the traffic goes through the VPN tunnel` };
  if (!host) return { ok: false, reason: `${HOST_IP_ENV} is not a valid IP address` };
  const answered = results.filter((r) => r.country);
  if (!answered.length) return { ok: false, reason: 'no geolocation endpoint answered — cannot verify VPN' };
  const countries = [...new Set(answered.map((r) => r.country))];
  if (countries.length > 1) return { ok: false, reason: `endpoints disagree on the country (${countries.join(' / ')})`, countries };
  if (countries[0] !== expect) return { ok: false, reason: `egress country is ${countries[0]}, expected ${expect} — connect NordVPN to a Cyprus server`, countries };
  const ips = [...new Set(answered.map((r) => normalizeIp(r.ip)).filter(Boolean))];
  if (!ips.length) return { ok: false, reason: 'no endpoint reported the egress IP — cannot prove the traffic goes through the tunnel', countries };
  if (ips.length > 1) return { ok: false, reason: 'endpoints disagree on the egress IP', countries };
  if (ips[0] === host) return { ok: false, reason: `egress IP equals the host's public IP (${HOST_IP_ENV}) — the traffic is NOT going through the VPN tunnel`, countries };
  return { ok: true, countries, answered: answered.length };
}

export async function main(argv = process.argv.slice(2), env = process.env, io = { log: console.log, err: console.error }, fetchImpl = fetch) {
  const { values: o } = parseArgs({ args: argv, options: {
    expect: { type: 'string', default: EXPECT_COUNTRY },
    endpoint: { type: 'string', multiple: true },
    'skip-vpn': { type: 'boolean', default: false },
    'dry-run': { type: 'boolean', default: false },
  } });
  if (o['skip-vpn']) {
    if (!o['dry-run']) { io.err('REFUSED: --skip-vpn is only permitted together with --dry-run (offline fixtures). Real collection requires a verified CY exit through the VPN tunnel.'); return 2; }
    io.log('VPN check SKIPPED (dry-run against local fixtures; no network traffic).');
    return 0;
  }
  // Fail before touching the network at all when the host IP is unknown.
  if (!normalizeIp(env[HOST_IP_ENV])) {
    io.err(`✖ VPN check FAILED: ${decide([], { hostIp: env[HOST_IP_ENV] }).reason}`);
    io.err('  Aborting: no scraping will be performed.');
    return 1;
  }
  const endpoints = o.endpoint?.length ? o.endpoint : env.VPN_CHECK_ENDPOINTS ? env.VPN_CHECK_ENDPOINTS.split(',').map((s) => s.trim()).filter(Boolean) : DEFAULT_ENDPOINTS;
  const results = await lookupGeo(endpoints, { fetchImpl });
  const d = decide(results, { expect: o.expect.toUpperCase(), hostIp: env[HOST_IP_ENV] });
  for (const r of results) io.log(`  ${new URL(r.url).host}: ${r.country ?? `(${r.error})`}`); // country only — never the IP
  if (!d.ok) { io.err(`✖ VPN check FAILED: ${d.reason}`); io.err('  Aborting: no scraping will be performed.'); return 1; }
  io.log(`✔ VPN check passed: egress country ${o.expect.toUpperCase()}, via the tunnel (differs from the host's public IP); ${d.answered} endpoint(s) agree`);
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(await main());
