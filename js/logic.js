// Regras e cálculos puros (sem DOM), testados em tests/logic.test.mjs

export function novoId(prefixo = 'x') {
  return prefixo + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function dadosVazios() {
  return {
    versao: 1,
    grupo: { nome: 'Vôlei da semana', pontos: 12, vantagem: false },
    jogadores: [],
    equipes: [],
    jogos: [],
  };
}

export function normalizar(d) {
  const base = dadosVazios();
  if (!d || typeof d !== 'object') return base;
  return {
    versao: 1,
    grupo: { ...base.grupo, ...(d.grupo || {}) },
    jogadores: Array.isArray(d.jogadores) ? d.jogadores : [],
    equipes: Array.isArray(d.equipes) ? d.equipes : [],
    jogos: Array.isArray(d.jogos) ? d.jogos : [],
    sorteios: Array.isArray(d.sorteios) ? d.sorteios : [],
  };
}

export function chaveDupla(p1, p2) {
  return [p1, p2].sort().join('|');
}

/**
 * Valida um jogo. Retorna lista de mensagens de erro (vazia = ok).
 * Regras: md1 até `pontos`. Sem vantagem, vencedor faz exatamente `pontos`.
 * Com vantagem, vencedor faz ao menos `pontos` e, acima disso, vence por 2 exatos.
 */
export function validarJogo(jogo, grupo) {
  const erros = [];
  const alvo = Number(grupo?.pontos) || 12;
  const ids = [...(jogo.a || []), ...(jogo.b || [])];
  if (ids.length !== 4 || ids.some((x) => !x)) erros.push('Escolha os 2 jogadores de cada dupla.');
  else if (new Set(ids).size !== 4) erros.push('Um jogador não pode aparecer duas vezes no mesmo jogo.');
  if (!jogo.data) erros.push('Informe a data do jogo.');

  const a = Number(jogo.placarA);
  const b = Number(jogo.placarB);
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0) {
    erros.push('Placar inválido: use números inteiros.');
    return erros;
  }
  if (a === b) {
    erros.push('Não existe empate: alguém precisa vencer.');
    return erros;
  }
  const venc = Math.max(a, b);
  const perd = Math.min(a, b);
  if (!grupo?.vantagem) {
    if (venc !== alvo) erros.push(`O vencedor precisa fazer ${alvo} pontos.`);
  } else if (venc < alvo) {
    erros.push(`O vencedor precisa fazer pelo menos ${alvo} pontos.`);
  } else if (venc === alvo && venc - perd < 2) {
    erros.push(`Com vantagem, ${alvo} x ${perd} não encerra o jogo: precisa abrir 2 pontos.`);
  } else if (venc > alvo && venc - perd !== 2) {
    erros.push(`Acima de ${alvo} pontos o jogo termina com diferença de exatamente 2.`);
  }
  return erros;
}

export function filtrarPeriodo(jogos, periodo) {
  if (!periodo || periodo === 'tudo') return jogos;
  return jogos.filter((j) => (j.data || '').startsWith(periodo));
}

export function periodosDisponiveis(jogos) {
  const set = new Set(jogos.map((j) => (j.data || '').slice(0, 7)).filter(Boolean));
  return [...set].sort().reverse();
}

export function ordenarJogos(jogos) {
  return [...jogos].sort((x, y) =>
    x.data === y.data ? (x.criadoEm || 0) - (y.criadoEm || 0) : x.data < y.data ? -1 : 1,
  );
}

function linhaVazia(id) {
  return { id, j: 0, v: 0, d: 0, pp: 0, pc: 0, saldo: 0, aprov: 0, forma: [] };
}

function fechar(l) {
  l.saldo = l.pp - l.pc;
  l.aprov = l.j ? l.v / l.j : 0;
  l.forma = l.forma.slice(-5);
  return l;
}

/** Ordem da tabela: mais vitórias; no empate, menos derrotas. */
function comparar(x, y) {
  return y.v - x.v || x.d - y.d;
}

/** Classificação individual: cada jogador soma o resultado da dupla em que jogou. */
export function classificacao(jogos, jogadores) {
  const mapa = new Map();
  for (const jogo of ordenarJogos(jogos)) {
    const lados = [
      [jogo.a, jogo.placarA, jogo.placarB],
      [jogo.b, jogo.placarB, jogo.placarA],
    ];
    for (const [ids, pro, contra] of lados) {
      for (const id of ids) {
        if (!mapa.has(id)) mapa.set(id, linhaVazia(id));
        const l = mapa.get(id);
        const venceu = pro > contra;
        l.j++;
        venceu ? l.v++ : l.d++;
        l.pp += pro;
        l.pc += contra;
        l.forma.push(venceu ? 'V' : 'D');
      }
    }
  }
  const nomes = new Map(jogadores.map((p) => [p.id, p.nome]));
  return [...mapa.values()]
    .map(fechar)
    .map((l) => ({ ...l, nome: nomes.get(l.id) ?? '(removido)' }))
    .sort((x, y) => comparar(x, y) || x.nome.localeCompare(y.nome));
}

/** Classificação por dupla (combinação de 2 jogadores, independente da ordem). */
export function classificacaoDuplas(jogos, jogadores) {
  const mapa = new Map();
  for (const jogo of ordenarJogos(jogos)) {
    const lados = [
      [jogo.a, jogo.placarA, jogo.placarB],
      [jogo.b, jogo.placarB, jogo.placarA],
    ];
    for (const [ids, pro, contra] of lados) {
      const k = chaveDupla(ids[0], ids[1]);
      if (!mapa.has(k)) mapa.set(k, { ...linhaVazia(k), ids: k.split('|') });
      const l = mapa.get(k);
      const venceu = pro > contra;
      l.j++;
      venceu ? l.v++ : l.d++;
      l.pp += pro;
      l.pc += contra;
      l.forma.push(venceu ? 'V' : 'D');
    }
  }
  const nomes = new Map(jogadores.map((p) => [p.id, p.nome]));
  return [...mapa.values()]
    .map(fechar)
    .map((l) => ({ ...l, nomes: l.ids.map((i) => nomes.get(i) ?? '(removido)') }))
    .sort((x, y) => comparar(x, y) || x.nomes.join().localeCompare(y.nomes.join()));
}

/** Resumo de um jogador: parceiros e adversários. */
export function perfilJogador(id, jogos) {
  const parceiros = new Map();
  const historico = [];
  for (const jogo of ordenarJogos(jogos)) {
    let meu, adv, pro, contra;
    if (jogo.a.includes(id)) [meu, adv, pro, contra] = [jogo.a, jogo.b, jogo.placarA, jogo.placarB];
    else if (jogo.b.includes(id)) [meu, adv, pro, contra] = [jogo.b, jogo.a, jogo.placarB, jogo.placarA];
    else continue;
    const parceiro = meu.find((x) => x !== id);
    const venceu = pro > contra;
    if (!parceiros.has(parceiro)) parceiros.set(parceiro, { id: parceiro, j: 0, v: 0 });
    const p = parceiros.get(parceiro);
    p.j++;
    if (venceu) p.v++;
    historico.push({ jogo, parceiro, adversarios: adv, pro, contra, venceu });
  }
  const lista = [...parceiros.values()].sort((x, y) => y.v - x.v || x.j - y.j);
  return { parceiros: lista, historico: historico.reverse() };
}

export function sequenciaAtual(forma) {
  if (!forma.length) return null;
  const ult = forma[forma.length - 1];
  let n = 0;
  for (let i = forma.length - 1; i >= 0 && forma[i] === ult; i--) n++;
  return { tipo: ult, n };
}

/**
 * Quanto cada jogador subiu (+) ou desceu (-) na tabela em relação a antes da
 * última data jogada. Quem estreou na última data recebe 'novo'.
 * Retorna Map id -> número | 'novo'. Vazio se só houver uma data.
 */
export function variacaoPosicoes(jogos, jogadores) {
  const datas = [...new Set(jogos.map((j) => j.data))].sort();
  if (datas.length < 2) return new Map();
  const ultima = datas[datas.length - 1];
  const antes = new Map(classificacao(jogos.filter((j) => j.data < ultima), jogadores).map((l, i) => [l.id, i]));
  const agora = classificacao(jogos, jogadores);
  return new Map(agora.map((l, i) => [l.id, antes.has(l.id) ? antes.get(l.id) - i : 'novo']));
}

export function iniciais(nome) {
  const partes = String(nome || '').trim().split(/\s+/).filter(Boolean);
  if (!partes.length) return '?';
  const a = partes[0][0];
  const b = partes.length > 1 ? partes[partes.length - 1][0] : partes[0][1] || '';
  return (a + b).toUpperCase();
}

// ---------- link de edição ----------
// O acesso (token + repositório) vai depois do # do link. Essa parte nunca é
// enviada a servidor nenhum; o app lê, guarda no aparelho e apaga do endereço.
// Não é criptografia: quem tem o link consegue editar.

const NOME_VALIDO = /^[A-Za-z0-9_.-]+$/;

export function codificarAcesso({ token, owner, repo, branch = 'main' }) {
  const json = JSON.stringify({ t: token, o: owner, r: repo, b: branch });
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodificarAcesso(codigo) {
  try {
    const b64 = String(codigo).replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
    const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    const cfg = { token: d.t, owner: d.o, repo: d.r, branch: d.b || 'main' };
    if (typeof cfg.token !== 'string' || !cfg.token.trim()) return null;
    if (![cfg.owner, cfg.repo, cfg.branch].every((x) => typeof x === 'string' && NOME_VALIDO.test(x))) return null;
    return cfg;
  } catch {
    return null;
  }
}

// ---------- equipes ----------
// Equipe = nome + ícone + 2 jogadores. O jogo guarda a equipe de cada lado
// (equipeA/equipeB) no momento em que foi registrado; trocar alguém de equipe
// depois não muda o histórico.

export const ICONES_EQUIPE = [
  '🦈', '🔥', '⚡', '🌊', '🦅', '🐯', '🦁', '🐺', '🐉', '🚀', '☀️', '🌴',
  '🥥', '💥', '🎯', '👑', '🐙', '🦂', '🌪️', '🏐', '🦍', '🐊', '🍍', '🌵',
];

export function iconesAleatorios(n, usados = []) {
  const livres = ICONES_EQUIPE.filter((i) => !usados.includes(i));
  const lista = livres.length >= n ? livres : [...ICONES_EQUIPE];
  for (let i = lista.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [lista[i], lista[k]] = [lista[k], lista[i]];
  }
  return lista.slice(0, n);
}

/** Id da equipe cuja formação atual é exatamente este par (em qualquer ordem), ou null. */
export function equipeDoPar(ids, equipes) {
  const k = chaveDupla(ids[0], ids[1]);
  return equipes.find((e) => chaveDupla(e.jogadores[0], e.jogadores[1]) === k)?.id ?? null;
}

export function validarEquipe(equipe, equipes, nomeDe = (id) => id) {
  const erros = [];
  if (!String(equipe.nome || '').trim()) erros.push('Dê um nome para a equipe.');
  const [p1, p2] = equipe.jogadores || [];
  if (!p1 || !p2) erros.push('Escolha os 2 jogadores da equipe.');
  else if (p1 === p2) erros.push('Escolha 2 jogadores diferentes.');
  else
    for (const p of [p1, p2]) {
      const outra = equipes.find((e) => e.id !== equipe.id && e.jogadores.includes(p));
      if (outra) erros.push(`${nomeDe(p)} já está na ${outra.nome}. Tire de lá primeiro.`);
    }
  if (equipes.some((e) => e.id !== equipe.id && e.nome.trim().toLowerCase() === String(equipe.nome).trim().toLowerCase()))
    erros.push('Já existe uma equipe com esse nome.');
  return erros;
}

/** Classificação por equipe. Equipes sem jogos aparecem no fim, com 0 jogos. */
export function classificacaoEquipes(jogos, equipes) {
  const mapa = new Map(equipes.map((e) => [e.id, linhaVazia(e.id)]));
  for (const jogo of ordenarJogos(jogos)) {
    const lados = [
      [jogo.equipeA, jogo.placarA, jogo.placarB],
      [jogo.equipeB, jogo.placarB, jogo.placarA],
    ];
    for (const [id, pro, contra] of lados) {
      if (!id || !mapa.has(id)) continue;
      const l = mapa.get(id);
      const venceu = pro > contra;
      l.j++;
      venceu ? l.v++ : l.d++;
      l.pp += pro;
      l.pc += contra;
      l.forma.push(venceu ? 'V' : 'D');
    }
  }
  const porId = new Map(equipes.map((e) => [e.id, e]));
  return [...mapa.values()]
    .map(fechar)
    .map((l) => ({ ...l, equipe: porId.get(l.id) }))
    .sort((x, y) => (y.j > 0) - (x.j > 0) || comparar(x, y) || x.equipe.nome.localeCompare(y.equipe.nome, 'pt-BR', { numeric: true }));
}

/** Como variacaoPosicoes, mas para equipes. Só conta quem já jogou. */
export function variacaoEquipes(jogos, equipes) {
  const datas = [...new Set(jogos.map((j) => j.data))].sort();
  if (datas.length < 2) return new Map();
  const ultima = datas[datas.length - 1];
  const pos = (js) =>
    new Map(
      classificacaoEquipes(js, equipes)
        .filter((l) => l.j > 0)
        .map((l, i) => [l.id, i]),
    );
  const antes = pos(jogos.filter((j) => j.data < ultima));
  const agora = pos(jogos);
  return new Map([...agora].map(([id, i]) => [id, antes.has(id) ? antes.get(id) - i : 'novo']));
}

/** Jogos de uma equipe, do mais recente para o mais antigo. */
export function historicoEquipe(id, jogos) {
  const lista = [];
  for (const jogo of ordenarJogos(jogos)) {
    let lado;
    if (jogo.equipeA === id) lado = 'A';
    else if (jogo.equipeB === id) lado = 'B';
    else continue;
    const [pro, contra, adv, advIds] =
      lado === 'A' ? [jogo.placarA, jogo.placarB, jogo.equipeB, jogo.b] : [jogo.placarB, jogo.placarA, jogo.equipeA, jogo.a];
    lista.push({ jogo, pro, contra, venceu: pro > contra, adversaria: adv ?? null, adversarios: advIds });
  }
  return lista.reverse();
}

// ---------- sorteio de duplas ----------
// Regra: as duplas são aleatórias, mas ninguém repete parceiro antes de ter jogado
// uma rodada com cada um dos outros. Quando o número de presentes é ímpar, quem
// "fica de fora" faz dupla com um jogador fictício (FOLGA); assim a mesma regra
// faz cada um ficar de fora uma vez por ciclo.

export const FOLGA = '__folga__';

export function ordenarSorteios(sorteios) {
  return [...sorteios].sort((x, y) => x.data.localeCompare(y.data) || (x.criadoEm ?? 0) - (y.criadoEm ?? 0));
}

const cicloCompleto = (usados, p, universo) => universo.every((o) => o === p || usados.has(o));

function paresDoSorteio(s, comFolga) {
  const pares = s.duplas.map(([a, b]) => [a, b]);
  if (comFolga) for (const p of s.fora ?? []) pares.push([p, FOLGA]);
  return pares;
}

function somarRodada(usados, pares, universo) {
  for (const [a, b] of pares)
    for (const [p, q] of [[a, b], [b, a]]) {
      let u = usados.get(p) ?? new Set();
      if (cicloCompleto(u, p, universo)) u = new Set();
      u.add(q);
      usados.set(p, u);
    }
  // quem já jogou com todos começa um ciclo novo
  for (const p of universo) if (cicloCompleto(usados.get(p) ?? new Set(), p, universo)) usados.set(p, new Set());
  return usados;
}

/**
 * Parceiros que cada jogador já teve no ciclo atual. `universo` são os jogadores
 * que contam para fechar o ciclo (os ativos; com FOLGA quando a rodada é ímpar).
 */
export function cicloDeParceiros(sorteios, universo) {
  const comFolga = universo.includes(FOLGA);
  const usados = new Map(universo.map((p) => [p, new Set()]));
  for (const s of ordenarSorteios(sorteios)) somarRodada(usados, paresDoSorteio(s, comFolga), universo);
  return usados;
}

function embaralhador(rng) {
  return (lista) => {
    const a = [...lista];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
}

/**
 * Sorteia as duplas da rodada.
 * @param participantes ids de quem joga hoje
 * @param sorteios rodadas já sorteadas
 * @param ativos ids de todos os jogadores ativos (fecham o ciclo)
 * @returns {{duplas: string[][], fora: string[], repetidas: number}}
 */
export function sortearDuplas(participantes, sorteios, ativos, rng = Math.random) {
  const embaralhar = embaralhador(rng);
  const presentes = [...new Set(participantes)];
  const impar = presentes.length % 2 === 1;
  const jogam = embaralhar(impar ? [...presentes, FOLGA] : presentes);
  const universo = [...new Set([...ativos, ...presentes, ...(impar ? [FOLGA] : [])])];
  const usados0 = cicloDeParceiros(sorteios, universo);
  const livre = (u, a, b) => !u.get(a)?.has(b) && !u.get(b)?.has(a);
  const clonar = (u) => new Map([...u].map(([k, v]) => [k, new Set(v)]));
  let orcamento = 40000;

  // tenta emparelhamentos aleatórios só com pares livres; `aceitar` decide se serve
  function emparelhar(lista, u, aceitar) {
    if (!lista.length) return aceitar([]);
    if (--orcamento < 0) return null;
    const [a, ...resto] = lista;
    for (const b of embaralhar(resto)) {
      if (!livre(u, a, b)) continue;
      const r = emparelhar(
        resto.filter((x) => x !== b),
        u,
        (m) => aceitar([[a, b], ...m]),
      );
      if (r) return r;
    }
    return null;
  }
  // depois desta rodada, ainda dá para fechar o ciclo sem repetir ninguém?
  function fecha(u, rodadas) {
    if (jogam.every((p) => (u.get(p)?.size ?? 0) === 0)) return true;
    if (rodadas <= 0 || orcamento < 0) return true;
    return !!emparelhar(jogam, u, (m) => (fecha(somarRodada(clonar(u), m, universo), rodadas - 1) ? m : null));
  }

  let primeiro = null;
  let duplas =
    jogam.length < 2
      ? []
      : emparelhar(jogam, usados0, (m) => {
          primeiro ??= m;
          return fecha(somarRodada(clonar(usados0), m, universo), universo.length) ? m : null;
        }) ?? primeiro;

  if (!duplas) {
    // não há como evitar repetição (faltou gente): repete o mínimo possível
    let melhor = null;
    let custoMelhor = Infinity;
    orcamento = 20000;
    const custo = (a, b) => (livre(usados0, a, b) ? 0 : 1);
    const buscar = (lista, acc, c) => {
      if (c >= custoMelhor || --orcamento < 0) return;
      if (!lista.length) {
        melhor = acc;
        custoMelhor = c;
        return;
      }
      const [a, ...resto] = lista;
      for (const b of embaralhar(resto).sort((x, y) => custo(a, x) - custo(a, y)))
        buscar(resto.filter((x) => x !== b), [...acc, [a, b]], c + custo(a, b));
    };
    buscar(jogam, [], 0);
    duplas = melhor ?? [];
  }

  const repetidas = duplas.filter(([a, b]) => !livre(usados0, a, b) && a !== FOLGA && b !== FOLGA).length;
  const fora = duplas.filter((d) => d.includes(FOLGA)).map((d) => d.find((x) => x !== FOLGA));
  return {
    duplas: embaralhar(duplas.filter((d) => !d.includes(FOLGA)).map((d) => embaralhar(d))),
    fora,
    repetidas,
  };
}

/** Para a tela: quem cada jogador ainda não teve como parceiro neste ciclo. */
export function parceirosQueFaltam(sorteios, ativos) {
  const usados = cicloDeParceiros(sorteios, ativos);
  return new Map(ativos.map((p) => [p, ativos.filter((o) => o !== p && !usados.get(p)?.has(o))]));
}
