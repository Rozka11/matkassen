import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

// Stop: kör hela sviten (enhet och integration) när agenten vill avsluta.

const indata = JSON.parse(readFileSync(0, 'utf8').trim());

// Redan tillbakaskickad en gång? Låt agenten stanna.
if (indata.stop_hook_active) process.exit(0);

try {
  execSync('npm test', {
    cwd: process.env.CLAUDE_PROJECT_DIR,
    stdio: 'pipe',
  });
} catch (fel) {
  const rader = `${fel.stdout}${fel.stderr}`.split('\n');
  console.error('Sviten är röd. Rätta koden om koden är fel.');
  console.error('Är ett test fel: ändra det inte, förklara och stanna.');
  console.error(rader.slice(-60).join('\n'));
  process.exit(2);
}
