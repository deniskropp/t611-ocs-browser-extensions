export type ContrastRow = {
  token: string;
  host: "light" | "dark";
  background: string;
  ratio: number;
  pass: boolean;
};

function relLum(hex: string): number {
  const raw = hex.replace("#", "");
  const channels = [0, 2, 4].map((index) => {
    const value = Number.parseInt(raw.slice(index, index + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

export function contrast(a: string, b: string): number {
  const lighter = Math.max(relLum(a), relLum(b));
  const darker = Math.min(relLum(a), relLum(b));
  return (lighter + 0.05) / (darker + 0.05);
}

export const LIGHT_TOKENS = [
  "#1a7f37",
  "#9a6700",
  "#0969da",
  "#1b7c83",
  "#8250df",
  "#bf3989",
  "#0550ae",
  "#cf222e",
  "#bc4c00",
  "#656d76",
];

export const DARK_TOKENS = [
  "#3fb950",
  "#e3b341",
  "#58a6ff",
  "#39c5cf",
  "#d2a8ff",
  "#f778ba",
  "#79c0ff",
  "#ff7b72",
  "#ffa657",
  "#8b949e",
];

export function contrastTable(): ContrastRow[] {
  const rows: ContrastRow[] = [];
  for (const token of LIGHT_TOKENS) {
    for (const background of ["#ffffff", "#f7f7f8"]) {
      const ratio = contrast(token, background);
      rows.push({ token, host: "light", background, ratio, pass: ratio >= 4.5 });
    }
  }
  for (const token of DARK_TOKENS) {
    const ratio = contrast(token, "#0e1116");
    rows.push({ token, host: "dark", background: "#0e1116", ratio, pass: ratio >= 4.5 });
  }
  return rows;
}
