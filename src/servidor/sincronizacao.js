/**
 * SERVIDOR · Envia as partidas do jogador logado para o Supabase, sem atrapalhar o jogo.
 *
 * - Convidado (sem login): não faz nada. A partida fica só no navegador, como sempre.
 * - Logado e com internet: a partida vai para o servidor.
 * - Logado mas sem internet: a partida entra na fila (localStorage) e é reenviada
 *   na próxima partida ou no próximo login. A fila guarda de quem é cada partida.
 *
 * Quem usa: hooks/usePartida.js, hooks/useConta.js
 */
import { usuarioAtual, enviarPartida } from './api.js';
import { carregarPendentes, salvarPendentes } from '../armazenamento/armazenamento.js';

/**
 * Envia "resultado" (se houver) e tudo o que estava na fila do usuário atual.
 * Devolve 'sem-login', 'ok' (nada ficou para trás) ou 'pendente' (ainda há partidas na fila).
 */
export async function sincronizarPartida(resultado = null) {
  const usuario = await usuarioAtual();
  if (!usuario) return 'sem-login';

  const fila = carregarPendentes();
  const deOutros = fila.filter((p) => p.usuario !== usuario);
  const deste = fila.filter((p) => p.usuario === usuario).map((p) => p.resultado);
  const paraEnviar = resultado ? [...deste.filter((r) => r.id !== resultado.id), resultado] : deste;

  const restantes = [];
  for (const r of paraEnviar) {
    try {
      await enviarPartida(r);
    } catch {
      restantes.push({ usuario, resultado: r });
    }
  }
  salvarPendentes([...deOutros, ...restantes]);
  return restantes.length === 0 ? 'ok' : 'pendente';
}
