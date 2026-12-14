import localFont from "next/font/local";

/** Self-hosted variable fonts (OFL licensed) — no runtime calls to Google. */
export const inter = localFont({
  src: "../../public/fonts/inter-latin-wght-normal.woff2",
  variable: "--nf-inter",
  weight: "100 900",
  display: "swap",
});

export const fraunces = localFont({
  src: "../../public/fonts/fraunces-latin-wght-normal.woff2",
  variable: "--nf-fraunces",
  weight: "100 900",
  display: "swap",
});

export const notoSansDeva = localFont({
  src: "../../public/fonts/noto-sans-devanagari-devanagari-wght-normal.woff2",
  variable: "--nf-deva",
  weight: "100 900",
  display: "swap",
});

export const notoSerifDeva = localFont({
  src: "../../public/fonts/noto-serif-devanagari-devanagari-wght-normal.woff2",
  variable: "--nf-deva-serif",
  weight: "100 900",
  display: "swap",
});

export const fontVars = [inter.variable, fraunces.variable, notoSansDeva.variable, notoSerifDeva.variable].join(" ");
