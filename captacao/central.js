import { config } from "./config.js";
import { sumCents, formatBrl } from "./money.mjs";
import { mountSharedRadar } from "./radar.mjs";

const get = id => document.getElementById(id);
get("radar-preview").hidden = !["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
const status = message => { get("status").textContent = message; };
let token, factor;
const endpoint = config?.url?.match(/^https:\/\/[a-z0-9]+\.supabase\.co$/)?.[0];

async function request(path, options = {}) {
  const { body, method = "GET", headers = {} } = options;
  const response = await fetch(endpoint + path, {
    method, body: body === undefined ? undefined : JSON.stringify(body),
    headers: {
      apikey: config.publicKey, "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}), ...headers
    }
  });
  if (!response.ok) throw new Error(response.status === 409
    ? "Já existe um projeto com esse nome."
    : "O serviço não concluiu a operação. Confira o acesso e tente novamente.");
  return response.status === 204 ? null : response.json();
}

function clear() {
  token = factor = undefined;
  for (const id of ["mfa", "dashboard", "create", "logout"]) get(id).hidden = true;
  get("projects").replaceChildren();
  get("login").hidden = !endpoint || !config.publicKey;
}

async function refresh() {
  const rows = [];
  for (let offset = 0; ; offset += 100) {
    const page = await request("/rest/v1/asas_captacao_projects?select=name,target_brl,source,updated_at,id&order=id&limit=100&offset=" + offset);
    rows.push(...page);
    if (page.length < 100) break;
  }
  get("count").textContent = rows.length;
  get("total").textContent = formatBrl(sumCents(rows.map(row => row.target_brl)));
  const cards = rows.map(row => {
    const card = document.createElement("div");
    card.className = "project";
    for (const value of [row.name, formatBrl(sumCents([row.target_brl])) + " · Em planejamento",
      row.source + " · " + new Intl.DateTimeFormat("pt-BR", { timeZone:"America/Sao_Paulo" }).format(new Date(row.updated_at))]) {
      const p = document.createElement("p");
      p.textContent = value;
      card.append(p);
    }
    return card;
  });
  get("projects").replaceChildren(...(cards.length ? cards : ["Nenhum projeto registrado."]));
}

function bind(id, action) {
  get(id).addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector("button");
    button.disabled = true;
    status("Processando…");
    try { await action(Object.fromEntries(new FormData(form))); }
    catch (error) { status(error.message); }
    finally { button.disabled = false; }
  });
}

clear();
if (!endpoint || !config.publicKey) status("Ambiente aguardando configuração do Supabase de homologação.");

bind("login", async data => {
  clear();
  try {
    const session = await request("/auth/v1/token?grant_type=password", { method:"POST", body:data });
    token = session.access_token;
    factor = session.user?.factors?.find(item => item.factor_type === "totp" && item.status === "verified");
    if (!factor) throw new Error("Configure e confirme o autenticador na sua conta Supabase com a equipe administradora.");
    get("login").hidden = true;
    get("mfa").hidden = get("logout").hidden = false;
    status("Informe o código do seu autenticador.");
  } catch (error) { clear(); throw error; }
  finally { get("login").reset(); }
});

bind("mfa", async ({ code }) => {
  const path = "/auth/v1/factors/" + encodeURIComponent(factor.id);
  const challenge = await request(path + "/challenge", { method:"POST", body:{} });
  const verified = await request(path + "/verify", { method:"POST", body:{ challenge_id:challenge.id, code } });
  token = verified.access_token;
  try {
    const allowed = await request("/rest/v1/rpc/asas_has_role", {
      method:"POST", body:{ allowed_roles:["admin","projetos","financeiro","auditoria"] }
    });
    if (!allowed) throw new Error("Sua conta não tem acesso à Central.");
    const writer = await request("/rest/v1/rpc/asas_has_role", {
      method:"POST", body:{ allowed_roles:["admin","projetos"] }
    });
    await refresh();
    get("mfa").reset();
    get("mfa").hidden = true;
    get("dashboard").hidden = false;
    get("create").hidden = !writer;
    const panel = get("shared-radar");
    const loadRadar = async () => {
      if (!panel.open) return;
      panel.removeEventListener("toggle", loadRadar);
      const container = get("shared-radar-content");
      container.textContent = "Carregando Radar…";
      try { await mountSharedRadar(container, request, writer); }
      catch { container.textContent = "Radar indisponível. Confira a migração e reabra este painel para tentar novamente."; panel.addEventListener("toggle", loadRadar); }
    };
    panel.addEventListener("toggle", loadRadar);
    status("");
  } catch (error) { clear(); throw error; }
});

bind("create", async ({ name, target, source }) => {
  await request("/rest/v1/asas_captacao_projects", { method:"POST",
    headers:{ Prefer:"return=minimal" }, body:{ name:name.trim(), target_brl:target, source:source.trim() } });
  get("create").reset();
  try { await refresh(); status("Projeto salvo."); }
  catch { status("Projeto salvo. Entre novamente para atualizar o painel."); }
});

get("logout").addEventListener("click", () => {
  // Reload discards the in-memory access token and prevents pending requests from repainting the page.
  location.reload();
});
