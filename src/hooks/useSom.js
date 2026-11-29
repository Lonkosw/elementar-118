/**
 * HOOK · Diz se o som está ligado e atualiza a tela quando o jogador liga ou desliga
 * (pelo botão do topo ou pela tecla M).
 *
 * Quem usa: App.jsx
 */
import { useSyncExternalStore } from 'react';
import { som } from '../audio/som.js';

export function useSomLigado() {
  return useSyncExternalStore(som.assinar, som.ligado);
}
