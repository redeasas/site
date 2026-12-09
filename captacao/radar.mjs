import { officialUrl, filterRows } from "./radar-data.mjs";

const get = id => document.getElementById(id);
const areas = ["Educação", "Esporte", "Cultura", "Tecnologia", "Assistência social", "Infraestrutura", "Outra"];
const key = "asas-radar-preview-v1";
if (get("radar") && ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) {
  try { start(); } catch { get("notice").textContent = "Não foi possível abrir os dados locais do Radar."; }
}

export async function mountSharedRadar(container, request, writer) {
  const response = await fetch("./radar.html");
  if (!response.ok) throw new Error("Não foi possível carregar o Radar.");
  const template = new DOMParser().parseFromString(await response.text(), "text/html");
  const notice = template.getElementById("notice");
  notice.textContent = "";
  container.replaceChildren(notice, template.getElementById("radar"));
  get("radar-mode").textContent = "Radar compartilhado · Acompanhamento manual";
  async function load(table) {
    const rows = [];
    for (let offset = 0; ; offset += 100) {
      const page = await request("/rest/v1/asas_radar_" + table + "?select=*&order=url&limit=100&offset=" + offset);
      rows.push(...page);
      if (page.length < 100) return rows;
    }
  }
  const [sources, opportunities] = await Promise.all([load("sources"), load("opportunities")]);
  start({ sources, opportunities }, writer, (list, row) =>
    request("/rest/v1/asas_radar_" + list, { method: "POST", body: row, headers: { Prefer: "return=minimal" } }));
}

function start(initialData, writer = true, persist) {
  let data = initialData ?? JSON.parse(localStorage.getItem(key) ?? '{"sources":[],"opportunities":[]}');
  const save = async (list, row) => {
    const next = { ...data, [list]: [...data[list], row] };
    if (persist) {
      await persist(list, row);
      data = { ...data, [list]: [...data[list], row] };
    } else {
      localStorage.setItem(key, JSON.stringify(next));
      data = next;
    }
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
    get(id).hidden = !writer;
    get(id).addEventListener("submit", async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const button = form.querySelector("button");
      if (!writer || button.disabled) return;
      button.disabled = true;
      try {
        const row = Object.fromEntries(new FormData(form));
        row.name = row.name.trim();
        if (!row.name) throw new Error("Informe o nome.");
        row.url = officialUrl(row.url);
        if (data[list].some(item => item.url === row.url)) throw new Error("Este endereço já foi cadastrado.");
        if (id === "opportunity" && (!areas.includes(row.area) || !data.sources.some(item => item.url === row.source))) {
          throw new Error("Selecione uma área e uma fonte cadastrada.");
        }
        await save(list, row);
        form.reset();
        render();
        get("notice").textContent = persist ? "Registro salvo no Radar compartilhado." : "Registro salvo neste navegador.";
      } catch (error) { get("notice").textContent = error.message; }
      finally { button.disabled = false; }
    });
  }
  for (const id of ["area", "deadline"]) get(id).addEventListener("change", render);
  render();
  get("radar").hidden = false;
  get("notice").textContent = "";
}
