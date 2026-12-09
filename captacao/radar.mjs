import { officialUrl, filterRows } from "./radar-data.mjs";

const get = id => document.getElementById(id);
const areas = ["Educação", "Esporte", "Cultura", "Tecnologia", "Assistência social", "Infraestrutura", "Outra"];
const key = "asas-radar-preview-v1";
if (["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) {
  try { start(); } catch { get("notice").textContent = "Não foi possível abrir os dados locais do Radar."; }
}

function start() {
  let data = JSON.parse(localStorage.getItem(key) ?? '{"sources":[],"opportunities":[]}');
  const save = (list, row) => {
    const next = { ...data, [list]: [...data[list], row] };
    localStorage.setItem(key, JSON.stringify(next));
    data = next;
  };
  const options = (select, entries) => select.replaceChildren(...entries.map(([value, label]) => new Option(label, value)));
  const areaOptions = areas.map(area => [area, area]);
  options(get("opportunity").elements.area, [["", "Selecione"], ...areaOptions]);
  options(get("area"), [["", "Todas"], ...areaOptions]);
  function show(id, rows, details) {
    get(id).replaceChildren(...(rows.length ? rows.map(row => {
      const card = document.createElement("div");
      card.className = "project";
      const link = document.createElement("a");
      link.href = officialUrl(row.url);
      link.textContent = row.name;
      const meta = document.createElement("p");
      meta.textContent = details(row);
      card.append(link, meta);
      return card;
    }) : ["Nenhum registro encontrado."]));
  }
  function render() {
    const selected = get("opportunity").elements.source;
    const previous = selected.value;
    options(selected, [["", "Selecione uma fonte cadastrada"], ...data.sources.map(row => [row.url, row.name])]);
    selected.value = data.sources.some(row => row.url === previous) ? previous : "";
    show("sources", data.sources, () => "Acompanhamento manual");
    const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date());
    const rows = filterRows(data.opportunities, get("area").value, get("deadline").value, today);
    show("opportunities", rows, row => {
      const source = data.sources.find(item => item.url === row.source)?.name ?? "Fonte não localizada";
      return [row.area, row.deadline.split("-").reverse().join("/"), source, "Pendente de verificação"].join(" · ");
    });
  }
  for (const [id, list] of [["source", "sources"], ["opportunity", "opportunities"]]) {
    get(id).addEventListener("submit", event => {
      event.preventDefault();
      const form = event.currentTarget;
      try {
        const row = Object.fromEntries(new FormData(form));
        row.name = row.name.trim();
        if (!row.name) throw new Error("Informe o nome.");
        row.url = officialUrl(row.url);
        if (data[list].some(item => item.url === row.url)) throw new Error("Este endereço já foi cadastrado.");
        if (id === "opportunity" && (!areas.includes(row.area) || !data.sources.some(item => item.url === row.source))) {
          throw new Error("Selecione uma área e uma fonte cadastrada.");
        }
        save(list, row);
        form.reset();
        render();
        get("notice").textContent = "Registro salvo neste navegador.";
      } catch (error) { get("notice").textContent = error.message; }
    });
  }
  for (const id of ["area", "deadline"]) get(id).addEventListener("change", render);
  render();
  get("radar").hidden = false;
  get("notice").textContent = "";
}
