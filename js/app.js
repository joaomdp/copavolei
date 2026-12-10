import {
  novoId,
  sortearDuplas,
  parceirosQueFaltam,
  ordenarSorteios,
  validarJogo,
  classificacao,
  classificacaoDuplas,
  perfilJogador,
  filtrarPeriodo,
  periodosDisponiveis,
  ordenarJogos,
  sequenciaAtual,
  variacaoPosicoes,
  iniciais,
  codificarAcesso,
  decodificarAcesso,
  equipeDoPar,
  chaveDupla,
} from './logic.js?v=3c069f2f';
import * as store from './store.js?v=5f66fb63';

// ---------- estado ----------
const estado = {
  dados: null,
  aba: lerAbaDaUrl(),
  periodo: 'tudo',
  admin: store.souAdmin(),
  salvando: false,
  podioAnimado: false,
  recem: null, // id do jogo recém-salvo, para destacar
  sorteio: { presentes: null, pendente: null, animando: false },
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
  embaralhar: '<svg viewBox="0 0 24 24"><path d="M3 7h3c4 0 6 10 10 10h5M3 17h3c1.7 0 3-1.7 4.2-3.6M13.8 9.6C15 8 16.3 7 18 7h3"/><path d="M18 4l3 3-3 3M18 14l3 3-3 3"/></svg>',
  cadeira: '<svg viewBox="0 0 24 24"><path d="M7 3v9h10V3M5 12h14M7 12l-1 9M17 12l1 9M8 17h8"/></svg>',
  fogo: '<svg viewBox="0 0 24 24"><path d="M12 21c-4 0-7-2.7-7-6.5 0-3.2 2.3-5 3.5-7.5.6 1.6 1.6 2.5 2.5 3 0-3 1.5-5.5 4-7 0 3 4 5.6 4 11 0 4-3 7-7 7z"/></svg>',
};

function lerAbaDaUrl() {
  const a = location.hash.replace('#', '');
  if (a === 'duplas' || a === 'equipes') return 'sorteio'; // endereços antigos
  return ['tabela', 'jogos', 'sorteio', 'jogadores'].includes(a) ? a : 'tabela';
}

function nomeDe(id) {
  return estado.dados.jogadores.find((p) => p.id === id)?.nome ?? '(removido)';
}
function dupla(ids) {
  return ids.map(nomeDe).join(' e ');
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
  return `<button type="button" class="lider ${animar ? 'animar' : ''}" data-jogador="${esc(l.id)}">
    <span class="lider-topo"><span class="tag">${ic.trofeu}1º lugar${esc(sufixo)}</span>${forma(l.forma)}</span>
    <span class="lider-corpo">
      ${avatar(l.nome, 'av-lider')}
      <span class="lider-txt"><strong>${esc(l.nome)}</strong><span>${plural(l.j, 'jogo', 'jogos')}</span></span>
    </span>
    <span class="lider-nums">
      <span><b data-conta="${l.v}">${l.v}</b><small>vitórias</small></span>
      <span><b data-conta="${l.d}">${l.d}</b><small>derrotas</small></span>
      <span><b data-conta="${l.j}">${l.j}</b><small>jogos</small></span>
    </span>
  </button>`;
}

function numerosTemporada(jogos, linhas) {
  if (!jogos.length) return '';
  const rodadas = new Set(jogos.map((j) => j.data)).size;
  const duplas = new Set(jogos.flatMap((j) => [chaveDupla(...j.a), chaveDupla(...j.b)])).size;
  const bloco = (icone, valor, rotulo, extra = '') =>
    `<div class="num">${icone}<b>${valor}</b><span>${rotulo}</span>${extra ? `<small>${esc(extra)}</small>` : ''}</div>`;
  return `<h3 class="subtitulo">Temporada</h3>
  <div class="numeros">
    ${bloco(ic.bola, jogos.length, jogos.length === 1 ? 'jogo' : 'jogos')}
    ${bloco(ic.calendario, rodadas, rodadas === 1 ? 'rodada' : 'rodadas')}
    ${bloco(ic.pessoas, duplas, 'duplas diferentes')}
    ${bloco(ic.trofeu, linhas[0].v, 'mais vitórias', linhas[0].nome)}
  </div>`;
}

function telaTabela() {
  const d = estado.dados;
  const jogos = filtrarPeriodo(d.jogos, estado.periodo);
  const linhas = classificacao(jogos, d.jogadores);
  const varia = variacaoPosicoes(jogos, d.jogadores);
  const topo = `<div class="secao-topo"><h2>Classificação</h2>${seletorPeriodo()}</div>`;
  if (!linhas.length)
    return (
      topo +
      vazio(
        ic.bola,
        'A tabela aparece depois do primeiro jogo',
        estado.admin
          ? d.jogadores.filter((p) => p.ativo !== false).length < 4
            ? ' Cadastre pelo menos 4 jogadores na aba Jogadores.'
            : ' Sorteie as duplas na aba Sorteio e registre o primeiro placar.'
          : ' Ainda não há placares registrados.',
      )
    );
  const sufixo = estado.periodo === 'tudo' ? '' : ` em ${nomeMes(estado.periodo).toLowerCase()}`;

  const datas = [...new Set(jogos.map((j) => j.data))].sort();
  const ultima = datas.at(-1);
  const daRodada = ordenarJogos(jogos.filter((j) => j.data === ultima));
  const rodada = `<section class="dia-bloco">
      <header class="dia"><h3>Última rodada</h3><button type="button" class="link-mais" data-ir="jogos">Ver todos os jogos</button></header>
      <p class="dia-data">${esc(nomeDia(ultima))}</p>
      <div class="jogos-grade">${daRodada.map(cardJogo).join('')}</div>
    </section>`;

  return `${topo}
  ${cartaoLider(linhas[0], sufixo)}
  <section class="cartao cartao-tabela">
  <div class="tabela-wrap"><table>
    <thead><tr>
      <th class="c-pos" scope="col"><span aria-label="Posição">#</span></th>
      <th class="c-nome" scope="col">Jogador</th>
      <th scope="col"><abbr title="Jogos">J</abbr></th>
      <th scope="col"><abbr title="Vitórias">V</abbr></th>
      <th scope="col"><abbr title="Derrotas">D</abbr></th>
      <th class="so-medio c-ult" scope="col">Últimos</th>
    </tr></thead>
    <tbody>
    ${linhas
      .map(
        (l, i) => `<tr data-jogador="${esc(l.id)}" data-flip="${esc(l.id)}" class="${i === 0 ? 'lider-linha' : ''}" tabindex="0">
        <td class="c-pos"><span class="pos-n">${i + 1}</span>${marcaVariacao(varia.get(l.id))}</td>
        <td class="c-nome"><span class="linha-nome">${avatar(l.nome, 'av-p')}<span class="jog-nome">${esc(l.nome)}</span></span></td>
        <td>${l.j}</td>
        <td class="c-v">${l.v}</td>
        <td class="c-d">${l.d}</td>
        <td class="so-medio c-ult">${forma(l.forma)}</td>
      </tr>`,
      )
      .join('')}
    </tbody>
  </table></div>
  </section>
  <p class="nota">Ordem: mais vitórias; no empate, menos derrotas. As setas mostram quanto cada um subiu ou caiu na última rodada.</p>
  ${rodada}
  ${numerosTemporada(jogos, linhas)}`;
}

function cardJogo(j, i) {
  const aV = j.placarA > j.placarB;
  const lado = (ids, venceu, qual) =>
    `<span class="lado lado-${qual} ${venceu ? 'venceu' : ''}">${parAvatares(ids, '')}<span class="nomes">${ids
      .map((id) => `<strong>${esc(nomeDe(id))}</strong>`)
      .join('')}</span></span>`;
  const tag = estado.admin ? 'button type="button"' : 'div';
  const fim = estado.admin ? 'button' : 'div';
  const recem = estado.recem === j.id ? 'recem' : '';
  return `<${tag} class="placar ${estado.admin ? 'editavel' : ''} ${recem}" data-jogo="${esc(j.id)}" data-flip="j-${esc(j.id)}"
      aria-label="${esc(dupla(j.a))} ${j.placarA} a ${j.placarB} ${esc(dupla(j.b))}${estado.admin ? '. Editar' : ''}">
    ${lado(j.a, aV, 'a')}
    <span class="placar-centro" aria-hidden="true">
      <small>Jogo ${i + 1}</small>
      <span class="pts-linha"><b class="${aV ? 'ganhou' : ''}">${j.placarA}</b><i>:</i><b class="${aV ? '' : 'ganhou'}">${j.placarB}</b></span>
    </span>
    ${lado(j.b, !aV, 'b')}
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
        estado.admin ? ' Sorteie as duplas e toque em "Registrar jogo" para lançar o primeiro placar.' : ' Os placares aparecem aqui.',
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

// ---------- sorteio das duplas ----------
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const idsAtivos = () => estado.dados.jogadores.filter((p) => p.ativo !== false).map((p) => p.id);
function ultimoSorteio() {
  return ordenarSorteios(estado.dados.sorteios).at(-1) ?? null;
}

function cartaoDupla(par, i, oculto = false) {
  const av = (id) => `<span class="av" aria-hidden="true">${oculto ? '?' : esc(iniciais(nomeDe(id)))}</span>`;
  const nome = (id) => `<strong>${oculto ? '?' : esc(nomeDe(id))}</strong>`;
  return `<li class="dupla-card ${oculto ? 'oculta' : ''}" data-flip="s-${esc(par.join('-'))}">
    <span class="dupla-n" aria-hidden="true">${i + 1}</span>
    <span class="av-par">${av(par[0])}${av(par[1])}</span>
    <span class="dupla-nomes">${nome(par[0])}<i>e</i>${nome(par[1])}</span>
  </li>`;
}

function listaDuplas(s, pendente) {
  return `<h3 class="subtitulo">${pendente ? 'Duplas sorteadas' : `Duplas de ${esc(diaMes(s.data))}`}</h3>
    <ol class="duplas-grade">${s.duplas.map((par, i) => cartaoDupla(par, i)).join('')}</ol>
    ${s.fora?.length ? `<p class="fora">${ic.cadeira}<span>Fica de fora nesta rodada: <strong>${esc(s.fora.map(nomeDe).join(', '))}</strong></span></p>` : ''}
    ${
      pendente && s.repetidas
        ? `<p class="nota">Faltou gente para cumprir a regra sem repetir: ${plural(s.repetidas, 'dupla repete', 'duplas repetem')} parceiro deste ciclo.</p>`
        : ''
    }
    ${
      pendente
        ? `<div class="acoes"><button type="button" class="btn" data-acao="salvar-sorteio">${ic.ok}<span>Salvar duplas</span></button>
           <button type="button" class="btn btn-sec" data-acao="descartar-sorteio">Descartar</button></div>`
        : estado.admin
          ? `<div class="acoes"><button type="button" class="btn btn-perigo" data-acao="apagar-sorteio">Apagar este sorteio</button></div>`
          : ''
    }`;
}

function telaSorteio() {
  const d = estado.dados;
  const st = estado.sorteio;
  const ativos = d.jogadores.filter((p) => p.ativo !== false).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const ids = ativos.map((p) => p.id);
  if (!st.presentes) st.presentes = new Set(ids);
  for (const id of [...st.presentes]) if (!ids.includes(id)) st.presentes.delete(id);
  const nPresentes = st.presentes.size;
  const salvo = ultimoSorteio();
  const mostrado = st.pendente ?? salvo;

  const texto = st.pendente
    ? 'Duplas sorteadas. Salve para valer na rodada.'
    : salvo
      ? `Último sorteio: ${nomeDia(salvo.data)}`
      : estado.admin
        ? 'Marque quem joga hoje e sorteie as duplas.'
        : 'As duplas da rodada aparecem aqui depois do sorteio.';

  let html = `<div class="secao-topo"><h2>Sorteio</h2></div>
  <section class="palco">
    <div class="bola-sorteio" id="bola-sorteio" aria-hidden="true">
      <span class="bola-pulo">${bolaHD()}</span>
      <span class="sombra-bola"></span>
    </div>
    <p class="palco-txt" id="palco-txt" aria-live="polite">${esc(texto)}</p>
    ${
      estado.admin
        ? `<button type="button" class="btn btn-sortear" data-acao="sortear" ${nPresentes < 2 ? 'disabled' : ''}>${ic.embaralhar}<span>${
            st.pendente ? 'Sortear de novo' : 'Sortear duplas'
          }</span></button>`
        : ''
    }
  </section>`;

  if (estado.admin)
    html += `<h3 class="subtitulo">Quem joga hoje</h3>
    <div class="chips" id="presenca">${ativos
      .map((p) => {
        const sim = st.presentes.has(p.id);
        return `<button type="button" class="chip ${sim ? 'marcado' : 'desmarcado'}" data-presenca="${esc(p.id)}" aria-pressed="${sim}">${avatar(
          p.nome,
        )}<span>${esc(p.nome)}</span></button>`;
      })
      .join('')}</div>
    <p class="nota">${plural(nPresentes, 'presente', 'presentes')}${nPresentes % 2 ? ', então uma pessoa fica de fora' : ''}. Toque num nome para tirar ou pôr.</p>`;

  html += `<div id="resultado">${mostrado ? listaDuplas(mostrado, !!st.pendente) : ''}</div>`;

  if (d.sorteios.length && ids.length > 2) {
    const faltam = parceirosQueFaltam(d.sorteios, ids);
    const total = ids.length - 1;
    html += `<h3 class="subtitulo">Ciclo de parceiros</h3>
    <ul class="lista ciclo">${ativos
      .map((p) => {
        const f = faltam.get(p.id) ?? [];
        const feitos = total - f.length;
        return `<li><div class="item">${avatar(p.nome)}<span class="item-princ"><strong>${esc(p.nome)}</strong>
          <small>${f.length === total ? 'Ciclo novo: pode cair com qualquer um' : `Falta jogar com ${esc(f.map(nomeDe).join(', '))}`}</small></span>
          <span class="ciclo-n" aria-label="${feitos} de ${total} parceiros">${feitos}<small>/${total}</small></span></div></li>`;
      })
      .join('')}</ul>
    <p class="nota">Ninguém repete parceiro antes de jogar uma rodada com cada um dos outros. Quando completa, o ciclo recomeça.</p>`;
  }
  return html;
}

async function sortear() {
  const st = estado.sorteio;
  if (st.animando) return;
  const d = estado.dados;
  const presentes = [...st.presentes];
  if (presentes.length < 2) return avisar('Marque pelo menos 2 jogadores.', true);
  // um sorteio já salvo para hoje não entra no histórico: o novo vai substituí-lo
  const historico = d.sorteios.filter((s) => s.data !== hoje());
  const r = sortearDuplas(presentes, historico, idsAtivos());
  st.pendente = { data: hoje(), ...r };
  if (semMovimento.matches) return render();

  st.animando = true;
  const bola = $('#bola-sorteio');
  const res = $('#resultado');
  const btn = $('[data-acao="sortear"]');
  if (btn) btn.disabled = true;
  bola.classList.add('girando');
  $('#palco-txt').textContent = 'Sorteando…';
  res.innerHTML = `<h3 class="subtitulo">Duplas sorteadas</h3><ol class="duplas-grade">${r.duplas
    .map((par, i) => cartaoDupla(par, i, true))
    .join('')}</ol>`;
  await esperar(1200);
  const nomes = presentes.map(nomeDe);
  const sorteado = () => nomes[Math.floor(Math.random() * nomes.length)];
  const cartoes = [...res.querySelectorAll('.dupla-card')];
  for (const [i, li] of cartoes.entries()) {
    if (!li.isConnected) break;
    li.classList.remove('oculta');
    li.classList.add('rolando');
    const fortes = li.querySelectorAll('strong');
    const avs = li.querySelectorAll('.av');
    for (let k = 0; k < 9; k++) {
      fortes.forEach((s) => (s.textContent = sorteado()));
      await esperar(55 + k * 6);
    }
    r.duplas[i].forEach((id, n) => {
      fortes[n].textContent = nomeDe(id);
      avs[n].textContent = iniciais(nomeDe(id));
    });
    li.classList.remove('rolando');
    li.classList.add('revelada');
    await esperar(260);
  }
  bola.classList.remove('girando');
  st.animando = false;
  if (estado.aba === 'sorteio') render();
}

/** Bola do sorteio em vetor: 6 grupos de 3 gomos que giram, com luz e sombra paradas por cima. */
function bolaHD() {
  const R = 96, C = 100, rad = (g) => (g * Math.PI) / 180;
  const pt = (ang, dist) => [C + dist * Math.cos(rad(ang)), C + dist * Math.sin(rad(ang))].map((n) => n.toFixed(2)).join(' ');
  const borda = (a) => pt(a, R);
  const ctrl = (a) => pt(a - 28, R * 0.5);
  const gomo = (a, b) => `M${C} ${C}Q${ctrl(a)} ${borda(a)}A${R} ${R} 0 0 1 ${borda(b)}Q${ctrl(b)} ${C} ${C}Z`;
  const costura = (a) => `M${C} ${C}Q${ctrl(a)} ${borda(a)}`;
  const cores = [['#F8CF2A', '#FFDD4F', '#EDBE12'], ['#1F5FC4', '#2C70D8', '#1A53AE']];
  let gomos = '', finas = '', grossas = '';
  for (let g = 0; g < 6; g++) {
    const a = 3 + g * 60;
    for (let k = 0; k < 3; k++) gomos += `<path d="${gomo(a + k * 20, a + (k + 1) * 20)}" fill="${cores[g % 2][k]}"/>`;
    grossas += costura(a);
    finas += costura(a + 20) + costura(a + 40);
  }
  return `<svg class="bola-hd" viewBox="0 0 200 200" width="140" height="140" aria-hidden="true">
    <defs>
      <clipPath id="bhd-c"><circle cx="${C}" cy="${C}" r="${R}"/></clipPath>
      <radialGradient id="bhd-luz" cx="34%" cy="28%" r="80%">
        <stop offset="0" stop-color="#fff" stop-opacity=".42"/>
        <stop offset=".35" stop-color="#fff" stop-opacity=".06"/>
        <stop offset=".7" stop-color="#000" stop-opacity=".1"/>
        <stop offset="1" stop-color="#000" stop-opacity=".42"/>
      </radialGradient>
      <radialGradient id="bhd-brilho" cx="50%" cy="50%" r="50%">
        <stop offset="0" stop-color="#fff" stop-opacity=".85"/>
        <stop offset="1" stop-color="#fff" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <g clip-path="url(#bhd-c)">
      <g class="bola-gomos">${gomos}
        <path d="${finas}" fill="none" stroke="#0E2A33" stroke-opacity=".28" stroke-width="1.2"/>
        <path d="${grossas}" fill="none" stroke="#0E2A33" stroke-opacity=".6" stroke-width="2.2"/>
      </g>
      <circle cx="${C}" cy="${C}" r="${R}" fill="url(#bhd-luz)"/>
      <ellipse cx="68" cy="56" rx="26" ry="17" transform="rotate(-32 68 56)" fill="url(#bhd-brilho)" opacity=".75"/>
    </g>
    <circle cx="${C}" cy="${C}" r="${R - 0.8}" fill="none" stroke="#0E2A33" stroke-width="2.4"/>
  </svg>`;
}

async function salvarSorteio() {
  const p = estado.sorteio.pendente;
  if (!p) return;
  const doDia = estado.dados.sorteios.find((s) => s.data === p.data);
  if (doDia && !confirm('Já existe um sorteio de hoje. Trocar pelas duplas novas?')) return;
  const ok = await aplicar(
    (dd) => {
      dd.sorteios = dd.sorteios.filter((s) => s.data !== p.data);
      dd.sorteios.push({ id: novoId('s'), data: p.data, duplas: p.duplas, fora: p.fora, criadoEm: Date.now() });
    },
    `Sorteio ${p.data}: ${p.duplas.map(dupla).join(' / ')}`,
    'Duplas salvas.',
  );
  if (ok) {
    estado.sorteio.pendente = null;
    render();
  }
}

async function apagarSorteio() {
  const s = ultimoSorteio();
  if (!s || !confirm(`Apagar o sorteio de ${diaMes(s.data)}? O ciclo de parceiros volta para antes dele.`)) return;
  await aplicar(
    (dd) => {
      dd.sorteios = dd.sorteios.filter((x) => x.id !== s.id);
    },
    `Remove sorteio ${s.data}`,
    'Sorteio apagado.',
  );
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
    return `<li data-flip="p-${esc(p.id)}"><button type="button" class="item ${p.ativo === false ? 'inativo' : ''}" data-jogador="${esc(p.id)}">
      <span class="pos">${l ? l.pos : '–'}</span>
      ${avatar(p.nome)}
      <span class="item-princ"><strong>${esc(p.nome)}</strong>
        <small>${l ? plural(l.j, 'jogo', 'jogos') : 'ainda não jogou'}</small></span>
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
      <p class="nota">Ordem: mais vitórias; no empate, menos derrotas. Soma os jogos com qualquer parceiro.</p>`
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
          <small>${plural(l.j, 'jogo', 'jogos')} juntos</small></span>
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
  }${
    p.ativo === false ? '<br>Fora da lista de jogos' : ''
  }</p></div>`;
  if (l) {
    html += `<div class="stats stats-3">
      <div class="stat"><b data-conta="${l.j}">${l.j}</b><span>jogos</span></div>
      <div class="stat"><b class="saldo-pos" data-conta="${l.v}">${l.v}</b><span>vitórias</span></div>
      <div class="stat"><b class="saldo-neg" data-conta="${l.d}">${l.d}</b><span>derrotas</span></div>
    </div>`;
    if (seq && seq.n >= 2)
      html += `<div class="destaque-seq ${seq.tipo === 'D' ? 'ruim' : ''}">${seq.tipo === 'V' ? ic.fogo : ''}<span>${
        seq.tipo === 'V' ? `Sequência de ${seq.n} vitórias seguidas` : `Vem de ${seq.n} derrotas seguidas`
      }</span></div>`;
    html += `<h3>Parceiros</h3><ul class="lista">${perfil.parceiros
      .map(
        (x) => `<li><div class="item">${avatar(nomeDe(x.id), 'av-p')}<span class="item-princ"><strong>${esc(nomeDe(x.id))}</strong>
          <small>${plural(x.j, 'jogo', 'jogos')} juntos</small></span>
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
  // duplas do sorteio da mesma data (ou o último), para preencher um lado com um toque
  const sorteioDoJogo = d.sorteios.find((s) => s.data === j.data) ?? ultimoSorteio();
  const pares = (sorteioDoJogo?.duplas ?? []).map((par, i) => ({ id: 'par' + i, jogadores: par }));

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
    ${pares.length ? '<div class="escolha-titulo"><span>Duplas do sorteio</span><small>Toque para preencher um lado</small></div><div class="chips" id="chips-eq"></div>' : ''}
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
        const eqA = equipeDoPar([vagas.A1, vagas.A2], pares);
        const eqB = equipeDoPar([vagas.B1, vagas.B2], pares);
        caixaEq.innerHTML = pares
          .map((q) => {
            const lado = q.id === eqA ? 'A' : q.id === eqB ? 'B' : '';
            return `<button type="button" class="chip chip-eq ${lado ? 'usado' : ''}" data-escolher-equipe="${esc(q.id)}" aria-pressed="${!!lado}">
            ${parAvatares(q.jogadores)}<span>${esc(dupla(q.jogadores))}</span>${lado ? `<span class="lado-tag">${lado}</span>` : ''}</button>`;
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
        const q = pares.find((x) => x.id === chipEq.dataset.escolherEquipe);
        const ladoAtual = ['A', 'B'].find((l) => equipeDoPar([vagas[l + '1'], vagas[l + '2']], pares) === q.id);
        if (ladoAtual) {
          // tocar de novo na dupla tira ela do jogo
          vagas[ladoAtual + '1'] = vagas[ladoAtual + '2'] = '';
          ativa = ladoAtual + '1';
        } else {
          const vazio = (l) => !vagas[l + '1'] && !vagas[l + '2'];
          const lado = vazio('A') ? 'A' : vazio('B') ? 'B' : ativa ? ativa[0] : 'B';
          // tira os jogadores da dupla de onde estiverem antes de colocar no lado escolhido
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
      const erros = validarJogo(novo, d.grupo);
      mostrarErros(erros);
      if (erros.length) return;
      const desc = `${dupla(novo.a)} ${novo.placarA} x ${novo.placarB} ${dupla(novo.b)}`;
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
    <label class="campo"><span>Nome do grupo</span>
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
const telas = { tabela: telaTabela, jogos: telaJogos, sorteio: telaSorteio, jogadores: telaJogadores };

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
  const acao = e.target.closest('[data-acao]')?.dataset.acao;
  if (acao === 'sortear') return sortear();
  if (acao === 'salvar-sorteio') return salvarSorteio();
  if (acao === 'apagar-sorteio') return apagarSorteio();
  if (acao === 'descartar-sorteio') {
    estado.sorteio.pendente = null;
    return render();
  }
  const pres = e.target.closest('[data-presenca]');
  if (pres && !estado.sorteio.animando) {
    const ps = estado.sorteio.presentes;
    ps.has(pres.dataset.presenca) ? ps.delete(pres.dataset.presenca) : ps.add(pres.dataset.presenca);
    return render();
  }
  const jg = e.target.closest('[data-jogo]');
  if (jg && estado.admin) return abrirJogo(jg.dataset.jogo);
  const jd = e.target.closest('[data-jogador]');
  if (jd) {
    if (estado.aba === 'jogadores' && estado.admin) return abrirEditarJogador(jd.dataset.jogador);
    return abrirPerfil(jd.dataset.jogador);
  }
});
conteudo.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.matches('tr[data-jogador]')) abrirPerfil(e.target.dataset.jogador);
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
