/**
 * LÓGICA · Ranking (UC10 / HU10) e recorde pessoal (HU09).
 *
 * Regra de ordem: mais acertos primeiro; no empate, quem terminou em menos tempo.
 * Um "resultado" tem a forma devolvida por logica/partida.js → montarResultado().
 *
 * Funções puras. Quem usa: hooks/usePartida.js, telas/Ranking.jsx
 */

export const TAMANHO_RANKING = 10;

// ===== 1. ORDEM =====

/** Compara dois resultados: negativo se "a" fica na frente de "b". */
export function compararResultados(a, b) {
  if (b.acertos !== a.acertos) return b.acertos - a.acertos;
  if (a.tempoUsado !== b.tempoUsado) return a.tempoUsado - b.tempoUsado;
  return a.data.localeCompare(b.data); // empate total: o mais antigo fica na frente
}

// ===== 2. TOP 10 POR DIFICULDADE (UC10) =====

export function topPorDificuldade(resultados, dificuldade, limite = TAMANHO_RANKING) {
  return resultados
    .filter((r) => r.dificuldade === dificuldade)
    .sort(compararResultados)
    .slice(0, limite);
}

// ===== 3. RECORDE PESSOAL (HU09: "Novo recorde!") =====

const mesmoJogador = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * true se o resultado é o melhor do jogador naquela dificuldade.
 * Deve ser chamado ANTES de adicionar o resultado à lista.
 */
export function ehNovoRecorde(resultadosAnteriores, novo) {
  if (novo.acertos === 0) return false;
  const doJogador = resultadosAnteriores.filter(
    (r) => r.dificuldade === novo.dificuldade && mesmoJogador(r.jogador, novo.jogador),
  );
  return doJogador.every((r) => compararResultados(novo, r) < 0);
}

// ===== 3b. MELHOR RESULTADO DO JOGADOR (tela de entrada: "Seu recorde") =====

/** O melhor resultado (mais acertos; no empate, menor tempo) do jogador, ou null se ainda não jogou. */
export function melhorResultado(resultados, jogador) {
  if (!jogador || !jogador.trim()) return null;
  return [...resultados].filter((r) => mesmoJogador(r.jogador, jogador)).sort(compararResultados)[0] ?? null;
}

// ===== 4. ADICIONAR =====

/** Devolve uma lista nova com o resultado incluído (a original não muda). */
export function adicionarResultado(resultados, novo) {
  return [...resultados, novo];
}

// ===== 5. JUNTAR NAVEGADOR + NUVEM =====

/**
 * Junta os resultados guardados no navegador com os que vieram do servidor.
 * Cada partida tem um id único (o mesmo no navegador e no servidor), então não duplica.
 * Funciona mesmo que "nuvem" venha vazia ou undefined.
 */
export function mesclarResultados(locais, nuvem = []) {
  const porId = new Map();
  for (const r of [...locais, ...nuvem]) porId.set(r.id, r);
  return [...porId.values()];
}

/** O melhor resultado de uma lista (mais acertos; empate: menor tempo), ignorando partidas com 0 acertos. */
export function melhorDe(resultados) {
  return [...resultados].filter((r) => r.acertos > 0).sort(compararResultados)[0] ?? null;
}
