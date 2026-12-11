import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { sep } from 'node:path';

// PostToolUse för Edit och Write: kör de tester som använder den ändrade filen.
// E2e-testerna är för långsamma för att köras efter varje ändring.

const indata = JSON.parse(readFileSync(0, 'utf8').trim());
const fil = (indata.tool_input?.file_path ?? '').split(sep).join('/');
const kod = /(^|\/)(src|tests\/enhet|tests\/integration)\/.*\.ts$/;
if (!kod.test(fil)) process.exit(0);

try {
  execSync(`npx vitest related "${fil}" --run`, {
    cwd: process.env.CLAUDE_PROJECT_DIR,
    stdio: 'pipe',
  });
} catch (fel) {
  const rader = `${fel.stdout}${fel.stderr}`.split('\n');
  console.error('Berörda tester är röda:');
  console.error(rader.slice(-60).join('\n'));
  process.exit(2);
}
