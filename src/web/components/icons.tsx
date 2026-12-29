/* Icone dei comandi, dei passi e del benvenuto. Sono decorative: il significato è nel testo accanto. */
const PATHS = {
  dashboard: 'M4 4h6v7H4zM14 4h6v4h-6zM14 12h6v8h-6zM4 15h6v5H4z',
  download: 'M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14',
  enter: 'M14 4h5v16h-5M4 12h11M11 8l4 4-4 4',
  upload: 'M12 15V4M7.5 8.5 12 4l4.5 4.5M5 20h14',
  restore: 'M5 5v5h5M5.5 10a7 7 0 1 1-.3 4',
  chevron: 'M9 5l7 7-7 7',
  plus: 'M12 5v14M5 12h14',
  edit: 'M4 20l1-4.5L16 4.5 19.5 8 8.5 19zM13.5 7l3.5 3.5',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v5M14 11v5',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 7.6v.2',
  gift: 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-1.5-3.5-5.5-4-5.5-1.8C6.5 6.6 8.5 7 12 7zM12 7c1.5-3.5 5.5-4 5.5-1.8C17.5 6.6 15.5 7 12 7z',
  cookie:
    'M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5M8.5 8.5v.01M16 15.5v.01M12 12v.01M11 17v.01M7 14v.01',
  unseen: 'M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM4 4l16 16',
  lock: 'M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3M12 15v1.5',
  install: 'M7 3h10v18H7zM12 6.5v6M9.5 10 12 12.5l2.5-2.5M11 18h2',
  heart: 'M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z',
  // Passi del piano
  idea: 'M9 17h6M10 20.5h4M9 17c0-2.2-3-3.6-3-7.2a6 6 0 0 1 12 0c0 3.6-3 5-3 7.2',
  market:
    'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.4a3.5 3.5 0 0 1 0 6.2M18 14.6c2.1.9 3.5 2.8 3.5 5.4',
  assets: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
  opportunities: 'M3.5 17 9.5 11l4 4 7-8M15 7h5.5v5.5',
  risks: 'M12 4 2.8 20h18.4zM12 10v4.5M12 17.2v.1',
  economics: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.6a4.5 4.5 0 1 0 0 6.8M7 11h5.5M7 13.5h5.5',
  scenarios: 'M3 12h5M8 12c5 0 5-7 10-7h3M8 12h13M8 12c5 0 5 7 10 7h3',
  decisions: 'M12 3v18M12 5h6l2.5 2.5L18 10h-6M12 11.5H6L3.5 14 6 16.5h6',
  validation: 'M8 5H5v16h14V5h-3M8 3h8v4H8zM8.5 14l2.5 2.5 4.5-5',
  summary: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  advisor: 'M11 4l1.9 5.1L18 11l-5.1 1.9L11 18l-1.9-5.1L4 11l5.1-1.9zM18.5 16v5M16 18.5h5',
};

export type IconName = keyof typeof PATHS;

export const Icon = ({ name, className }: { name: IconName; className?: string }) => (
  <svg className={className ? `icon ${className}` : 'icon'} viewBox="0 0 24 24" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
);
