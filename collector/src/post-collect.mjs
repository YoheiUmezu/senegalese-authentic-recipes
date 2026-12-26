#!/usr/bin/env node
// After collection: remind the operator to stop the VPN container and verify the egress is the host's own again.
// The country alone cannot tell "tunnel up" from "tunnel down": the check compares the public IP with HOST_PUBLIC_IP
// (taken before the tunnel was started). Neither IP is ever printed. It does NOT change host networking unless --disconnect is passed
// explicitly (then it runs `nordvpn disconnect`).
//
//   HOST_PUBLIC_IP=... node collector/src/post-collect.mjs [--disconnect] [--no-network]
import { parseArgs } from 'node:util';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { normalizeIp, HOST_IP_ENV } from './vpn-check.mjs';

const VPN_ORG_HINT = /nord|m247|packethub|datacamp|tefincom|vpn|proxy|hosting/i;

/** Pure. `egressIp` / `hostIp` are compared in memory only; the returned problems never contain an IP. */
export function assess({ ip, org }, hostIp) {
  const problems = [];
  const egress = normalizeIp(ip);
  const host = normalizeIp(hostIp);
  if (host && egress && egress !== host) problems.push(`egress IP still differs from the host's public IP (${HOST_IP_ENV}): the VPN tunnel is probably still up`);
  if (org && VPN_ORG_HINT.test(org)) problems.push(`network owner looks like a VPN/hosting provider (${org})`);
  return problems;
}

function run(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', timeout: 20000 });
  return r.error ? { missing: true } : { out: `${r.stdout}${r.stderr}`.trim(), status: r.status };
}

export async function main(argv = process.argv.slice(2), io = { log: console.log, err: console.error }, env = process.env) {
  const { values: o } = parseArgs({ args: argv, options: { disconnect: { type: 'boolean', default: false }, 'no-network': { type: 'boolean', default: false } } });
  io.log('== Post-collection checklist ==');
  io.log(' 1. Stop the collector containers:     docker compose -f collector/docker-compose.yml --profile gluetun down');
  io.log(' 2. Host mode only — disconnect NordVPN: nordvpn disconnect      (or use the NordVPN app)');
  io.log(' 3. gluetun mode: `down` is enough; the host VPN was never touched.');
  io.log(' 4. Confirm Tailscale is still healthy: tailscale status');
  io.log(' 5. Re-run this script until it reports the host\'s own egress.');
  if (o.disconnect) {
    io.log('\n--disconnect given: running `nordvpn disconnect` …');
    const r = run('nordvpn', ['disconnect']);
    io.log(r.missing ? '  nordvpn CLI not found; disconnect manually.' : `  ${r.out}`);
  }
  const nv = run('nordvpn', ['status']);
  if (!nv.missing) io.log(`\nnordvpn status: ${nv.out.split('\n').slice(0, 4).join(' | ')}`);
  const ts = run('tailscale', ['status', '--peers=false']);
  if (!ts.missing) io.log(`tailscale: ${ts.out.split('\n')[0]}`);
  if (o['no-network']) { io.log('\n(--no-network) skipping public IP lookup.'); return 0; }
  if (!normalizeIp(env[HOST_IP_ENV])) { io.err(`\n✖ ${HOST_IP_ENV} is not set: cannot tell whether the tunnel is still up. Set it (the host's own public IP) and re-run.`); return 1; }
  let info = {};
  try {
    const res = await fetch('https://ipinfo.io/json', { signal: AbortSignal.timeout(8000), headers: { accept: 'application/json' } });
    const j = await res.json();
    info = { ip: j.ip, country: j.country, org: j.org };
  } catch { io.err('\n✖ could not determine public egress (no network?). Verify manually.'); return 1; }
  io.log(`\nEgress now: country=${info.country ?? '?'} network="${info.org ?? '?'}"`); // IP intentionally not printed
  const problems = assess(info, env[HOST_IP_ENV]);
  if (problems.length) { io.err('✖ VPN appears to be STILL ACTIVE:'); problems.forEach((p) => io.err(`   - ${p}`)); io.err('  Disconnect NordVPN, then re-run this check.'); return 1; }
  io.log('✔ Egress is the host\'s own again (no VPN tunnel).');
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(await main());
