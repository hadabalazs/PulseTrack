/** Keep digits and at most one decimal point, so "1.2.3" cannot be entered. */
export function cleanMoney(value) {
  const [whole, ...rest] = String(value ?? "").replace(/[^\d.]/g, "").split(".");
  return rest.length ? `${whole}.${rest.join("")}` : whole;
}
