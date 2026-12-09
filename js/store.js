// Onde os dados moram.
// - Visitantes: leem data.json do próprio site (GitHub Pages), sem login.
// - Dono: grava data.json no repositório pela API do GitHub, com um token
//   que fica salvo só no navegador dele.
// - Modo local (?modo=local): tudo no localStorage, para testar sem GitHub.

import { normalizar } from './logic.js?v=e3c842db';

const CFG_KEY = 'copavolei:github';
const LOCAL_KEY = 'copavolei:dados-local';
const ARQUIVO = 'data.json';

export const modoLocal = new URLSearchParams(location.search).get('modo') === 'local';

export function repoDetectado() {
  const host = location.hostname;
  if (!host.endsWith('.github.io')) return { owner: '', repo: '' };
  const owner = host.replace('.github.io', '');
  const seg = location.pathname.split('/').filter(Boolean)[0];
  return { owner, repo: seg || host };
}

export function lerConfig() {
  try {
    return JSON.parse(localStorage.getItem(CFG_KEY)) || null;
  } catch {
    return null;
  }
}

export function salvarConfig(cfg) {
  localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
}

export function limparConfig() {
  localStorage.removeItem(CFG_KEY);
}

export function souAdmin() {
  if (modoLocal) return localStorage.getItem(LOCAL_KEY + ':admin') === '1';
  const c = lerConfig();
  return !!(c && c.token && c.owner && c.repo);
}

export function entrarLocal() {
  localStorage.setItem(LOCAL_KEY + ':admin', '1');
}
export function sairLocal() {
  localStorage.removeItem(LOCAL_KEY + ':admin');
}

// ---- base64 com UTF-8 (acentos nos nomes) ----
function paraBase64(texto) {
  const bytes = new TextEncoder().encode(texto);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
function deBase64(b64) {
  const bin = atob(b64.replace(/\n/g, ''));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

function api(cfg, caminho, opts = {}) {
  return fetch(`https://api.github.com/repos/${cfg.owner}/${cfg.repo}${caminho}`, {
    ...opts,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${cfg.token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
    },
    cache: 'no-store',
  });
}

let shaAtual = null;

/** Confere se o token consegue gravar no repositório. Retorna mensagem de erro ou null. */
export async function testarConfig(cfg) {
  try {
    const r = await api(cfg, '');
    if (r.status === 401) return 'Token inválido ou expirado.';
    if (r.status === 404) return 'Repositório não encontrado (ou o token não tem acesso a ele).';
    if (!r.ok) return `O GitHub respondeu ${r.status}.`;
    const info = await r.json();
    if (info.permissions && !info.permissions.push)
      return 'Esse token só tem leitura. Dê permissão de escrita em "Contents".';
    return null;
  } catch {
    return 'Sem conexão com o GitHub.';
  }
}

export async function carregar() {
  if (modoLocal) {
    try {
      const salvo = localStorage.getItem(LOCAL_KEY);
      if (salvo) return normalizar(JSON.parse(salvo));
    } catch {}
  }

  const cfg = lerConfig();
  if (!modoLocal && cfg?.token) {
    const r = await api(cfg, `/contents/${ARQUIVO}?ref=${encodeURIComponent(cfg.branch || 'main')}`);
    if (r.ok) {
      const j = await r.json();
      shaAtual = j.sha;
      return normalizar(JSON.parse(deBase64(j.content)));
    }
    if (r.status === 404) return normalizar(null);
    // se a API falhar, cai na leitura pública abaixo
  }

  const r = await fetch(`${ARQUIVO}?t=${Date.now()}`, { cache: 'no-store' });
  if (!r.ok) throw new Error(`Não foi possível carregar ${ARQUIVO} (${r.status}).`);
  return normalizar(await r.json());
}

async function buscarSha(cfg) {
  const r = await api(cfg, `/contents/${ARQUIVO}?ref=${encodeURIComponent(cfg.branch || 'main')}`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`Falha ao ler o arquivo no GitHub (${r.status}).`);
  return (await r.json()).sha;
}

/** Grava os dados. Lança Error com mensagem legível se falhar. */
export async function salvar(dados, mensagem) {
  const texto = JSON.stringify(dados, null, 2) + '\n';
  if (modoLocal) {
    localStorage.setItem(LOCAL_KEY, texto);
    return;
  }
  const cfg = lerConfig();
  if (!cfg?.token) throw new Error('Modo de edição não configurado.');
  if (shaAtual === null) shaAtual = await buscarSha(cfg);

  const enviar = () =>
    api(cfg, `/contents/${ARQUIVO}`, {
      method: 'PUT',
      body: JSON.stringify({
        message: mensagem,
        content: paraBase64(texto),
        branch: cfg.branch || 'main',
        ...(shaAtual ? { sha: shaAtual } : {}),
      }),
    });

  let r = await enviar();
  if (r.status === 409 || r.status === 422) {
    // o arquivo mudou por fora (ex.: edição em outro aparelho): pega o sha novo e tenta de novo
    shaAtual = await buscarSha(cfg);
    r = await enviar();
  }
  if (r.status === 401) throw new Error('Token inválido ou expirado. Configure o modo de edição de novo.');
  if (!r.ok) throw new Error(`O GitHub recusou a gravação (${r.status}).`);
  shaAtual = (await r.json()).content.sha;
}
