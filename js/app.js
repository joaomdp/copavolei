import {
  novoId,
  validarJogo,
  classificacao,
  classificacaoDuplas,
  perfilJogador,
  filtrarPeriodo,
  periodosDisponiveis,
  ordenarJogos,
  sequenciaAtual,
  variacaoEquipes,
  historicoEquipe,
  iniciais,
  codificarAcesso,
  decodificarAcesso,
  classificacaoEquipes,
  equipeDoPar,
  validarEquipe,
  chaveDupla,
  ICONES_EQUIPE,
  iconesAleatorios,
} from './logic.js?v=83a5ba5d';
import * as store from './store.js?v=9a5d301c';

// ---------- estado ----------
const estado = {
  dados: null,
  aba: lerAbaDaUrl(),
  periodo: 'tudo',
  admin: store.souAdmin(),
  salvando: false,
  podioAnimado: false,
  recem: null, // id do jogo recém-salvo, para destacar
};

const semMovimento = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- utilidades ----------
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pct = (x) => Math.round(x * 100) + '%';
const sinal = (n) => (n > 0 ? '+' + n : String(n));
const hoje = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const nomeDia = (iso) =>
  new Date(iso + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
const diaMes = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
const dataCurta = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
const nomeMes = (ym) => {
  const s = new Date(ym + '-15T12:00:00').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1);
};
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

const ic = {
  cadeado: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  lapis: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M14 6l4 4"/></svg>',
  menos: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
  mais: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  ok: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  alerta: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/></svg>',
  giro: '<svg class="giro" viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 9 9"/></svg>',
  bola: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 3c-2.5 4.5-2.5 13.5 0 18M3.5 9.5c5 1.2 12 .8 17-3M4.5 16.5c4.5-3.5 11-5 15.5-2"/></svg>',
  pessoas: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><circle cx="17" cy="9" r="2.6"/><path d="M3 20c0-3.6 2.7-6 6-6s6 2.4 6 6M14.5 14.3c.8-.3 1.6-.4 2.5-.4 2.7 0 4.5 2 4.5 5"/></svg>',
  lua: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
  sol: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.5 12h-2M21.5 12h-2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/></svg>',
  link: '<svg viewBox="0 0 24 24"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/></svg>',
  compartilhar: '<svg viewBox="0 0 24 24"><path d="M12 15V3M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>',
  copiar: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
  calendario: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',
  placar: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M12 5v14M7.5 10v4M15.5 10h2v2h-2v2h2"/></svg>',
  trofeu: '<svg viewBox="0 0 24 24"><path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7"/></svg>',
  fogo: '<svg viewBox="0 0 24 24"><path d="M12 21c-4 0-7-2.7-7-6.5 0-3.2 2.3-5 3.5-7.5.6 1.6 1.6 2.5 2.5 3 0-3 1.5-5.5 4-7 0 3 4 5.6 4 11 0 4-3 7-7 7z"/></svg>',
};

function lerAbaDaUrl() {
  const a = location.hash.replace('#', '');
  if (a === 'duplas') return 'equipes'; // endereço antigo
  return ['tabela', 'jogos', 'equipes', 'jogadores'].includes(a) ? a : 'tabela';
}

function nomeDe(id) {
  return estado.dados.jogadores.find((p) => p.id === id)?.nome ?? '(removido)';
}
function dupla(ids) {
  return ids.map(nomeDe).join(' e ');
}
function equipePorId(id) {
  return id ? estado.dados.equipes.find((e) => e.id === id) ?? null : null;
}
function equipeDoJogador(pid) {
  return estado.dados.equipes.find((e) => e.jogadores.includes(pid)) ?? null;
}
function seloEquipe(eq, cls = '') {
  return `<span class="eq-ic ${cls}" aria-hidden="true">${esc(eq.icone)}</span>`;
}
function avatar(nome, cls = '') {
  return `<span class="av ${cls}" aria-hidden="true">${esc(iniciais(nome))}</span>`;
}
function parAvatares(ids, cls = 'av-p') {
  return `<span class="av-par" aria-hidden="true">${ids.map((i) => avatar(nomeDe(i), cls)).join('')}</span>`;
}

let timerAviso;
function avisar(msg, erro = false) {
  const el = $('#aviso');
  el.innerHTML = (erro ? ic.alerta : ic.ok) + `<span>${esc(msg)}</span>`;
  el.classList.toggle('erro', erro);
  el.classList.remove('mostrar');
  void el.offsetWidth; // reinicia a animação se já estava aparecendo
  el.classList.add('mostrar');
  clearTimeout(timerAviso);
  timerAviso = setTimeout(() => el.classList.remove('mostrar'), erro ? 6000 : 3500);
}

// ---------- animação: linhas que mudam de lugar (FLIP) ----------
function capturarPosicoes() {
  const m = new Map();
  document.querySelectorAll('#conteudo [data-flip]').forEach((el) => m.set(el.dataset.flip, el.getBoundingClientRect().top));
  return m;
}
function animarPosicoes(antes) {
  if (semMovimento.matches || !antes?.size) return;
  document.querySelectorAll('#conteudo [data-flip]').forEach((el) => {
    const topo = antes.get(el.dataset.flip);
    if (topo === undefined) {
      el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], {
        duration: 350,
        easing: 'cubic-bezier(.22,.61,.36,1)',
      });
      return;
    }
    const dy = topo - el.getBoundingClientRect().top;
    if (Math.abs(dy) < 1) return;
    el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], {
      duration: 550,
      easing: 'cubic-bezier(.2,.9,.25,1.05)',
    });
    if (el.tagName === 'TR')
      el.animate([{ backgroundColor: corTema(dy > 0 ? '--sobe-flash' : '--desce-flash') }, { backgroundColor: 'transparent' }], {
        duration: 1400,
        easing: 'ease-out',
      });
  });
}

function contarNumeros(raiz) {
  if (semMovimento.matches) return;
  raiz.querySelectorAll('[data-conta]').forEach((el) => {
    const alvo = Number(el.dataset.conta);
    if (!Number.isFinite(alvo) || alvo === 0) return;
    const sufixo = el.dataset.sufixo || '';
    const comSinal = el.dataset.sinal === '1';
    const t0 = performance.now();
    const dur = 700;
    const passo = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      const v = Math.round(alvo * (1 - Math.pow(1 - k, 3)));
      el.textContent = (comSinal && v > 0 ? '+' : '') + v + sufixo;
      if (k < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  });
}

// ---------- tema claro / escuro ----------
const CHAVE_TEMA = 'copavolei:tema';
const temaDoAparelho = matchMedia('(prefers-color-scheme: dark)');
const corTema = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const temaAtual = () => document.documentElement.dataset.tema;

function aplicarTema(tema) {
  document.documentElement.dataset.tema = tema;
  $('meta[name="theme-color"]').content = corTema('--marinho');
  const b = $('#btn-tema');
  if (!b) return; // HTML antigo ainda em cache, sem o botão
  const escuro = tema === 'escuro';
  b.innerHTML = escuro ? ic.sol : ic.lua;
  b.setAttribute('aria-label', escuro ? 'Usar tema claro' : 'Usar tema escuro');
  b.title = b.getAttribute('aria-label');
}

function trocarTema(e) {
  const novo = temaAtual() === 'escuro' ? 'claro' : 'escuro';
  try {
    localStorage.setItem(CHAVE_TEMA, novo);
  } catch {}
  if (!document.startViewTransition || semMovimento.matches) return aplicarTema(novo);
  // o novo tema se espalha em círculo a partir do botão
  const r = e.currentTarget.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const raio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const raiz = document.documentElement;
  raiz.classList.add('trocando-tema');
  const t = document.startViewTransition(() => aplicarTema(novo));
  t.ready.then(() =>
    raiz.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${raio}px at ${x}px ${y}px)`] },
      { duration: 550, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' },
    ),
  );
  t.finished.finally(() => raiz.classList.remove('trocando-tema'));
}

aplicarTema(temaAtual());
$('#btn-tema')?.addEventListener('click', trocarTema);
// enquanto a pessoa não escolher um tema, acompanha o do aparelho
temaDoAparelho.addEventListener('change', (e) => {
  let pref = null;
  try {
    pref = localStorage.getItem(CHAVE_TEMA);
  } catch {}
  if (!pref) aplicarTema(e.matches ? 'escuro' : 'claro');
});

// ---------- gravação ----------
/**
 * Aplica uma mudança e grava. Se a gravação falhar, nada muda na tela.
 * `mudar` recebe uma cópia dos dados e a altera.
 */
async function aplicar(mudar, mensagem, okMsg) {
  if (estado.salvando) return false;
  const copia = structuredClone(estado.dados);
  mudar(copia);
  estado.salvando = true;
  marcarSalvando(true);
  try {
    await store.salvar(copia, mensagem);
    estado.dados = copia;
    render({ flip: true });
    avisar(store.modoLocal ? okMsg : `${okMsg} Os outros veem em cerca de 1 minuto.`);
    return true;
  } catch (e) {
    avisar(e.message || 'Não foi possível salvar.', true);
    return false;
  } finally {
    estado.salvando = false;
    marcarSalvando(false);
  }
}

function marcarSalvando(on) {
  document.querySelectorAll('#folha button[type="submit"], #folha [data-acao]').forEach((b) => {
    b.disabled = on;
  });
  const s = $('#folha button[type="submit"]');
  if (!s) return;
  if (on) {
    s.dataset.html = s.innerHTML;
    s.innerHTML = `${ic.giro}<span>Salvando…</span>`;
  } else if (s.dataset.html) s.innerHTML = s.dataset.html;
}

// ---------- folha (dialog) ----------
const folha = $('#folha');
function abrirFolha(titulo, html, aoMontar) {
  $('#folha-titulo').textContent = titulo;
  $('#folha-corpo').innerHTML = html;
  folha.classList.remove('fechando');
  folha.style.transform = '';
  if (!folha.open) folha.showModal();
  folha.scrollTop = 0;
  aoMontar?.($('#folha-corpo'));
  contarNumeros($('#folha-corpo'));
}
function fecharFolha() {
  if (!folha.open || folha.classList.contains('fechando')) return;
  if (semMovimento.matches) return folha.close();
  folha.classList.add('fechando');
  folha.addEventListener(
    'animationend',
    () => {
      folha.classList.remove('fechando');
      folha.style.transform = '';
      folha.close();
    },
    { once: true },
  );
}
folha.addEventListener('click', (e) => {
  if (e.target === folha || e.target.closest('[data-fechar]')) fecharFolha();
});
folha.addEventListener('cancel', (e) => {
  e.preventDefault();
  fecharFolha();
});

// arrastar a folha para baixo para fechar (celular)
(() => {
  let y0 = null;
  let dy = 0;
  const alvo = (e) => e.target.closest('.folha-alca, .folha-topo') && !e.target.closest('button');
  folha.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || !alvo(e)) return;
    y0 = e.clientY;
    dy = 0;
    folha.classList.add('arrastando');
    folha.setPointerCapture(e.pointerId);
  });
  folha.addEventListener('pointermove', (e) => {
    if (y0 === null) return;
    dy = Math.max(0, e.clientY - y0);
    folha.style.transform = `translateY(${dy}px)`;
  });
  const soltar = () => {
    if (y0 === null) return;
    y0 = null;
    folha.classList.remove('arrastando');
    if (dy > 110) fecharFolha();
    else {
      folha.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 250, easing: 'ease-out' });
      folha.style.transform = '';
    }
  };
  folha.addEventListener('pointerup', soltar);
  folha.addEventListener('pointercancel', soltar);
})();

// ---------- topo, abas, fab ----------
function renderTopo() {
  const d = estado.dados;
  $('#nome-grupo').textContent = d.grupo.nome;
  document.title = d.grupo.nome;
  const datas = [...new Set(d.jogos.map((j) => j.data))].sort();
  const ativos = d.jogadores.filter((p) => p.ativo !== false).length;
  $('#resumo').textContent = [
    d.equipes.length ? plural(d.equipes.length, 'equipe', 'equipes') : null,
    ativos ? plural(ativos, 'jogador', 'jogadores') : null,
    d.jogos.length ? `última rodada em ${diaMes(datas.at(-1))}` : 'nenhum jogo ainda',
  ]
    .filter(Boolean)
    .join(', ')
    .replace(/^./, (c) => c.toUpperCase());
  const b = $('#btn-admin');
  b.innerHTML = estado.admin ? ic.lapis : ic.cadeado;
  b.classList.toggle('ativo', estado.admin);
  b.setAttribute('aria-label', estado.admin ? 'Configurações e modo de edição' : 'Entrar no modo de edição');
  b.title = b.getAttribute('aria-label');

  document.querySelectorAll('.aba').forEach((a) => {
    if (a.dataset.aba === estado.aba) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  posicionarIndicador();
  $('#fab').hidden = !(estado.admin && (estado.aba === 'jogos' || estado.aba === 'tabela'));
}

function posicionarIndicador() {
  const abas = $('.abas');
  const at = $('.aba[aria-current="page"]');
  if (!at) return;
  const largo = matchMedia('(min-width: 720px)').matches;
  const w = largo ? at.offsetWidth - 20 : at.offsetWidth * 0.42;
  const x = at.offsetLeft + (at.offsetWidth - w) / 2;
  abas.style.setProperty('--ind-w', w + 'px');
  abas.style.setProperty('--ind-x', x + 'px');
}
addEventListener('resize', posicionarIndicador);

function seletorPeriodo() {
  const ps = periodosDisponiveis(estado.dados.jogos);
  if (estado.periodo !== 'tudo' && !ps.includes(estado.periodo)) estado.periodo = 'tudo';
  if (ps.length < 2) return '';
  return `<select class="periodo" id="periodo" aria-label="Período">
      <option value="tudo">Todos os jogos</option>
      ${ps.map((p) => `<option value="${p}" ${p === estado.periodo ? 'selected' : ''}>${nomeMes(p)}</option>`).join('')}
    </select>`;
}

function vazio(icone, titulo, texto) {
  return `<div class="vazio">${icone}<strong>${esc(titulo)}</strong>${esc(texto)}</div>`;
}

function forma(f) {
  return `<span class="forma" aria-label="Últimos jogos: ${f.map((x) => (x === 'V' ? 'vitória' : 'derrota')).join(', ')}">${f
    .map((x) => `<i class="${x === 'V' ? 'v' : ''}" aria-hidden="true">${x}</i>`)
    .join('')}</span>`;
}

function medidor(frac) {
  return `<span class="medidor"><span class="medidor-trilho"><span class="medidor-barra" style="width:${Math.round(
    frac * 100,
  )}%"></span></span><small>${pct(frac)}</small></span>`;
}

function marcaVariacao(v) {
  if (v === 'novo') return '<span class="var novo">novo</span>';
  if (!v) return '';
  return v > 0
    ? `<span class="var sobe" aria-label="subiu ${v}">▲${v}</span>`
    : `<span class="var desce" aria-label="caiu ${-v}">▼${-v}</span>`;
}

// ---------- telas ----------
function cartaoLider(l, sufixo) {
  const animar = !estado.podioAnimado && !semMovimento.matches;
  estado.podioAnimado = true;
  return `<button type="button" class="lider ${animar ? 'animar' : ''}" data-ver-equipe="${esc(l.id)}">
    <span class="lider-topo"><span class="tag">${ic.trofeu}1º lugar${esc(sufixo)}</span>${forma(l.forma)}</span>
    <span class="lider-corpo">
      ${seloEquipe(l.equipe, 'eq-lider')}
      <span class="lider-txt"><strong>${esc(l.equipe.nome)}</strong><span>${esc(dupla(l.equipe.jogadores))}</span></span>
    </span>
    <span class="lider-nums">
      <span><b data-conta="${l.v}">${l.v}</b><small>vitórias</small></span>
      <span><b data-conta="${Math.round(l.aprov * 100)}" data-sufixo="%">${pct(l.aprov)}</b><small>aproveit.</small></span>
      <span><b data-conta="${l.saldo}" data-sinal="1">${sinal(l.saldo)}</b><small>saldo</small></span>
    </span>
  </button>`;
}

function numerosTemporada(jogos) {
  if (!jogos.length) return '';
  const rodadas = new Set(jogos.map((j) => j.data)).size;
  const pontos = jogos.reduce((s, j) => s + j.placarA + j.placarB, 0);
  const maior = [...jogos].sort((a, b) => Math.abs(b.placarA - b.placarB) - Math.abs(a.placarA - a.placarB))[0];
  const venc = maior.placarA > maior.placarB ? [maior.a, maior.equipeA] : [maior.b, maior.equipeB];
  const nomeVenc = equipePorId(venc[1])?.nome ?? dupla(venc[0]);
  const placarMaior = `${Math.max(maior.placarA, maior.placarB)} x ${Math.min(maior.placarA, maior.placarB)}`;
  const bloco = (icone, valor, rotulo, extra = '') =>
    `<div class="num">${icone}<b>${valor}</b><span>${rotulo}</span>${extra ? `<small>${esc(extra)}</small>` : ''}</div>`;
  return `<h3 class="subtitulo">Temporada</h3>
  <div class="numeros">
    ${bloco(ic.bola, jogos.length, 'jogos')}
    ${bloco(ic.calendario, rodadas, rodadas === 1 ? 'rodada' : 'rodadas')}
    ${bloco(ic.placar, (pontos / jogos.length).toFixed(1).replace('.', ','), 'pontos por jogo')}
    ${bloco(ic.trofeu, placarMaior, 'maior vitória', nomeVenc)}
  </div>`;
}

function telaTabela() {
  const d = estado.dados;
  const jogos = filtrarPeriodo(d.jogos, estado.periodo);
  const topo = `<div class="secao-topo"><h2>Classificação</h2>${seletorPeriodo()}</div>`;
  if (!d.equipes.length)
    return (
      topo +
      vazio(
        ic.bola,
        'A tabela aparece quando as equipes forem montadas',
        estado.admin ? ' Monte as equipes na aba Equipes.' : ' Ainda não há equipes cadastradas.',
      )
    );
  const linhas = classificacaoEquipes(jogos, d.equipes);
  const varia = variacaoEquipes(jogos, d.equipes);
  const jogaram = linhas.filter((l) => l.j > 0);
  const sufixo = estado.periodo === 'tudo' ? '' : ` em ${nomeMes(estado.periodo).toLowerCase()}`;
  const lider = jogaram.length ? cartaoLider(jogaram[0], sufixo) : '';

  const datas = [...new Set(jogos.map((j) => j.data))].sort();
  const ultima = datas.at(-1);
  const daRodada = ultima ? ordenarJogos(jogos.filter((j) => j.data === ultima)) : [];
  const rodada = daRodada.length
    ? `<section class="dia-bloco">
      <header class="dia"><h3>Última rodada</h3><button type="button" class="link-mais" data-ir="jogos">Ver todos os jogos</button></header>
      <p class="dia-data">${esc(nomeDia(ultima))}</p>
      <div class="jogos-grade">${daRodada.map(cardJogo).join('')}</div>
    </section>`
    : '';

  return `${topo}
  ${lider}
  <section class="cartao cartao-tabela">
  <div class="tabela-wrap"><table>
    <thead><tr>
      <th class="c-pos" scope="col"><span aria-label="Posição">#</span></th>
      <th class="c-nome" scope="col">Equipe</th>
      <th scope="col"><abbr title="Jogos">J</abbr></th>
      <th scope="col"><abbr title="Vitórias">V</abbr></th>
      <th scope="col"><abbr title="Derrotas">D</abbr></th>
      <th class="so-largo" scope="col"><abbr title="Pontos feitos">PF</abbr></th>
      <th class="so-largo" scope="col"><abbr title="Pontos sofridos">PS</abbr></th>
      <th scope="col"><abbr title="Saldo de pontos">SP</abbr></th>
      <th class="so-medio" scope="col"><abbr title="Aproveitamento">%</abbr></th>
      <th class="so-largo c-ult" scope="col">Últimos</th>
    </tr></thead>
    <tbody>
    ${linhas
      .map(
        (l, i) => `<tr data-ver-equipe="${esc(l.id)}" data-flip="${esc(l.id)}" class="${i === 0 && l.j ? 'lider-linha' : ''}" tabindex="0">
        <td class="c-pos"><span class="pos-n">${l.j ? i + 1 : '–'}</span>${marcaVariacao(varia.get(l.id))}</td>
        <td class="c-nome"><span class="linha-nome">${seloEquipe(l.equipe)}<span class="eq-nome">${esc(l.equipe.nome)}<small>${esc(
          dupla(l.equipe.jogadores),
        )}</small></span></span></td>
        <td>${l.j}</td>
        <td class="c-v">${l.v}</td>
        <td>${l.d}</td>
        <td class="so-largo">${l.pp}</td>
        <td class="so-largo">${l.pc}</td>
        <td class="${l.saldo > 0 ? 'saldo-pos' : l.saldo < 0 ? 'saldo-neg' : ''}">${sinal(l.saldo)}</td>
        <td class="so-medio">${l.j ? pct(l.aprov) : '–'}</td>
        <td class="so-largo c-ult">${forma(l.forma)}</td>
      </tr>`,
      )
      .join('')}
    </tbody>
  </table></div>
  </section>
  <p class="nota">${
    jogaram.length
      ? 'Desempate: vitórias, aproveitamento, saldo, pontos feitos. Setas: mudança desde a rodada anterior.'
      : estado.admin
        ? 'Nenhum jogo ainda. Toque em "Registrar jogo" e escolha as duas equipes.'
        : 'Nenhum jogo registrado ainda.'
  }</p>
  ${rodada}
  ${numerosTemporada(jogos)}`;
}

function cardJogo(j, i) {
  const aV = j.placarA > j.placarB;
  const lado = (ids, eqId, venceu, qual) => {
    const eq = equipePorId(eqId);
    const visual = eq ? seloEquipe(eq, 'eq-placar') : parAvatares(ids, '');
    const nome = eq ? `<strong>${esc(eq.nome)}</strong><small>${esc(dupla(ids))}</small>` : `<strong>${esc(dupla(ids))}</strong>`;
    return `<span class="lado lado-${qual} ${venceu ? 'venceu' : ''}">${visual}<span class="nomes">${nome}</span></span>`;
  };
  const rot = (ids, eqId) => (equipePorId(eqId) ? `${equipePorId(eqId).nome} (${dupla(ids)})` : dupla(ids));
  const tag = estado.admin ? 'button type="button"' : 'div';
  const fim = estado.admin ? 'button' : 'div';
  const recem = estado.recem === j.id ? 'recem' : '';
  return `<${tag} class="placar ${estado.admin ? 'editavel' : ''} ${recem}" data-jogo="${esc(j.id)}" data-flip="j-${esc(j.id)}"
      aria-label="${esc(rot(j.a, j.equipeA))} ${j.placarA} a ${j.placarB} ${esc(rot(j.b, j.equipeB))}${estado.admin ? '. Editar' : ''}">
    ${lado(j.a, j.equipeA, aV, 'a')}
    <span class="placar-centro" aria-hidden="true">
      <small>Jogo ${i + 1}</small>
      <span class="pts-linha"><b class="${aV ? 'ganhou' : ''}">${j.placarA}</b><i>:</i><b class="${aV ? '' : 'ganhou'}">${j.placarB}</b></span>
    </span>
    ${lado(j.b, j.equipeB, !aV, 'b')}
  </${fim}>`;
}

function telaJogos() {
  const jogos = filtrarPeriodo(estado.dados.jogos, estado.periodo);
  const topo = `<div class="secao-topo"><h2>Jogos</h2>${seletorPeriodo()}</div>`;
  if (!jogos.length)
    return (
      topo +
      vazio(
        ic.bola,
        'Nenhum jogo registrado',
        estado.admin ? ' Toque em "Registrar jogo" para lançar o primeiro placar.' : ' Os placares aparecem aqui.',
      )
    );
  const porDia = new Map();
  for (const j of ordenarJogos(jogos).reverse()) {
    if (!porDia.has(j.data)) porDia.set(j.data, []);
    porDia.get(j.data).push(j);
  }
  return (
    topo +
    [...porDia]
      .map(
        ([data, lista]) => `<section class="dia-bloco">
      <header class="dia"><h3>${esc(nomeDia(data))}</h3><span class="dia-n">${plural(lista.length, 'jogo', 'jogos')}</span></header>
      <div class="jogos-grade">${lista.map(cardJogo).join('')}</div></section>`,
      )
      .join('')
  );
}

function telaEquipes() {
  const d = estado.dados;
  const nova = estado.admin
    ? `<div class="acoes acoes-topo"><button type="button" class="btn btn-sec" data-acao="nova-equipe">${ic.mais}<span>Criar equipe</span></button></div>`
    : '';
  let html = `<div class="secao-topo"><h2>Equipes</h2></div>${nova}`;
  if (!d.equipes.length)
    return html + vazio(ic.pessoas, 'Nenhuma equipe cadastrada', estado.admin ? ' Toque em "Criar equipe" para montar a primeira.' : '');
  const tabela = new Map(classificacaoEquipes(d.jogos, d.equipes).map((l) => [l.id, l]));
  const ordem = [...d.equipes].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true }));
  html += `<div class="equipes-grade">${ordem
    .map((eq) => {
      const l = tabela.get(eq.id);
      return `<button type="button" class="eq-card" data-ver-equipe="${esc(eq.id)}" data-flip="e-${esc(eq.id)}">
        ${seloEquipe(eq, 'eq-ic-xg')}
        <strong>${esc(eq.nome)}</strong>
        <span class="eq-card-dupla">${esc(dupla(eq.jogadores))}</span>
        <span class="eq-card-rodape">${
          l.j
            ? `<span class="eq-card-rec">${l.v}<small>V</small> ${l.d}<small>D</small></span>${forma(l.forma)}`
            : '<span class="eq-card-sem">Ainda não jogou</span>'
        }</span>
      </button>`;
    })
    .join('')}</div>`;
  return (
    html +
    `<p class="nota">${estado.admin ? 'Toque numa equipe para ver os jogos dela ou mudar nome, ícone e jogadores. ' : ''}Se alguém trocar de equipe, os jogos antigos continuam com a equipe em que foram jogados.</p>`
  );
}

function abrirPerfilEquipe(id) {
  const d = estado.dados;
  const eq = equipePorId(id);
  if (!eq) return;
  const tabela = classificacaoEquipes(d.jogos, d.equipes);
  const posicao = tabela.findIndex((x) => x.id === id);
  const l = tabela[posicao];
  const hist = historicoEquipe(id, d.jogos);
  const seq = sequenciaAtual(l.forma);
  let html = `<div class="perfil-cab">${seloEquipe(eq, 'eq-ic-xg')}<p>${
    l.j ? `<strong>${posicao + 1}º</strong> na classificação` : 'Ainda sem jogos registrados'
  }<br>${esc(dupla(eq.jogadores))}</p></div>`;
  if (l.j) {
    html += `<div class="stats">
      <div class="stat"><b data-conta="${l.j}">${l.j}</b><span>jogos</span></div>
      <div class="stat"><b data-conta="${l.v}">${l.v}</b><span>vitórias</span></div>
      <div class="stat"><b data-conta="${Math.round(l.aprov * 100)}" data-sufixo="%">${pct(l.aprov)}</b><span>aproveit.</span></div>
      <div class="stat"><b class="${l.saldo > 0 ? 'saldo-pos' : l.saldo < 0 ? 'saldo-neg' : ''}" data-conta="${l.saldo}" data-sinal="1">${sinal(
        l.saldo,
      )}</b><span>saldo</span></div>
    </div>`;
    if (seq && seq.n >= 2)
      html += `<div class="destaque-seq ${seq.tipo === 'D' ? 'ruim' : ''}">${seq.tipo === 'V' ? ic.fogo : ''}<span>${
        seq.tipo === 'V' ? `Sequência de ${seq.n} vitórias seguidas` : `Vem de ${seq.n} derrotas seguidas`
      }</span></div>`;
    const contra = new Map();
    for (const h of hist) {
      if (!h.adversaria || !equipePorId(h.adversaria)) continue;
      const c = contra.get(h.adversaria) ?? { v: 0, d: 0, saldo: 0 };
      h.venceu ? c.v++ : c.d++;
      c.saldo += h.pro - h.contra;
      contra.set(h.adversaria, c);
    }
    if (contra.size)
      html += `<h3>Contra cada equipe</h3><div class="confrontos">${[...contra]
        .sort((a, b) => b[1].v - a[1].v || b[1].saldo - a[1].saldo)
        .map(([eid, c]) => {
          const adv = equipePorId(eid);
          const tot = c.v + c.d;
          return `<div class="confronto-linha">${seloEquipe(adv)}<span class="confronto-nome">${esc(adv.nome)}</span>
            <span class="confronto-barra" aria-hidden="true"><i style="width:${(c.v / tot) * 100}%"></i></span>
            <span class="confronto-rec">${c.v}V ${c.d}D</span></div>`;
        })
        .join('')}</div>`;
    html += `<h3>Últimos jogos</h3>${hist
      .slice(0, 10)
      .map((h) => {
        const adv = equipePorId(h.adversaria);
        return `<div class="mini-jogo"><span>contra ${adv ? `${esc(adv.icone)} ${esc(adv.nome)}` : esc(dupla(h.adversarios))}
          <small>${dataCurta(h.jogo.data)}</small></span>
          <b class="${h.venceu ? 'v' : 'd'}">${h.pro} x ${h.contra}</b></div>`;
      })
      .join('')}`;
  }
  if (estado.admin)
    html += `<div class="acoes"><button type="button" class="btn btn-sec" data-editar-equipe>${ic.lapis}<span>Editar equipe</span></button></div>`;
  abrirFolha(eq.nome, html, (el) => {
    el.querySelector('[data-editar-equipe]')?.addEventListener('click', () => abrirEquipe(id));
  });
}

// ---------- folhas: equipe (admin) ----------
function abrirEquipe(id) {
  const d = estado.dados;
  const existente = id ? d.equipes.find((e) => e.id === id) : null;
  const eq = existente || {
    nome: `Equipe ${d.equipes.length + 1}`,
    icone: iconesAleatorios(1, d.equipes.map((e) => e.icone))[0],
    jogadores: ['', ''],
  };
  const temJogos = existente && d.jogos.some((j) => j.equipeA === id || j.equipeB === id);
  const opcoes = [...d.jogadores]
    .filter((p) => p.ativo !== false || eq.jogadores.includes(p.id))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const sel = (n) => `<select class="inp" name="j${n}" aria-label="Jogador ${n}">
      <option value="">Escolha…</option>
      ${opcoes
        .map((p) => {
          const outra = equipeDoJogador(p.id);
          const extra = outra && outra.id !== id ? ` (${outra.nome})` : '';
          return `<option value="${esc(p.id)}" ${eq.jogadores[n - 1] === p.id ? 'selected' : ''}>${esc(p.nome + extra)}</option>`;
        })
        .join('')}
    </select>`;
  const html = `<form id="form-equipe" novalidate>
    <label class="campo"><span>Nome</span>
      <input type="text" name="nome" value="${esc(eq.nome)}" maxlength="30" required autocomplete="off"></label>
    <fieldset class="campo icones-campo"><legend>Ícone</legend>
      <div class="icones">${ICONES_EQUIPE.map(
        (i) => `<label class="icone-op"><input type="radio" name="icone" value="${esc(i)}" ${i === eq.icone ? 'checked' : ''}><span>${esc(i)}</span></label>`,
      ).join('')}</div>
    </fieldset>
    <div class="campo"><span>Jogadores</span><div class="dois">${sel(1)}${sel(2)}</div></div>
    <div class="erros" id="erros-equipe" hidden></div>
    <div class="acoes"><button class="btn" type="submit">${existente ? 'Salvar equipe' : 'Criar equipe'}</button></div>
    ${
      !existente
        ? ''
        : temJogos
          ? '<p class="nota">Esta equipe já tem jogos, então não pode ser excluída. Você pode trocar os jogadores à vontade.</p>'
          : '<div class="acoes"><button type="button" class="btn btn-perigo" data-acao="excluir">Excluir equipe</button></div>'
    }
  </form>`;
  abrirFolha(existente ? 'Editar equipe' : 'Nova equipe', html, (el) => {
    const f = el.querySelector('form');
    const errosEl = el.querySelector('#erros-equipe');
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nova = {
        id: existente ? existente.id : novoId('e'),
        nome: f.nome.value.trim(),
        icone: f.icone.value || eq.icone,
        jogadores: [f.j1.value, f.j2.value],
      };
      const erros = validarEquipe(nova, d.equipes, nomeDe);
      errosEl.hidden = !erros.length;
      errosEl.innerHTML = erros.map((x) => `<p>${esc(x)}</p>`).join('');
      if (erros.length) return;
      const ok = await aplicar(
        (dd) => {
          if (existente) Object.assign(dd.equipes.find((x) => x.id === existente.id), nova);
          else dd.equipes.push(nova);
        },
        `Equipe: ${nova.icone} ${nova.nome} (${dupla(nova.jogadores)})`,
        existente ? 'Equipe salva.' : 'Equipe criada.',
      );
      if (ok) fecharFolha();
    });
    el.querySelector('[data-acao="excluir"]')?.addEventListener('click', async () => {
      if (!confirm(`Excluir a ${existente.nome}?`)) return;
      const ok = await aplicar(
        (dd) => {
          dd.equipes = dd.equipes.filter((x) => x.id !== existente.id);
        },
        `Remove equipe: ${existente.nome}`,
        'Equipe excluída.',
      );
      if (ok) fecharFolha();
    });
  });
}

function telaJogadores() {
  const d = estado.dados;
  const ranking = classificacao(d.jogos, d.jogadores);
  const tabela = new Map(ranking.map((l, i) => [l.id, { ...l, pos: i + 1 }]));
  const ordenar = (a, b) =>
    (tabela.get(a.id)?.pos ?? Infinity) - (tabela.get(b.id)?.pos ?? Infinity) || a.nome.localeCompare(b.nome, 'pt-BR');
  const ativos = d.jogadores.filter((p) => p.ativo !== false).sort(ordenar);
  const inativos = d.jogadores.filter((p) => p.ativo === false).sort(ordenar);

  const item = (p) => {
    const l = tabela.get(p.id);
    const eq = equipeDoJogador(p.id);
    return `<li data-flip="p-${esc(p.id)}"><button type="button" class="item ${p.ativo === false ? 'inativo' : ''}" data-jogador="${esc(p.id)}">
      <span class="pos">${l ? l.pos : '–'}</span>
      ${avatar(p.nome)}
      <span class="item-princ"><strong>${esc(p.nome)}</strong>
        <small>${eq ? `${esc(eq.icone)} ${esc(eq.nome)}, ` : ''}${l ? `${plural(l.j, 'jogo', 'jogos')}, ${pct(l.aprov)}` : 'ainda não jogou'}</small></span>
      ${l ? `<span class="item-num">${l.v}<small>V</small> ${l.d}<small>D</small></span>` : ''}
    </button></li>`;
  };

  const add = estado.admin
    ? `<form class="add-linha" id="form-add-jogador">
        <input type="text" name="nome" placeholder="Nome do jogador" aria-label="Nome do novo jogador" maxlength="40" required autocomplete="off">
        <button class="btn" type="submit">${ic.mais}<span>Adicionar jogador</span></button>
      </form>`
    : '';

  let html = `<div class="secao-topo"><h2>Jogadores</h2></div>${add}`;
  html += ativos.length
    ? `<ul class="lista">${ativos.map(item).join('')}</ul>
      <p class="nota">Soma todos os jogos de cada um, com qualquer parceiro.</p>`
    : vazio(ic.pessoas, 'Nenhum jogador cadastrado', estado.admin ? ' Adicione os nomes da turma acima.' : '');
  if (inativos.length && estado.admin)
    html += `<h3 class="subtitulo">Fora da lista de jogos</h3><ul class="lista">${inativos.map(item).join('')}</ul>`;

  const duplas = classificacaoDuplas(d.jogos, d.jogadores);
  if (duplas.length)
    html += `<h3 class="subtitulo">Duplas que já jogaram juntas</h3><ul class="lista">${duplas
      .map(
        (l, i) => `<li data-flip="d-${esc(l.id)}"><div class="item">
        <span class="pos">${i + 1}</span>
        ${parAvatares(l.ids, '')}
        <span class="item-princ"><strong>${esc(l.nomes.join(' e '))}</strong>
          <small>${plural(l.j, 'jogo', 'jogos')}, saldo ${sinal(l.saldo)}</small>
          ${medidor(l.aprov)}</span>
        <span class="item-num">${l.v}<small>V</small> ${l.d}<small>D</small></span>
      </div></li>`,
      )
      .join('')}</ul>
    `;
  return html;
}

// ---------- folhas: perfil ----------
function abrirPerfil(id) {
  const d = estado.dados;
  const p = d.jogadores.find((x) => x.id === id);
  if (!p) return;
  const tabela = classificacao(d.jogos, d.jogadores);
  const posicao = tabela.findIndex((x) => x.id === id);
  const l = tabela[posicao];
  const perfil = perfilJogador(id, d.jogos);
  const seq = sequenciaAtual(perfil.historico.map((h) => (h.venceu ? 'V' : 'D')).reverse());

  let html = `<div class="perfil-cab">${avatar(p.nome, 'av-g')}<p>${
    l ? `<strong>${posicao + 1}º</strong> entre os jogadores` : 'Ainda sem jogos registrados'
  }${equipeDoJogador(id) ? `<br>${esc(equipeDoJogador(id).icone)} ${esc(equipeDoJogador(id).nome)}` : ''}${
    p.ativo === false ? '<br>Fora da lista de jogos' : ''
  }</p></div>`;
  if (l) {
    html += `<div class="stats">
      <div class="stat"><b data-conta="${l.j}">${l.j}</b><span>jogos</span></div>
      <div class="stat"><b data-conta="${l.v}">${l.v}</b><span>vitórias</span></div>
      <div class="stat"><b data-conta="${Math.round(l.aprov * 100)}" data-sufixo="%">${pct(l.aprov)}</b><span>aproveit.</span></div>
      <div class="stat"><b class="${l.saldo > 0 ? 'saldo-pos' : l.saldo < 0 ? 'saldo-neg' : ''}" data-conta="${l.saldo}" data-sinal="1">${sinal(
        l.saldo,
      )}</b><span>saldo</span></div>
    </div>`;
    if (seq && seq.n >= 2)
      html += `<div class="destaque-seq ${seq.tipo === 'D' ? 'ruim' : ''}">${seq.tipo === 'V' ? ic.fogo : ''}<span>${
        seq.tipo === 'V' ? `Sequência de ${seq.n} vitórias seguidas` : `Vem de ${seq.n} derrotas seguidas`
      }</span></div>`;
    html += `<h3>Parceiros</h3><ul class="lista">${perfil.parceiros
      .map(
        (x) => `<li><div class="item">${avatar(nomeDe(x.id), 'av-p')}<span class="item-princ"><strong>${esc(nomeDe(x.id))}</strong>
          <small>${plural(x.j, 'jogo', 'jogos')} juntos</small>${medidor(x.v / x.j)}</span>
          <span class="item-num">${x.v}<small>V</small> ${x.j - x.v}<small>D</small></span></div></li>`,
      )
      .join('')}</ul>`;
    html += `<h3>Últimos jogos</h3>${perfil.historico
      .slice(0, 10)
      .map(
        (h) => `<div class="mini-jogo"><span>com ${esc(nomeDe(h.parceiro))} contra ${esc(dupla(h.adversarios))}
          <small>${dataCurta(h.jogo.data)}</small></span>
          <b class="${h.venceu ? 'v' : 'd'}">${h.pro} x ${h.contra}</b></div>`,
      )
      .join('')}`;
  }
  if (estado.admin)
    html += `<div class="acoes"><button type="button" class="btn btn-sec" data-editar-jogador="${esc(id)}">${ic.lapis}<span>Editar jogador</span></button></div>`;

  abrirFolha(p.nome, html, (el) => {
    el.querySelector('[data-editar-jogador]')?.addEventListener('click', () => abrirEditarJogador(id));
  });
}

// ---------- folhas: jogador (admin) ----------
function abrirEditarJogador(id) {
  const d = estado.dados;
  const p = d.jogadores.find((x) => x.id === id);
  const temJogos = d.jogos.some((j) => j.a.includes(id) || j.b.includes(id));
  const eqDele = equipeDoJogador(id);
  const html = `<form id="form-jogador">
    <label class="campo"><span>Nome</span>
      <input type="text" name="nome" value="${esc(p.nome)}" maxlength="40" required autocomplete="off"></label>
    <label class="check"><input type="checkbox" name="ativo" ${p.ativo !== false ? 'checked' : ''}>
      <span>Aparece na lista ao registrar jogos<br><small>Desmarque para quem parou de jogar. Os jogos antigos continuam contando.</small></span></label>
    <div class="acoes"><button class="btn" type="submit">Salvar jogador</button></div>
    <div class="acoes">
      ${
        temJogos
          ? '<p class="nota">Este jogador tem jogos registrados, então não pode ser excluído. Desmarque a opção acima para tirá-lo da lista.</p>'
          : eqDele
            ? `<p class="nota">Este jogador está na ${esc(eqDele.nome)}. Tire ele da equipe antes de excluir.</p>`
            : '<button type="button" class="btn btn-perigo" data-acao="excluir">Excluir jogador</button>'
      }
    </div>
  </form>`;
  abrirFolha('Editar jogador', html, (el) => {
    const f = el.querySelector('form');
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nome = f.nome.value.trim();
      if (!nome) return;
      if (d.jogadores.some((x) => x.id !== id && x.nome.toLowerCase() === nome.toLowerCase()))
        return avisar('Já existe um jogador com esse nome.', true);
      const ativo = f.ativo.checked;
      const ok = await aplicar(
        (dd) => {
          const x = dd.jogadores.find((y) => y.id === id);
          x.nome = nome;
          x.ativo = ativo;
        },
        `Jogador: ${nome}`,
        'Jogador salvo.',
      );
      if (ok) fecharFolha();
    });
    el.querySelector('[data-acao="excluir"]')?.addEventListener('click', async () => {
      if (!confirm(`Excluir ${p.nome}?`)) return;
      const ok = await aplicar(
        (dd) => {
          dd.jogadores = dd.jogadores.filter((y) => y.id !== id);
        },
        `Remove jogador: ${p.nome}`,
        'Jogador excluído.',
      );
      if (ok) fecharFolha();
    });
  });
}

// ---------- folhas: jogo (admin) ----------
const VAGAS = ['A1', 'A2', 'B1', 'B2'];
const rotuloVaga = (v) => `Dupla ${v[0]}, jogador ${v[1]}`;

function abrirJogo(id) {
  const d = estado.dados;
  const existente = id ? d.jogos.find((j) => j.id === id) : null;
  const ativos = d.jogadores.filter((p) => p.ativo !== false);
  if (!existente && ativos.length < 4) {
    abrirFolha(
      'Registrar jogo',
      `<p>Você precisa de pelo menos 4 jogadores na lista para registrar um jogo.</p>
       <div class="acoes"><button class="btn" type="button" data-ir="jogadores">Cadastrar jogadores</button></div>`,
      (el) =>
        el.querySelector('[data-ir]').addEventListener('click', () => {
          fecharFolha();
          irPara('jogadores');
        }),
    );
    return;
  }
  const ultimo = ordenarJogos(d.jogos).at(-1);
  const j = existente || {
    data: ultimo && ultimo.data === hoje() ? ultimo.data : hoje(),
    a: ['', ''],
    b: ['', ''],
    placarA: '',
    placarB: '',
  };
  const vagas = { A1: j.a[0], A2: j.a[1], B1: j.b[0], B2: j.b[1] };
  let ativa = VAGAS.find((v) => !vagas[v]) || null;
  const usados = new Set(Object.values(vagas).filter(Boolean));
  const opcoes = [...d.jogadores]
    .filter((p) => p.ativo !== false || usados.has(p.id))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const alvo = d.grupo.pontos;

  const time = (letra, pts) => `<fieldset class="time"><legend>Dupla ${letra}</legend>
      <div class="slots" data-slots="${letra}"></div>
      <div class="placar-linha">
        <div class="stepper">
          <button type="button" class="passo" data-passo="${letra}" data-d="-1" aria-label="Menos um ponto para a dupla ${letra}">${ic.menos}</button>
          <input type="number" name="p${letra}" value="${pts}" min="0" max="99" inputmode="numeric" placeholder="0" aria-label="Pontos da dupla ${letra}">
          <button type="button" class="passo" data-passo="${letra}" data-d="1" aria-label="Mais um ponto para a dupla ${letra}">${ic.mais}</button>
        </div>
        <button type="button" class="atalho" data-venceu="${letra}" aria-label="Dupla ${letra} fez ${alvo}">${alvo} pts</button>
      </div>
    </fieldset>`;

  const html = `<form id="form-jogo" novalidate>
    <label class="campo"><span>Data</span><input type="date" name="data" value="${esc(j.data)}" required></label>
    <div class="confronto">${time('A', j.placarA)}<div class="vs" aria-hidden="true">contra</div>${time('B', j.placarB)}</div>
    ${d.equipes.length ? '<div class="escolha-titulo"><span>Equipes</span><small>Toque para preencher a dupla</small></div><div class="chips" id="chips-eq"></div>' : ''}
    <div class="escolha-titulo"><span>Jogadores</span><small id="dica-vaga" aria-live="polite"></small></div>
    <div class="chips" id="chips"></div>
    <p class="nota">Partida única até ${alvo} pontos${d.grupo.vantagem ? ', com vantagem de 2' : ''}.</p>
    <div class="erros" id="erros-jogo" hidden></div>
    <div class="acoes"><button class="btn" type="submit">${existente ? 'Salvar alterações' : 'Salvar jogo'}</button></div>
    ${existente ? '<div class="acoes"><button type="button" class="btn btn-perigo" data-acao="excluir">Excluir jogo</button></div>' : ''}
  </form>`;

  abrirFolha(existente ? 'Editar jogo' : 'Registrar jogo', html, (el) => {
    const f = el.querySelector('form');
    const errosEl = el.querySelector('#erros-jogo');

    const desenharVagas = () => {
      for (const letra of ['A', 'B']) {
        el.querySelector(`[data-slots="${letra}"]`).innerHTML = [1, 2]
          .map((n) => {
            const v = letra + n;
            const pid = vagas[v];
            const cls = `slot ${pid ? 'cheio' : ''} ${ativa === v ? 'ativo' : ''}`;
            return pid
              ? `<button type="button" class="${cls}" data-vaga="${v}" aria-label="${rotuloVaga(v)}: ${esc(nomeDe(pid))}. Toque para trocar">${avatar(
                  nomeDe(pid),
                  'av-p',
                )}<span>${esc(nomeDe(pid))}</span></button>`
              : `<button type="button" class="${cls}" data-vaga="${v}" aria-label="${rotuloVaga(v)}: vazio">Jogador ${n}</button>`;
          })
          .join('');
      }
      const ondeEsta = new Map(Object.entries(vagas).filter(([, p]) => p).map(([v, p]) => [p, v[0]]));
      el.querySelector('#chips').innerHTML = opcoes
        .map((p) => {
          const lado = ondeEsta.get(p.id);
          return `<button type="button" class="chip ${lado ? 'usado' : ''}" data-escolher="${esc(p.id)}" aria-pressed="${!!lado}">
            ${avatar(p.nome)}<span>${esc(p.nome)}</span>${lado ? `<span class="lado-tag">${lado}</span>` : ''}</button>`;
        })
        .join('');
      el.querySelector('#dica-vaga').textContent = ativa ? `Escolhendo: ${rotuloVaga(ativa)}` : 'Toque numa vaga para trocar';
      const caixaEq = el.querySelector('#chips-eq');
      if (caixaEq) {
        const eqA = equipeDoPar([vagas.A1, vagas.A2], d.equipes);
        const eqB = equipeDoPar([vagas.B1, vagas.B2], d.equipes);
        caixaEq.innerHTML = d.equipes
          .map((q) => {
            const lado = q.id === eqA ? 'A' : q.id === eqB ? 'B' : '';
            return `<button type="button" class="chip chip-eq ${lado ? 'usado' : ''}" data-escolher-equipe="${esc(q.id)}" aria-pressed="${!!lado}">
            ${seloEquipe(q)}<span>${esc(q.nome)}</span>${lado ? `<span class="lado-tag">${lado}</span>` : ''}</button>`;
          })
          .join('');
      }
    };
    desenharVagas();

    const ler = () => ({
      data: f.data.value,
      a: [vagas.A1, vagas.A2],
      b: [vagas.B1, vagas.B2],
      placarA: f.pA.value === '' ? NaN : Number(f.pA.value),
      placarB: f.pB.value === '' ? NaN : Number(f.pB.value),
    });
    const mostrarErros = (erros) => {
      errosEl.hidden = !erros.length;
      errosEl.innerHTML = erros.map((x) => `<p>${esc(x)}</p>`).join('');
    };

    el.addEventListener('click', (e) => {
      const vaga = e.target.closest('[data-vaga]');
      if (vaga) {
        const v = vaga.dataset.vaga;
        vagas[v] = '';
        ativa = v;
        desenharVagas();
        return;
      }
      const chipEq = e.target.closest('[data-escolher-equipe]');
      if (chipEq) {
        const q = d.equipes.find((x) => x.id === chipEq.dataset.escolherEquipe);
        const ladoAtual = ['A', 'B'].find((l) => equipeDoPar([vagas[l + '1'], vagas[l + '2']], d.equipes) === q.id);
        if (ladoAtual) {
          // tocar de novo na equipe tira ela do jogo
          vagas[ladoAtual + '1'] = vagas[ladoAtual + '2'] = '';
          ativa = ladoAtual + '1';
        } else {
          const vazio = (l) => !vagas[l + '1'] && !vagas[l + '2'];
          const lado = vazio('A') ? 'A' : vazio('B') ? 'B' : ativa ? ativa[0] : 'B';
          // tira os jogadores da equipe de onde estiverem antes de colocar no lado escolhido
          for (const v of VAGAS) if (q.jogadores.includes(vagas[v])) vagas[v] = '';
          vagas[lado + '1'] = q.jogadores[0];
          vagas[lado + '2'] = q.jogadores[1];
          ativa = VAGAS.find((v) => !vagas[v]) || null;
        }
        desenharVagas();
        if (!errosEl.hidden) mostrarErros(validarJogo(ler(), d.grupo));
        return;
      }
      const chip = e.target.closest('[data-escolher]');
      if (chip) {
        const pid = chip.dataset.escolher;
        const onde = VAGAS.find((v) => vagas[v] === pid);
        if (onde) {
          vagas[onde] = '';
          ativa = onde;
        } else if (ativa) {
          vagas[ativa] = pid;
          ativa = VAGAS.find((v) => !vagas[v]) || null;
        }
        desenharVagas();
        if (!errosEl.hidden) mostrarErros(validarJogo(ler(), d.grupo));
        return;
      }
      const passo = e.target.closest('[data-passo]');
      if (passo) {
        const inp = f['p' + passo.dataset.passo];
        const atual = inp.value === '' ? 0 : Number(inp.value);
        inp.value = Math.max(0, Math.min(99, atual + Number(passo.dataset.d)));
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        return;
      }
      const venceu = e.target.closest('[data-venceu]');
      if (venceu) {
        const l = venceu.dataset.venceu;
        f['p' + l].value = alvo;
        const outro = f['p' + (l === 'A' ? 'B' : 'A')];
        if (outro.value === '' || Number(outro.value) >= alvo) outro.value = '';
        outro.focus();
      }
    });

    f.addEventListener('input', () => {
      if (!errosEl.hidden) mostrarErros(validarJogo(ler(), d.grupo));
    });
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const novo = ler();
      // a equipe de cada lado: mantém a gravada se o par não mudou; senão, procura pela formação atual
      const equipeDoLado = (ids, idsAntes, eqAntes) =>
        existente && eqAntes && chaveDupla(ids[0], ids[1]) === chaveDupla(idsAntes[0], idsAntes[1])
          ? eqAntes
          : equipeDoPar(ids, d.equipes);
      novo.equipeA = equipeDoLado(novo.a, existente?.a || [], existente?.equipeA);
      novo.equipeB = equipeDoLado(novo.b, existente?.b || [], existente?.equipeB);
      const erros = validarJogo(novo, d.grupo);
      mostrarErros(erros);
      if (erros.length) return;
      const nomeLado = (ids, eqId) => equipePorId(eqId)?.nome || dupla(ids);
      const desc = `${nomeLado(novo.a, novo.equipeA)} ${novo.placarA} x ${novo.placarB} ${nomeLado(novo.b, novo.equipeB)}`;
      const idJogo = existente ? existente.id : novoId('j');
      estado.recem = idJogo;
      const ok = await aplicar(
        (dd) => {
          if (existente) Object.assign(dd.jogos.find((y) => y.id === existente.id), novo);
          else dd.jogos.push({ id: idJogo, ...novo, criadoEm: Date.now() });
        },
        `${existente ? 'Corrige jogo' : 'Jogo'} ${novo.data}: ${desc}`,
        existente ? 'Jogo atualizado.' : 'Jogo salvo.',
      );
      estado.recem = null;
      if (ok) fecharFolha();
    });
    el.querySelector('[data-acao="excluir"]')?.addEventListener('click', async () => {
      if (!confirm('Excluir este jogo? A tabela será recalculada.')) return;
      const ok = await aplicar(
        (dd) => {
          dd.jogos = dd.jogos.filter((y) => y.id !== existente.id);
        },
        `Remove jogo ${existente.data}: ${dupla(existente.a)} x ${dupla(existente.b)}`,
        'Jogo excluído.',
      );
      if (ok) fecharFolha();
    });
  });
}

// ---------- folhas: modo de edição ----------
function abrirAdmin() {
  if (estado.admin) return abrirConfigGrupo();

  if (store.modoLocal) {
    abrirFolha(
      'Modo de edição',
      `<p>Você está no modo local de teste: os dados ficam só neste navegador.</p>
       <div class="acoes"><button class="btn" type="button" data-acao="entrar">Ligar edição</button></div>`,
      (el) =>
        el.querySelector('[data-acao]').addEventListener('click', () => {
          store.entrarLocal();
          estado.admin = true;
          fecharFolha();
          render();
        }),
    );
    return;
  }

  const det = store.repoDetectado();
  const cfg = store.lerConfig() || {};
  const html = `<p>Só quem tem a chave de acesso do repositório consegue editar. Quem só olha a tabela não precisa fazer nada.</p>
  <form id="form-admin">
    <label class="campo"><span>Token do GitHub</span>
      <input type="password" name="token" required autocomplete="off" spellcheck="false" placeholder="github_pat_…">
      <small>Fica salvo só neste aparelho. Veja no README como criar.</small></label>
    <label class="campo"><span>Dono do repositório</span>
      <input type="text" name="owner" value="${esc(cfg.owner || det.owner)}" required autocomplete="off" spellcheck="false"></label>
    <label class="campo"><span>Nome do repositório</span>
      <input type="text" name="repo" value="${esc(cfg.repo || det.repo)}" required autocomplete="off" spellcheck="false"></label>
    <label class="campo"><span>Branch</span>
      <input type="text" name="branch" value="${esc(cfg.branch || 'main')}" required autocomplete="off" spellcheck="false"></label>
    <div class="erros" id="erros-admin" hidden></div>
    <div class="acoes"><button class="btn" type="submit">Entrar no modo de edição</button></div>
  </form>`;
  abrirFolha('Modo de edição', html, (el) => {
    const f = el.querySelector('form');
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nova = {
        token: f.token.value.trim(),
        owner: f.owner.value.trim(),
        repo: f.repo.value.trim(),
        branch: f.branch.value.trim() || 'main',
      };
      const btn = f.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.innerHTML = `${ic.giro}<span>Conferindo…</span>`;
      const erro = await store.testarConfig(nova);
      btn.disabled = false;
      btn.textContent = 'Entrar no modo de edição';
      const errosEl = el.querySelector('#erros-admin');
      if (erro) {
        errosEl.hidden = false;
        errosEl.innerHTML = `<p>${esc(erro)}</p>`;
        return;
      }
      store.salvarConfig(nova);
      estado.admin = true;
      fecharFolha();
      avisar('Modo de edição ligado neste aparelho.');
      await recarregar();
      render();
    });
  });
}

function abrirConfigGrupo() {
  const g = estado.dados.grupo;
  const html = `<form id="form-grupo">
    <label class="campo"><span>Nome da equipe</span>
      <input type="text" name="nome" value="${esc(g.nome)}" maxlength="50" required autocomplete="off"></label>
    <label class="campo"><span>Pontos para vencer</span>
      <input type="number" name="pontos" value="${g.pontos}" min="1" max="50" inputmode="numeric" required></label>
    <label class="check"><input type="checkbox" name="vantagem" ${g.vantagem ? 'checked' : ''}>
      <span>Jogo com vantagem<br><small>Se empatar perto do fim, segue até alguém abrir 2 pontos (ex.: 14 x 12).</small></span></label>
    <div class="acoes"><button class="btn" type="submit">Salvar configurações</button></div>
  </form>
  ${
    store.modoLocal
      ? ''
      : `<h3>Editar em outro aparelho</h3>
  <p class="nota">Crie um link e abra no outro aparelho: ele entra no modo de edição sem precisar do token. Quem tiver o link também consegue editar, então mande só para você mesmo.</p>
  <div class="acoes"><button type="button" class="btn btn-sec" data-acao="link">${ic.link}<span>Criar link de edição</span></button></div>
  <div id="link-gerado" hidden>
    <input type="text" id="link-texto" readonly aria-label="Link de edição" spellcheck="false">
    <div class="acoes"></div>
  </div>`
  }
  <h3>Cópia de segurança</h3>
  <p class="nota">Baixe todos os jogos e jogadores num arquivo.</p>
  <div class="acoes"><button type="button" class="btn btn-sec" data-acao="baixar">Baixar dados (.json)</button></div>
  <h3>Este aparelho</h3>
  <div class="acoes"><button type="button" class="btn btn-perigo" data-acao="sair">Sair do modo de edição</button></div>`;
  abrirFolha('Configurações', html, (el) => {
    const f = el.querySelector('form');
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nome = f.nome.value.trim();
      const pontos = parseInt(f.pontos.value, 10);
      if (!nome || !(pontos > 0)) return avisar('Preencha o nome e os pontos.', true);
      const vantagem = f.vantagem.checked;
      const ok = await aplicar(
        (dd) => {
          dd.grupo = { ...dd.grupo, nome, pontos, vantagem };
        },
        `Configurações: ${nome}`,
        'Configurações salvas.',
      );
      if (ok) fecharFolha();
    });
    el.querySelector('[data-acao="link"]')?.addEventListener('click', (e) => {
      const cfg = store.lerConfig();
      if (!cfg?.token) return avisar('Este aparelho não tem o token salvo.', true);
      const link = `${location.origin}${location.pathname}#entrar=${codificarAcesso(cfg)}`;
      const caixa = el.querySelector('#link-gerado');
      const campo = el.querySelector('#link-texto');
      campo.value = link;
      caixa.querySelector('.acoes').innerHTML =
        (navigator.share ? `<button type="button" class="btn" data-link="compartilhar">${ic.compartilhar}<span>Compartilhar</span></button>` : '') +
        `<button type="button" class="btn ${navigator.share ? 'btn-sec' : ''}" data-link="copiar">${ic.copiar}<span>Copiar link</span></button>`;
      caixa.hidden = false;
      e.currentTarget.closest('.acoes').hidden = true;
      campo.focus();
      campo.select();
      caixa.querySelector('[data-link="compartilhar"]')?.addEventListener('click', () =>
        navigator.share({ title: `Editar ${estado.dados.grupo.nome}`, url: link }).catch(() => {}),
      );
      caixa.querySelector('[data-link="copiar"]').addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(link);
        } catch {
          campo.select();
          document.execCommand('copy');
        }
        avisar('Link copiado. Abra no outro aparelho.');
      });
    });
    el.querySelector('[data-acao="baixar"]').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(estado.dados, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `copavolei-${hoje()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    el.querySelector('[data-acao="sair"]').addEventListener('click', () => {
      if (!confirm('Sair do modo de edição neste aparelho? O token será apagado daqui.')) return;
      if (store.modoLocal) store.sairLocal();
      else store.limparConfig();
      estado.admin = false;
      fecharFolha();
      render();
      avisar('Modo de edição desligado.');
    });
  });
}

// ---------- render e eventos ----------
const telas = { tabela: telaTabela, jogos: telaJogos, equipes: telaEquipes, jogadores: telaJogadores };

function render({ flip = false } = {}) {
  if (!estado.dados) return;
  const antes = flip ? capturarPosicoes() : null;
  renderTopo();
  $('#conteudo').innerHTML = telas[estado.aba]();
  if (flip) animarPosicoes(antes);
}

function irPara(aba) {
  if (aba === estado.aba) return;
  estado.aba = aba;
  history.replaceState(null, '', '#' + aba);
  const trocar = () => {
    render();
    window.scrollTo({ top: 0 });
  };
  if (document.startViewTransition && !semMovimento.matches) document.startViewTransition(trocar);
  else trocar();
}

document.querySelector('.abas').addEventListener('click', (e) => {
  const b = e.target.closest('[data-aba]');
  if (b) irPara(b.dataset.aba);
});
$('#btn-admin').addEventListener('click', abrirAdmin);
$('#fab').addEventListener('click', () => abrirJogo(null));

const conteudo = $('#conteudo');
conteudo.addEventListener('change', (e) => {
  if (e.target.id === 'periodo') {
    estado.periodo = e.target.value;
    render({ flip: true });
  }
});
conteudo.addEventListener('click', (e) => {
  const ir = e.target.closest('[data-ir]');
  if (ir) return irPara(ir.dataset.ir);
  if (e.target.closest('[data-acao="nova-equipe"]')) return abrirEquipe(null);
  const verEq = e.target.closest('[data-ver-equipe]');
  if (verEq) return abrirPerfilEquipe(verEq.dataset.verEquipe);
  const jg = e.target.closest('[data-jogo]');
  if (jg && estado.admin) return abrirJogo(jg.dataset.jogo);
  const jd = e.target.closest('[data-jogador]');
  if (jd) {
    if (estado.aba === 'jogadores' && estado.admin) return abrirEditarJogador(jd.dataset.jogador);
    return abrirPerfil(jd.dataset.jogador);
  }
});
conteudo.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.matches('tr[data-ver-equipe]')) abrirPerfilEquipe(e.target.dataset.verEquipe);
});
conteudo.addEventListener('submit', async (e) => {
  if (e.target.id !== 'form-add-jogador') return;
  e.preventDefault();
  const input = e.target.nome;
  const nome = input.value.trim();
  if (!nome) return;
  if (estado.dados.jogadores.some((p) => p.nome.toLowerCase() === nome.toLowerCase()))
    return avisar('Já existe um jogador com esse nome.', true);
  input.disabled = true;
  const ok = await aplicar(
    (dd) => {
      dd.jogadores.push({ id: novoId('p'), nome, ativo: true });
    },
    `Novo jogador: ${nome}`,
    `${nome} adicionado.`,
  );
  const novoInput = $('#form-add-jogador input');
  if (novoInput) {
    novoInput.disabled = false;
    if (!ok) novoInput.value = nome;
    novoInput.focus();
  }
});

/** Se o endereço traz #entrar=..., liga o modo de edição neste aparelho e apaga o link do endereço. */
async function entrarPorLink() {
  const m = location.hash.match(/^#entrar=([A-Za-z0-9_-]+)$/);
  if (!m) return;
  history.replaceState(null, '', location.pathname + location.search + '#' + estado.aba);
  if (store.modoLocal) return;
  const cfg = decodificarAcesso(m[1]);
  if (!cfg) return avisar('Este link de edição está incompleto. Gere outro nas Configurações.', true);
  avisar('Conferindo o link de edição…');
  const erro = await store.testarConfig(cfg);
  if (erro) return avisar(`O link de edição não funcionou: ${erro}`, true);
  store.salvarConfig(cfg);
  estado.admin = true;
  await recarregar();
  render();
  avisar('Modo de edição ligado neste aparelho.');
}

window.addEventListener('hashchange', () => {
  if (location.hash.startsWith('#entrar=')) return entrarPorLink();
  const a = lerAbaDaUrl();
  if (a !== estado.aba) irPara(a);
});

async function recarregar() {
  try {
    const primeira = !estado.dados;
    const novos = await store.carregar();
    const mudou = JSON.stringify(novos) !== JSON.stringify(estado.dados);
    estado.dados = novos;
    if (primeira || mudou) render({ flip: !primeira });
  } catch (e) {
    if (!estado.dados) {
      $('#nome-grupo').textContent = 'Copa Vôlei';
      $('#resumo').textContent = '';
      $('#conteudo').innerHTML = vazio(ic.alerta, 'Não foi possível carregar os dados', ' ' + e.message);
    }
  }
}

// Atualiza quando o app volta para a tela (ex.: amigo reabre o celular)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !estado.salvando && !folha.open) recarregar();
});

recarregar();
entrarPorLink();
