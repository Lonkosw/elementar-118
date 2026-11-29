/**
 * DADOS · Níveis de dificuldade (UC03 / HU03).
 *
 * A dificuldade muda o tempo da partida e, no Normal e no Difícil, cada erro desconta
 * tempo (a penalidade cresce a cada erro). No Fácil erro não desconta nada.
 * Não há vidas nem pontos.
 * Quem usa: logica/partida.js, telas/NovaPartida.jsx, telas/Ranking.jsx
 */

export const DIFICULDADES = [
  { id: 'facil', nome: 'Fácil', segundos: 15 * 60, penalidade: null },   // 15:00
  // penalidade: o 1º erro custa "base" segundos; cada erro seguinte soma "passo"; nunca passa de "teto".
  { id: 'normal', nome: 'Normal', segundos: 12 * 60, penalidade: { base: 3, passo: 3, teto: 30 } },  // 12:00
  { id: 'dificil', nome: 'Difícil', segundos: 10 * 60, penalidade: { base: 5, passo: 5, teto: 30 } }, // 10:00
];

// A dificuldade que já vem selecionada ao iniciar uma partida.
export const DIFICULDADE_PADRAO = 'normal';

export function buscarDificuldade(id) {
  return DIFICULDADES.find((d) => d.id === id) ?? DIFICULDADES[1];
}

/**
 * Quantos segundos o erro de número "numeroDoErro" (1, 2, 3...) desconta na dificuldade.
 * Normal: 3, 6, 9...   Difícil: 5, 10, 15...   (teto de 30 s)   Fácil: 0.
 */
export function descontoDoErro(dificuldadeId, numeroDoErro) {
  const { penalidade } = buscarDificuldade(dificuldadeId);
  if (!penalidade) return 0;
  return Math.min(penalidade.base + penalidade.passo * (numeroDoErro - 1), penalidade.teto);
}
