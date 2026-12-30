import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';

test('the frontend has no client for, or call to, the removed payout endpoints', async () => {
  const root = new URL('../src/', import.meta.url);
  const files = (await readdir(root, { recursive: true })).filter((name) => /\.(jsx?|css)$/.test(name));
  assert.ok(files.length > 50);
  for (const name of files) {
    const source = await readFile(new URL(name.replaceAll('\\', '/'), root), 'utf8');
    assert.doesNotMatch(source, /doctorBalances|doctorSettlements|settleDoctor|doctors\/balances|doctors\/settlements|\/settle\b|doctor-ip/i, name);
  }
});
