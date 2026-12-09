// Regras e cálculos puros (sem DOM), testados em tests/logic.test.mjs

export function novoId(prefixo = 'x') {
  return prefixo + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function dadosVazios() {
  return {
    versao: 1,
    grupo: { nome: 'Vôlei da semana', pontos: 12, vantagem: false },
    jogadores: [],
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
    jogos: Array.isArray(d.jogos) ? d.jogos : [],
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

function comparar(x, y) {
  return y.v - x.v || y.aprov - x.aprov || y.saldo - x.saldo || y.pp - x.pp;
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
