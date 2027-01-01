const paths = {
  back: "M12 5l-5 5 5 5",
  link: "M8 12l4-4M9 5.5l1.5-1.5a3.5 3.5 0 0 1 5 5L14 10.5M11 14.5 9.5 16a3.5 3.5 0 0 1-5-5L6 9.5",
  quote: "M4 5v10M8 7h8M8 13h6",
  list: "M8 5h8M8 10h8M8 15h8M4 5h.01M4 10h.01M4 15h.01",
  code: "M7 6l-4 4 4 4M13 6l4 4-4 4",
  image: "M3 4h14v12H3zM4 14l4-4 3 3 2-2 3 3",
  table: "M3 4h14v12H3zM3 8h14M10 4v12",
  plus: "M10 4v12M4 10h12",
};

export type IconName = keyof typeof paths;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
