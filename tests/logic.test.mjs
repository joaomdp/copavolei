import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validarJogo,
  classificacao,
  classificacaoDuplas,
  perfilJogador,
  filtrarPeriodo,
  periodosDisponiveis,
  normalizar,
} from '../js/logic.js';

const g = { pontos: 12, vantagem: false };
const gv = { pontos: 12, vantagem: true };
const base = { data: '2026-12-03', a: ['ana', 'bia'], b: ['caio', 'duda'] };

test('aceita 12 x 9 sem vantagem', () => {
  assert.deepEqual(validarJogo({ ...base, placarA: 12, placarB: 9 }, g), []);
});

test('aceita 11 x 12 sem vantagem', () => {
  assert.deepEqual(validarJogo({ ...base, placarA: 11, placarB: 12 }, g), []);
});

test('recusa empate, vencedor sem 12 e acima de 12 sem vantagem', () => {
  assert.equal(validarJogo({ ...base, placarA: 12, placarB: 12 }, g).length, 1);
  assert.equal(validarJogo({ ...base, placarA: 10, placarB: 8 }, g).length, 1);
  assert.equal(validarJogo({ ...base, placarA: 14, placarB: 12 }, g).length, 1);
});

test('com vantagem: 12x11 não fecha, 14x12 fecha, 15x12 não', () => {
  assert.equal(validarJogo({ ...base, placarA: 12, placarB: 11 }, gv).length, 1);
  assert.deepEqual(validarJogo({ ...base, placarA: 14, placarB: 12 }, gv), []);
  assert.equal(validarJogo({ ...base, placarA: 15, placarB: 12 }, gv).length, 1);
  assert.deepEqual(validarJogo({ ...base, placarA: 12, placarB: 5 }, gv), []);
});

test('recusa jogador repetido e dupla incompleta', () => {
  assert.ok(validarJogo({ ...base, b: ['ana', 'duda'], placarA: 12, placarB: 3 }, g).length);
  assert.ok(validarJogo({ ...base, b: ['caio', ''], placarA: 12, placarB: 3 }, g).length);
});

const jogos = [
  { id: '1', data: '2026-11-26', criadoEm: 1, a: ['ana', 'bia'], b: ['caio', 'duda'], placarA: 12, placarB: 8 },
  { id: '2', data: '2026-12-03', criadoEm: 2, a: ['ana', 'caio'], b: ['bia', 'duda'], placarA: 10, placarB: 12 },
  { id: '3', data: '2026-12-03', criadoEm: 3, a: ['bia', 'ana'], b: ['duda', 'caio'], placarA: 12, placarB: 11 },
];
const jogadores = ['ana', 'bia', 'caio', 'duda'].map((id) => ({ id, nome: id }));

test('classificação individual soma vitórias, pontos e saldo', () => {
  const t = classificacao(jogos, jogadores);
  assert.deepEqual(t.map((l) => l.id), ['bia', 'ana', 'duda', 'caio']);
  const bia = t[0];
  assert.equal(bia.j, 3);
  assert.equal(bia.v, 3);
  assert.equal(bia.pp, 36);
  assert.equal(bia.pc, 29);
  assert.equal(bia.saldo, 7);
  assert.deepEqual(bia.forma, ['V', 'V', 'V']);
  const ana = t[1];
  assert.equal(ana.v, 2);
  assert.equal(ana.d, 1);
});

test('duplas ignoram a ordem dos jogadores', () => {
  const t = classificacaoDuplas(jogos, jogadores);
  const ab = t.find((l) => l.id === 'ana|bia');
  assert.equal(ab.j, 2);
  assert.equal(ab.v, 2);
  assert.equal(t[0].id, 'ana|bia');
});

test('perfil lista parceiros e histórico do mais recente', () => {
  const p = perfilJogador('ana', jogos);
  assert.equal(p.historico[0].jogo.id, '3');
  assert.equal(p.parceiros[0].id, 'bia');
  assert.equal(p.parceiros[0].v, 2);
});

test('períodos e filtro por mês', () => {
  assert.deepEqual(periodosDisponiveis(jogos), ['2026-12', '2026-11']);
  assert.equal(filtrarPeriodo(jogos, '2026-12').length, 2);
  assert.equal(filtrarPeriodo(jogos, 'tudo').length, 3);
});

test('normalizar completa campos faltando', () => {
  const d = normalizar({ grupo: { nome: 'X' } });
  assert.equal(d.grupo.nome, 'X');
  assert.equal(d.grupo.pontos, 12);
  assert.deepEqual(d.jogos, []);
});

import { variacaoPosicoes, iniciais } from '../js/logic.js';

test('variação de posição compara com antes da última data', () => {
  const v = variacaoPosicoes(jogos, jogadores);
  // antes de 03/12: ana=1º, bia=2º, caio=3º, duda=4º (ordem por nome no empate)
  // agora: bia, ana, duda, caio
  assert.equal(v.get('bia'), 1);
  assert.equal(v.get('ana'), -1);
  assert.equal(v.get('duda'), 1);
  assert.equal(v.get('caio'), -1);
});

test('variação: novo jogador e uma data só', () => {
  const extra = [...jogos, { id: '4', data: '2026-12-10', criadoEm: 4, a: ['eva', 'ana'], b: ['bia', 'caio'], placarA: 12, placarB: 2 }];
  const v = variacaoPosicoes(extra, [...jogadores, { id: 'eva', nome: 'eva' }]);
  assert.equal(v.get('eva'), 'novo');
  assert.equal(variacaoPosicoes(jogos.slice(0, 1), jogadores).size, 0);
});

test('iniciais', () => {
  assert.equal(iniciais('João Pedro Silva'), 'JS');
  assert.equal(iniciais('rafa'), 'RA');
  assert.equal(iniciais('  '), '?');
});

import { codificarAcesso, decodificarAcesso } from '../js/logic.js';

test('link de edição: ida e volta preserva o acesso', () => {
  const cfg = { token: 'github_pat_ABC_123', owner: 'joaomdp', repo: 'copavolei', branch: 'main' };
  const cod = codificarAcesso(cfg);
  assert.match(cod, /^[A-Za-z0-9_-]+$/, 'só caracteres seguros para URL');
  assert.deepEqual(decodificarAcesso(cod), cfg);
});

test('link de edição: branch ausente vira main', () => {
  const cod = codificarAcesso({ token: 't', owner: 'o', repo: 'r' });
  assert.equal(decodificarAcesso(cod).branch, 'main');
});

test('link de edição: lixo ou campos faltando dá null', () => {
  assert.equal(decodificarAcesso('nada-disso'), null);
  assert.equal(decodificarAcesso(''), null);
  assert.equal(decodificarAcesso(codificarAcesso({ token: '', owner: 'o', repo: 'r' })), null);
  assert.equal(decodificarAcesso(codificarAcesso({ token: 't', owner: 'o/../x', repo: 'r' })), null);
});

import { classificacaoEquipes, equipeDoPar, validarEquipe, ICONES_EQUIPE } from '../js/logic.js';

const equipes = [
  { id: 'e1', nome: 'Equipe 1', icone: '🦈', jogadores: ['ana', 'bia'] },
  { id: 'e2', nome: 'Equipe 2', icone: '🔥', jogadores: ['caio', 'duda'] },
  { id: 'e3', nome: 'Equipe 3', icone: '⚡', jogadores: ['eva', 'fabi'] },
];

test('equipeDoPar acha a equipe em qualquer ordem', () => {
  assert.equal(equipeDoPar(['bia', 'ana'], equipes), 'e1');
  assert.equal(equipeDoPar(['ana', 'caio'], equipes), null);
});

test('classificação por equipe usa a equipe gravada no jogo e lista quem ainda não jogou', () => {
  const js = [
    { id: '1', data: '2026-12-03', criadoEm: 1, a: ['ana', 'bia'], b: ['caio', 'duda'], equipeA: 'e1', equipeB: 'e2', placarA: 12, placarB: 8 },
    { id: '2', data: '2026-12-03', criadoEm: 2, a: ['caio', 'duda'], b: ['ana', 'bia'], equipeA: 'e2', equipeB: 'e1', placarA: 12, placarB: 10 },
    { id: '3', data: '2026-12-10', criadoEm: 3, a: ['bia', 'zeca'], b: ['caio', 'duda'], equipeA: 'e1', equipeB: 'e2', placarA: 12, placarB: 4 },
    { id: '4', data: '2026-12-10', criadoEm: 4, a: ['ana', 'caio'], b: ['bia', 'duda'], placarA: 12, placarB: 4 },
  ];
  const t = classificacaoEquipes(js, equipes);
  assert.deepEqual(t.map((l) => l.id), ['e1', 'e2', 'e3']);
  assert.equal(t[0].v, 2); // jogo 3 conta para a e1 mesmo com o Zeca no lugar da Ana
  assert.equal(t[0].j, 3);
  assert.equal(t[0].saldo, 4 - 2 + 8);
  assert.equal(t[2].j, 0); // e3 ainda não jogou, mas aparece
});

test('validarEquipe exige nome, 2 jogadores diferentes e ninguém em duas equipes', () => {
  assert.deepEqual(validarEquipe({ id: 'n', nome: 'Nova', jogadores: ['gil', 'hugo'] }, equipes), []);
  assert.ok(validarEquipe({ id: 'n', nome: '', jogadores: ['gil', 'hugo'] }, equipes).length);
  assert.ok(validarEquipe({ id: 'n', nome: 'Nova', jogadores: ['gil', 'gil'] }, equipes).length);
  assert.ok(validarEquipe({ id: 'n', nome: 'Nova', jogadores: ['gil', ''] }, equipes).length);
  const erros = validarEquipe({ id: 'n', nome: 'Nova', jogadores: ['ana', 'hugo'] }, equipes);
  assert.equal(erros.length, 1);
  assert.match(erros[0], /Equipe 1/);
  // editar a própria equipe não conflita com ela mesma
  assert.deepEqual(validarEquipe({ id: 'e1', nome: 'Equipe 1', jogadores: ['ana', 'bia'] }, equipes), []);
});

test('há ícones suficientes e sem repetição', () => {
  assert.ok(ICONES_EQUIPE.length >= 16);
  assert.equal(new Set(ICONES_EQUIPE).size, ICONES_EQUIPE.length);
});

test('normalizar cria a lista de equipes', () => {
  assert.deepEqual(normalizar({}).equipes, []);
});

test('variação e histórico de equipes', async () => {
  const { variacaoEquipes, historicoEquipe } = await import('../js/logic.js');
  const eqs = [
    { id: 'e1', nome: 'Equipe 1', jogadores: ['a', 'b'] },
    { id: 'e2', nome: 'Equipe 2', jogadores: ['c', 'd'] },
    { id: 'e3', nome: 'Equipe 3', jogadores: ['e', 'f'] },
  ];
  const jogos = [
    { id: 'j1', data: '2026-12-01', a: ['a', 'b'], b: ['c', 'd'], equipeA: 'e1', equipeB: 'e2', placarA: 12, placarB: 5 },
    { id: 'j2', data: '2026-12-08', a: ['c', 'd'], b: ['a', 'b'], equipeA: 'e2', equipeB: 'e1', placarA: 12, placarB: 3 },
    { id: 'j3', data: '2026-12-08', a: ['c', 'd'], b: ['e', 'f'], equipeA: 'e2', equipeB: 'e3', placarA: 12, placarB: 10 },
  ];
  const v = variacaoEquipes(jogos, eqs);
  assert.equal(v.get('e2'), 1);
  assert.equal(v.get('e1'), -1);
  assert.equal(v.get('e3'), 'novo');
  const h = historicoEquipe('e1', jogos);
  assert.deepEqual(h.map((x) => [x.jogo.id, x.pro, x.contra, x.venceu, x.adversaria]), [
    ['j2', 3, 12, false, 'e2'],
    ['j1', 12, 5, true, 'e2'],
  ]);
});

// ---------- sorteio ----------
import { sortearDuplas, cicloDeParceiros, parceirosQueFaltam, chaveDupla as chave } from '../js/logic.js';

function semente(s) {
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rodar(ids, n, rng, presentes = ids) {
  const sorteios = [];
  for (let r = 0; r < n; r++) {
    const res = sortearDuplas(presentes, sorteios, ids, rng);
    sorteios.push({ id: 's' + r, data: `2026-01-${String(r + 1).padStart(2, '0')}`, duplas: res.duplas, fora: res.fora, repetidas: res.repetidas });
  }
  return sorteios;
}

test('8 jogadores: cada um joga com todos uma vez a cada 7 rodadas, sem travar', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  for (let s = 1; s <= 40; s++) {
    const sorteios = rodar(ids, 14, semente(s));
    for (const ciclo of [sorteios.slice(0, 7), sorteios.slice(7, 14)]) {
      const pares = ciclo.flatMap((x) => x.duplas.map(([p, q]) => chave(p, q)));
      assert.equal(pares.length, 28, `semente ${s}`);
      assert.equal(new Set(pares).size, 28, `semente ${s}: repetiu parceiro dentro do ciclo`);
      assert.ok(ciclo.every((x) => x.repetidas === 0 && x.duplas.length === 4 && !x.fora.length));
    }
  }
});

test('7 jogadores: um fica de fora por rodada, cada um uma vez por ciclo, sem repetir parceiro', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
  for (let s = 1; s <= 30; s++) {
    const sorteios = rodar(ids, 7, semente(s));
    const fora = sorteios.flatMap((x) => x.fora);
    assert.deepEqual([...fora].sort(), ids, `semente ${s}: folga desigual`);
    const pares = sorteios.flatMap((x) => x.duplas.map(([p, q]) => chave(p, q)));
    assert.equal(pares.length, 21);
    assert.equal(new Set(pares).size, 21, `semente ${s}`);
  }
});

test('o sorteio é aleatório: sementes diferentes dão primeiras rodadas diferentes', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const primeiras = new Set();
  for (let s = 1; s <= 20; s++) {
    const r = sortearDuplas(ids, [], ids, semente(s));
    primeiras.add(r.duplas.map(([p, q]) => chave(p, q)).sort().join(','));
  }
  assert.ok(primeiras.size >= 10);
});

test('faltando gente, ainda sorteia e repete o mínimo', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const sorteios = rodar(ids, 3, semente(7));
  const r = sortearDuplas(['a', 'b', 'c', 'd'], sorteios, ids, semente(9));
  assert.equal(r.duplas.length, 2);
  assert.deepEqual(r.duplas.flat().sort(), ['a', 'b', 'c', 'd']);
  assert.ok(r.repetidas <= 2);
});

test('ciclo recomeça para quem já jogou com todos', () => {
  const ids = ['a', 'b', 'c', 'd'];
  const sorteios = [
    { data: '2026-01-01', duplas: [['a', 'b'], ['c', 'd']] },
    { data: '2026-01-02', duplas: [['a', 'c'], ['b', 'd']] },
  ];
  assert.deepEqual(parceirosQueFaltam(sorteios, ids).get('a'), ['d']);
  sorteios.push({ data: '2026-01-03', duplas: [['a', 'd'], ['b', 'c']] });
  assert.equal(cicloDeParceiros(sorteios, ids).get('a').size, 0);
  assert.deepEqual(parceirosQueFaltam(sorteios, ids).get('a'), ['b', 'c', 'd']);
});
