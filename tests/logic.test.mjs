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
