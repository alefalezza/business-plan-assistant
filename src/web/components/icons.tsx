/* Icone dei comandi e del benvenuto. Sono decorative: il significato è nel testo accanto. */
const PATHS = {
  dashboard: 'M4 4h6v7H4zM14 4h6v4h-6zM14 12h6v8h-6zM4 15h6v5H4z',
  download: 'M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14',
  enter: 'M14 4h5v16h-5M4 12h11M11 8l4 4-4 4',
  upload: 'M12 15V4M7.5 8.5 12 4l4.5 4.5M5 20h14',
  restore: 'M5 5v5h5M5.5 10a7 7 0 1 1-.3 4',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v5M14 11v5',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 7.6v.2',
  gift: 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-1.5-3.5-5.5-4-5.5-1.8C6.5 6.6 8.5 7 12 7zM12 7c1.5-3.5 5.5-4 5.5-1.8C17.5 6.6 15.5 7 12 7z',
  cookie:
    'M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5M8.5 8.5v.01M16 15.5v.01M12 12v.01M11 17v.01M7 14v.01',
  unseen: 'M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM4 4l16 16',
  lock: 'M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3M12 15v1.5',
  install: 'M7 3h10v18H7zM12 6.5v6M9.5 10 12 12.5l2.5-2.5M11 18h2',
  heart: 'M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z',
  advisor: 'M11 4l1.9 5.1L18 11l-5.1 1.9L11 18l-1.9-5.1L4 11l5.1-1.9zM18.5 16v5M16 18.5h5',
};

export type IconName = keyof typeof PATHS;

export const Icon = ({ name }: { name: IconName }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
);
