/** All amounts are stored as integer paise. */
export const toPaise = (rupees: number) => Math.round(Number(rupees) * 100);
export const toRupees = (paise: number) => (Number(paise) || 0) / 100;

export function formatINR(paise: number, opts: { decimals?: boolean } = {}) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: opts.decimals ? 2 : 0,
    minimumFractionDigits: opts.decimals ? 2 : 0,
  }).format(toRupees(paise));
}

export function formatNumber(n: number, locale = "en-IN") {
  return new Intl.NumberFormat(locale).format(n || 0);
}
