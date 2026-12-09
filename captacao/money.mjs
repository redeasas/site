export function sumCents(values) {
  return values.reduce((total, value) => {
    const [whole, fraction = ""] = String(value).split(".");
    return total + BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  }, 0n);
}

export function formatBrl(cents) {
  const whole = new Intl.NumberFormat("pt-BR").format(cents / 100n);
  return "R$ " + whole + "," + String(cents % 100n).padStart(2, "0");
}
