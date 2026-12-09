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
} from './logic.js';
import * as store from './store.js';

// ---------- estado ----------
const estado = {
  dados: null,
  aba: lerAbaDaUrl(),
  periodo: 'tudo',
  admin: store.souAdmin(),
  salvando: false,
};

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
const dataCurta = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
const nomeMes = (ym) => {
  const s = new Date(ym + '-15T12:00:00').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1);
};
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

const icones = {
  cadeado:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  lapis:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M14 6l4 4"/></svg>',
};

function lerAbaDaUrl() {
  const a = location.hash.replace('#', '');
  return ['tabela', 'jogos', 'duplas', 'jogadores'].includes(a) ? a : 'tabela';
}

function nomeDe(id) {
  return estado.dados.jogadores.find((p) => p.id === id)?.nome ?? '(removido)';
}
function dupla(ids) {
  return ids.map(nomeDe).join(' e ');
}

let timerAviso;
function avisar(msg, erro = false) {
  const el = $('#aviso');
  el.textContent = msg;
  el.classList.toggle('erro', erro);
  el.classList.add('mostrar');
  clearTimeout(timerAviso);
  timerAviso = setTimeout(() => el.classList.remove('mostrar'), erro ? 6000 : 3500);
}

// ---------- gravação ----------
/**
 * Aplica uma mudança e grava. Se a gravação falhar, desfaz a mudança.
 * `mudar` recebe uma cópia dos dados e a altera.
 */
async function aplicar(mudar, mensagem, okMsg) {
  if (estado.salvando) return false;
  const antes = estado.dados;
  const copia = structuredClone(antes);
  mudar(copia);
  estado.dados = copia;
  estado.salvando = true;
  marcarSalvando(true);
  try {
    await store.salvar(copia, mensagem);
    render();
    avisar(store.modoLocal ? okMsg : `${okMsg} Os outros veem em cerca de 1 minuto.`);
    return true;
  } catch (e) {
    estado.dados = antes;
    render();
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
  if (s) {
    if (on) {
      s.dataset.txt = s.textContent;
      s.textContent = 'Salvando…';
    } else if (s.dataset.txt) s.textContent = s.dataset.txt;
  }
}

// ---------- folha (dialog) ----------
const folha = $('#folha');
function abrirFolha(titulo, html, aoMontar) {
  $('#folha-titulo').textContent = titulo;
  $('#folha-corpo').innerHTML = html;
  if (!folha.open) folha.showModal();
  aoMontar?.($('#folha-corpo'));
}
function fecharFolha() {
  if (folha.open) folha.close();
}
folha.addEventListener('click', (e) => {
  if (e.target === folha || e.target.closest('[data-fechar]')) fecharFolha();
});

// ---------- topo, abas, fab ----------
function renderTopo() {
  const d = estado.dados;
  $('#nome-grupo').textContent = d.grupo.nome;
  document.title = d.grupo.nome;
  const datas = new Set(d.jogos.map((j) => j.data));
  $('#resumo').textContent = d.jogos.length
    ? `${plural(d.jogos.length, 'jogo', 'jogos')} em ${plural(datas.size, 'dia', 'dias')}, ${plural(
        d.jogadores.filter((p) => p.ativo !== false).length,
        'jogador',
        'jogadores',
      )}`
    : 'Nenhum jogo registrado ainda';
  const b = $('#btn-admin');
  b.innerHTML = estado.admin ? icones.lapis : icones.cadeado;
  b.classList.toggle('ativo', estado.admin);
  b.setAttribute('aria-label', estado.admin ? 'Modo de edição ligado: configurações' : 'Entrar no modo de edição');
  b.title = b.getAttribute('aria-label');

  document.querySelectorAll('.aba').forEach((a) => {
    if (a.dataset.aba === estado.aba) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  $('#fab').hidden = !(estado.admin && (estado.aba === 'jogos' || estado.aba === 'tabela'));
}

function seletorPeriodo() {
  const ps = periodosDisponiveis(estado.dados.jogos);
  if (estado.periodo !== 'tudo' && !ps.includes(estado.periodo)) estado.periodo = 'tudo';
  if (ps.length < 2) return '';
  return `<label><span class="sr" hidden>Período</span>
    <select class="periodo" id="periodo" aria-label="Período">
      <option value="tudo">Todos os jogos</option>
      ${ps.map((p) => `<option value="${p}" ${p === estado.periodo ? 'selected' : ''}>${nomeMes(p)}</option>`).join('')}
    </select></label>`;
}

function vazio(titulo, texto) {
  return `<div class="vazio"><strong>${esc(titulo)}</strong>${esc(texto)}</div>`;
}

function forma(f) {
  return `<span class="forma" aria-label="Últimos: ${f.map((x) => (x === 'V' ? 'vitória' : 'derrota')).join(', ')}">${f
    .map((x) => `<i class="${x === 'V' ? 'v' : ''}"></i>`)
    .join('')}</span>`;
}

// ---------- telas ----------
function telaTabela() {
  const jogos = filtrarPeriodo(estado.dados.jogos, estado.periodo);
  const linhas = classificacao(jogos, estado.dados.jogadores);
  const topo = `<div class="secao-topo"><h2>Classificação</h2>${seletorPeriodo()}</div>`;
  if (!linhas.length)
    return (
      topo +
      vazio(
        'A tabela aparece depois do primeiro jogo',
        estado.admin
          ? estado.dados.jogadores.length < 4
            ? ' Cadastre pelo menos 4 jogadores na aba Jogadores.'
            : ' Toque em "Registrar jogo" para lançar o primeiro placar.'
          : ' Ainda não há placares registrados.',
      )
    );
  return `${topo}
  <div class="tabela-wrap"><table>
    <thead><tr>
      <th class="c-pos" scope="col"><span aria-label="Posição">#</span></th>
      <th class="c-nome" scope="col">Jogador</th>
      <th scope="col" title="Vitórias">V</th>
      <th scope="col" title="Jogos">J</th>
      <th class="so-largo" scope="col" title="Derrotas">D</th>
      <th scope="col" title="Aproveitamento">%</th>
      <th class="so-largo" scope="col" title="Pontos feitos">PF</th>
      <th class="so-largo" scope="col" title="Pontos sofridos">PS</th>
      <th scope="col" title="Saldo de pontos">SP</th>
      <th class="so-largo" scope="col">Últimos</th>
    </tr></thead>
    <tbody>
    ${linhas
      .map(
        (l, i) => `<tr data-jogador="${esc(l.id)}" class="${i === 0 ? 'lider' : ''}" tabindex="0">
        <td class="c-pos">${i + 1}</td>
        <td class="c-nome">${esc(l.nome)}</td>
        <td class="c-v">${l.v}</td>
        <td>${l.j}</td>
        <td class="so-largo">${l.d}</td>
        <td>${pct(l.aprov)}</td>
        <td class="so-largo">${l.pp}</td>
        <td class="so-largo">${l.pc}</td>
        <td class="${l.saldo > 0 ? 'saldo-pos' : l.saldo < 0 ? 'saldo-neg' : ''}">${sinal(l.saldo)}</td>
        <td class="so-largo">${forma(l.forma)}</td>
      </tr>`,
      )
      .join('')}
    </tbody>
  </table></div>
  <p class="nota">Ordem: vitórias, aproveitamento, saldo de pontos e pontos feitos. Toque em um jogador para ver os detalhes.</p>`;
}

function cardJogo(j) {
  const aV = j.placarA > j.placarB;
  const lado = (ids, pts, venceu) => `<span class="lado ${venceu ? 'venceu' : ''}">
      <span class="marca"></span><span class="nomes">${esc(dupla(ids))}</span><span class="pts">${pts}</span></span>`;
  const tag = estado.admin ? 'button type="button"' : 'div';
  const fim = estado.admin ? 'button' : 'div';
  return `<${tag} class="placar ${estado.admin ? 'editavel' : ''}" data-jogo="${esc(j.id)}"
      aria-label="${esc(dupla(j.a))} ${j.placarA} a ${j.placarB} ${esc(dupla(j.b))}${estado.admin ? '. Editar' : ''}">
    ${lado(j.a, j.placarA, aV)}${lado(j.b, j.placarB, !aV)}
  </${fim}>`;
}

function telaJogos() {
  const jogos = filtrarPeriodo(estado.dados.jogos, estado.periodo);
  const topo = `<div class="secao-topo"><h2>Jogos</h2>${seletorPeriodo()}</div>`;
  if (!jogos.length)
    return (
      topo +
      vazio(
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
        ([data, lista]) => `<section>
      <div class="dia"><h3>${esc(nomeDia(data))}</h3><span>${plural(lista.length, 'jogo', 'jogos')}</span></div>
      <div class="jogos-grade">${lista.map(cardJogo).join('')}</div></section>`,
      )
      .join('')
  );
}

function telaDuplas() {
  const jogos = filtrarPeriodo(estado.dados.jogos, estado.periodo);
  const linhas = classificacaoDuplas(jogos, estado.dados.jogadores);
  const topo = `<div class="secao-topo"><h2>Duplas</h2>${seletorPeriodo()}</div>`;
  if (!linhas.length) return topo + vazio('Nenhuma dupla jogou ainda', ' Cada combinação de parceiros aparece aqui.');
  return `${topo}<ul class="lista">${linhas
    .map(
      (l, i) => `<li><div class="item">
      <span class="pos">${i + 1}</span>
      <span class="item-princ"><strong>${esc(l.nomes.join(' e '))}</strong>
        <small>${plural(l.j, 'jogo', 'jogos')}, ${pct(l.aprov)} de aproveitamento, saldo ${sinal(l.saldo)}</small></span>
      <span class="item-num">${l.v}<small>V</small> ${l.d}<small>D</small></span>
    </div></li>`,
    )
    .join('')}</ul>
  <p class="nota">Toda combinação de parceiros conta como uma dupla, mesmo que tenha jogado uma vez só.</p>`;
}

function telaJogadores() {
  const d = estado.dados;
  const tabela = new Map(classificacao(d.jogos, d.jogadores).map((l) => [l.id, l]));
  const ordenar = (a, b) => a.nome.localeCompare(b.nome, 'pt-BR');
  const ativos = d.jogadores.filter((p) => p.ativo !== false).sort(ordenar);
  const inativos = d.jogadores.filter((p) => p.ativo === false).sort(ordenar);

  const item = (p) => {
    const l = tabela.get(p.id);
    return `<li><button type="button" class="item ${p.ativo === false ? 'inativo' : ''}" data-jogador="${esc(p.id)}">
      <span class="item-princ"><strong>${esc(p.nome)}</strong>
        <small>${l ? `${plural(l.j, 'jogo', 'jogos')}, ${pct(l.aprov)} de aproveitamento` : 'Ainda não jogou'}</small></span>
      ${l ? `<span class="item-num">${l.v}<small>V</small> ${l.d}<small>D</small></span>` : ''}
    </button></li>`;
  };

  const add = estado.admin
    ? `<form class="add-linha" id="form-add-jogador">
        <input type="text" name="nome" placeholder="Nome do jogador" aria-label="Nome do novo jogador" maxlength="40" required autocomplete="off">
        <button class="btn" type="submit">Adicionar</button>
      </form>`
    : '';

  let html = `<div class="secao-topo"><h2>Jogadores</h2></div>${add}`;
  html += ativos.length
    ? `<ul class="lista">${ativos.map(item).join('')}</ul>`
    : vazio('Nenhum jogador cadastrado', estado.admin ? ' Adicione os nomes da turma acima.' : '');
  if (inativos.length && estado.admin)
    html += `<h3 class="subtitulo">Fora da lista de jogos</h3><ul class="lista">${inativos.map(item).join('')}</ul>`;
  return html;
}

// ---------- folhas: perfil ----------
function abrirPerfil(id) {
  const d = estado.dados;
  const p = d.jogadores.find((x) => x.id === id);
  if (!p) return;
  const l = classificacao(d.jogos, d.jogadores).find((x) => x.id === id);
  const perfil = perfilJogador(id, d.jogos);
  const seq = l ? sequenciaAtual(perfilJogador(id, d.jogos).historico.map((h) => (h.venceu ? 'V' : 'D')).reverse()) : null;

  let html = '';
  if (!l) html += '<p>Ainda não tem jogos registrados.</p>';
  else {
    html += `<div class="stats">
      <div class="stat"><b>${l.j}</b><span>jogos</span></div>
      <div class="stat"><b>${l.v}</b><span>vitórias</span></div>
      <div class="stat"><b>${pct(l.aprov)}</b><span>aproveit.</span></div>
      <div class="stat"><b class="${l.saldo > 0 ? 'saldo-pos' : l.saldo < 0 ? 'saldo-neg' : ''}">${sinal(l.saldo)}</b><span>saldo</span></div>
    </div>`;
    if (seq && seq.n >= 2)
      html += `<p>${seq.tipo === 'V' ? `Está numa sequência de ${seq.n} vitórias.` : `Vem de ${seq.n} derrotas seguidas.`}</p>`;
    html += `<h3>Parceiros</h3><ul class="lista">${perfil.parceiros
      .map(
        (x) => `<li><div class="item"><span class="item-princ"><strong>${esc(nomeDe(x.id))}</strong>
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
    html += `<div class="acoes"><button type="button" class="btn btn-sec" data-editar-jogador="${esc(id)}">Editar jogador</button></div>`;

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
    <div class="acoes">
      <button class="btn" type="submit">Salvar jogador</button>
    </div>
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
  const j = existente || { data: ultimo && ultimo.data === hoje() ? ultimo.data : hoje(), a: ['', ''], b: ['', ''], placarA: '', placarB: '' };
  const usados = new Set([...j.a, ...j.b]);
  const opcoes = [...d.jogadores]
    .filter((p) => p.ativo !== false || usados.has(p.id))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const sel = (nome, valor, rotulo) => `<select class="inp" name="${nome}" aria-label="${rotulo}" required>
      <option value="">Jogador…</option>
      ${opcoes.map((p) => `<option value="${esc(p.id)}" ${p.id === valor ? 'selected' : ''}>${esc(p.nome)}</option>`).join('')}
    </select>`;
  const alvo = d.grupo.pontos;
  const time = (letra, ids, pts) => `<fieldset class="time"><legend>Dupla ${letra}</legend>
      <div class="time-linha">
        ${sel(letra + '1', ids[0], `Dupla ${letra}, jogador 1`)}
        ${sel(letra + '2', ids[1], `Dupla ${letra}, jogador 2`)}
        <input type="number" name="p${letra}" value="${pts}" min="0" max="99" inputmode="numeric" placeholder="0" aria-label="Pontos da dupla ${letra}" required>
      </div>
      <div class="atalhos"><button type="button" data-venceu="${letra}">Dupla ${letra} fez ${alvo}</button></div>
    </fieldset>`;

  const html = `<form id="form-jogo" novalidate>
    <label class="campo"><span>Data</span><input type="date" name="data" value="${esc(j.data)}" required></label>
    <div class="confronto">${time('A', j.a, j.placarA)}${time('B', j.b, j.placarB)}</div>
    <p class="nota">Partida única até ${alvo} pontos${d.grupo.vantagem ? ', com vantagem de 2' : ''}.</p>
    <div class="erros" id="erros-jogo" hidden></div>
    <div class="acoes"><button class="btn" type="submit">${existente ? 'Salvar alterações' : 'Salvar jogo'}</button></div>
    ${existente ? '<div class="acoes"><button type="button" class="btn btn-perigo" data-acao="excluir">Excluir jogo</button></div>' : ''}
  </form>`;

  abrirFolha(existente ? 'Editar jogo' : 'Registrar jogo', html, (el) => {
    const f = el.querySelector('form');
    const ler = () => ({
      data: f.data.value,
      a: [f.A1.value, f.A2.value],
      b: [f.B1.value, f.B2.value],
      placarA: f.pA.value === '' ? NaN : Number(f.pA.value),
      placarB: f.pB.value === '' ? NaN : Number(f.pB.value),
    });
    const errosEl = el.querySelector('#erros-jogo');
    const mostrarErros = (erros) => {
      errosEl.hidden = !erros.length;
      errosEl.innerHTML = erros.map((x) => `<p>${esc(x)}</p>`).join('');
    };
    el.querySelectorAll('[data-venceu]').forEach((b) =>
      b.addEventListener('click', () => {
        f['p' + b.dataset.venceu].value = alvo;
        const outro = f['p' + (b.dataset.venceu === 'A' ? 'B' : 'A')];
        if (outro.value === '' || Number(outro.value) >= alvo) outro.value = '';
        outro.focus();
      }),
    );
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
      const ok = await aplicar(
        (dd) => {
          if (existente) {
            const x = dd.jogos.find((y) => y.id === existente.id);
            Object.assign(x, novo);
          } else dd.jogos.push({ id: novoId('j'), ...novo, criadoEm: Date.now() });
        },
        `${existente ? 'Corrige jogo' : 'Jogo'} ${novo.data}: ${desc}`,
        existente ? 'Jogo atualizado.' : 'Jogo salvo.',
      );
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
      btn.textContent = 'Conferindo…';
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
function render() {
  if (!estado.dados) return;
  renderTopo();
  const telas = { tabela: telaTabela, jogos: telaJogos, duplas: telaDuplas, jogadores: telaJogadores };
  $('#conteudo').innerHTML = telas[estado.aba]();
}

function irPara(aba) {
  estado.aba = aba;
  history.replaceState(null, '', '#' + aba);
  render();
  window.scrollTo({ top: 0 });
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
    render();
  }
});
conteudo.addEventListener('click', (e) => {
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
  const ok = await aplicar(
    (dd) => {
      dd.jogadores.push({ id: novoId('p'), nome, ativo: true });
    },
    `Novo jogador: ${nome}`,
    `${nome} adicionado.`,
  );
  if (ok) $('#form-add-jogador input')?.focus();
});

window.addEventListener('hashchange', () => {
  estado.aba = lerAbaDaUrl();
  render();
});

async function recarregar() {
  try {
    estado.dados = await store.carregar();
    render();
  } catch (e) {
    if (!estado.dados) $('#conteudo').innerHTML = vazio('Não foi possível carregar os dados', ' ' + e.message);
    $('#nome-grupo').textContent = estado.dados?.grupo.nome || 'Copa Vôlei';
  }
}

// Atualiza quando o app volta para a tela (ex.: amigo reabre o celular)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !estado.salvando && !folha.open) recarregar();
});

$('#conteudo').innerHTML = '<p class="carregando">Carregando…</p>';
recarregar();
