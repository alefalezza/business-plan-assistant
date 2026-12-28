import project from '../../package.json' with { type: 'json' };

/** Da «nome-del-pacchetto», con o senza «@gruppo/», a «Nome Del Pacchetto». */
export const toDisplayName = (packageName: string) =>
  packageName
    .replace(/^@[^/]*\//, '')
    .split(/[-_.]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

/** Nome mostrato in testata, titolo della scheda e app installata: viene da `name` in package.json. */
export const APP_NAME = toDisplayName(project.name);
