const paths = {
  board: "M3 4h18v16H3zM9 4v16m6-16v16",
  list: "M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11",
  steps: "M3 6l2 2 3-4m3 2h10M3 16l2 2 3-4m3 2h10",
  search: "M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M16 16l5 5",
  filter: "M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  book: "M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14",
  briefcase: "M3 7h18v13H3zM9 7V4h6v3M3 12q9 4 18 0M12 13v3",
  home: "M3 11 12 3l9 8v10h-6v-7H9v7H3Z",
  star: "m12 3 2.8 5.8 6.5 1-4.7 4.5 1.1 6.5-5.7-3-5.7 3 1.1-6.5-4.7-4.5 6.5-1Z",
  heart: "M12 21 3.7 12A5.5 5.5 0 0 1 12 5a5.5 5.5 0 0 1 8.3 7Z",
  edit: "m4 16 12-12a2.8 2.8 0 0 1 4 4L8 20l-5 1zM14 6l4 4",
  restore: "M4 4v6h6M4 10a8 8 0 1 1 2 8",
  flag: "M5 21V4q4-2 7 0t8 0v10q-4 2-8 0t-7 0",
  sun: "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0",
  upcoming: "M3 4h11M3 10h7M3 16h5m8-5 5 5-5 5m-4-5h9",
  calendar: "M3 7q0-2 2-2h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2ZM7 3v4m10-4v4M3 10h18M8 14h1m3 0h1m3 0h.1M8 17h1m3 0h1",
  chart: "M4 20v-8m6 8V4m6 16V9m5 11H2",
  bell: "M18 9a6 6 0 0 0-12 0c0 5-3 6-3 8h18c0-2-3-3-3-8M10 20q2 3 4 0",
  repeat: "M3 11V9a4 4 0 0 1 4-4h13m-3-3 3 3-3 3m4 5v2a4 4 0 0 1-4 4H4m3 3-3-3 3-3",
  tag: "M3 4v8l9 9 9-9-9-9H4q-1 0-1 1M9 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0",
  archive: "M3 4h18v5H3zM5 9v11h14V9m-9 4h4",
  folder: "M3 6q0-2 2-2h5l2.5 3H19q2 0 2 2v9q0 2-2 2H5q-2 0-2-2Z",
  plus: "M12 5v14M5 12h14",
  close: "M6 6l12 12M6 18 18 6",
  sidebar: "M3 5h18v14H3zM9 5v14",
  menu: "M3 6h18M3 12h18M3 18h18",
  play: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M10 8l6 4-6 4Z",
  device: "M3 4h18v13H3zM8 21h8m-4-4v4",
  info: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v5m0-9v.3",
  check: "m5 12 4 4L19 6",
  right: "m9 6 6 6-6 6",
};

export type IconName = keyof typeof paths;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}
