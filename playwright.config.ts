import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { defineConfig } from '@playwright/test';

/** Chrome del computer: quello installato nel modo abituale oppure, su Linux, quello di Flatpak. */
const localChrome = () => {
  const flatpak = ['/var/lib/flatpak', `${homedir()}/.local/share/flatpak`].some((folder) =>
    existsSync(`${folder}/exports/bin/com.google.Chrome`),
  );
  if (!flatpak || existsSync('/opt/google/chrome/chrome')) return { channel: 'chrome' };
  const executablePath = fileURLToPath(new URL('./test/e2e/chrome-flatpak.sh', import.meta.url));
  return { launchOptions: { executablePath } };
};

/*
 * La lingua del browser decide come si legge la virgola nei campi numerici, e l'app è in italiano:
 * in CI il sistema è in inglese.
 */
const ITALIAN = { ...process.env, LANG: 'it_IT.UTF-8', LANGUAGE: 'it' } as Record<string, string>;

export default defineConfig({
  testDir: 'test/e2e',
  fullyParallel: true,
  timeout: 20_000,
  forbidOnly: !!process.env.CI,
  use: {
    viewport: { width: 1300, height: 900 },
    trace: 'retain-on-failure',
    // Solo offline.spec.ts prova la copia dei file per l'uso senza rete.
    serviceWorkers: 'block',
    // In CI si usa il browser installato da Playwright.
    ...(process.env.CI ? { launchOptions: { env: ITALIAN } } : localChrome()),
  },
});
