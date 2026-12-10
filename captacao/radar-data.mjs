export function officialUrl(value) {
  let url;
  try { url = new URL(value); } catch { throw new Error("Informe um endereço HTTPS válido."); }
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error("Informe um endereço HTTPS sem credenciais.");
  }
  url.hash = "";
  return url.href;
}

export function filterRows(rows, area, deadline, today) {
  return rows.filter(row => (!area || row.area === area)
    && (!deadline || (deadline === "past" ? row.deadline < today : row.deadline >= today)))
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
}
