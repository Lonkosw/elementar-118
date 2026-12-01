/**
 * HOOK · Liga a lógica da partida (logica/partida.js) à tela.
 *
 * Ele faz três coisas:
 *  1. guarda o estado da partida e expõe as ações (responder, pausar, desistir...);
 *  2. roda o cronômetro enquanto a partida está em andamento;
 *  3. se o jogador estiver logado, salva as conquistas (UC12) e o resultado final (UC13) e envia
 *     tudo ao servidor. Visitante joga sem salvar nada e sem conquistas.
 *
 * Quem usa: telas/Jogo.jsx
 */
import { useEffect, useReducer, useRef, useState } from 'react';
import {
  criarPartida, responder, passarSegundo, pausar, continuar, desistir,
  partidaEncerrada, montarResultado,
} from '../logica/partida.js';
import { ehNovoRecorde } from '../logica/ranking.js';
import { salvarConquistas, salvarResultado } from '../armazenamento/armazenamento.js';
import { sincronizarPartida } from '../servidor/sincronizacao.js';
import { enviarConquistas } from '../servidor/api.js';
import { useCronometro } from './useCronometro.js';

// ===== 1. REDUCER: traduz cada ação da tela numa função da lógica =====
function reduzir(partida, acao) {
  switch (acao.tipo) {
    case 'responder': return responder(partida, acao.texto);
    case 'segundo': return passarSegundo(partida);
    case 'pausar': return pausar(partida);
    case 'continuar': return continuar(partida);
    case 'desistir': return desistir(partida);
    default: return partida;
  }
}

// ===== 2. O HOOK =====
/**
 * "partidasDaConta" e "conquistasDaConta" vêm do banco (só existem para quem está logado).
 * "aoSincronizar" é chamado depois do envio ao servidor, para as telas buscarem os dados novos.
 */
export function usePartida({
  jogador, dificuldade, usuario = null, partidasDaConta = [], conquistasDaConta = {}, aoSincronizar,
}) {
  const [partida, enviar] = useReducer(reduzir, null, () =>
    criarPartida({
      jogador,
      dificuldade,
      conquistasJaDesbloqueadas: Object.keys(conquistasDaConta),
      conquistasAtivas: Boolean(usuario), // visitante: sem conquistas
    }),
  );
  const [novoRecorde, setNovoRecorde] = useState(false);
  const resultadoSalvoDe = useRef(null); // evita salvar duas vezes a mesma partida

  // Cronômetro: 1 tique por segundo, só enquanto a partida está em andamento
  useCronometro(partida.status === 'andamento', () => enviar({ tipo: 'segundo' }));

  // UC12 · guarda as conquistas assim que são desbloqueadas
  useEffect(() => {
    if (usuario && partida.conquistasNovas.length > 0) {
      salvarConquistas(partida.conquistasNovas);
      // Logado: manda também para o servidor (falha de rede é recuperada ao abrir a tela de conquistas).
      const agora = new Date().toISOString();
      enviarConquistas(Object.fromEntries(partida.conquistasNovas.map((id) => [id, agora])))
        .then(() => aoSincronizar?.())
        .catch(() => {});
    }
  }, [partida.conquistasNovas]);

  // UC13 · ao encerrar, confere o recorde e salva o resultado no ranking
  useEffect(() => {
    if (!partidaEncerrada(partida) || resultadoSalvoDe.current === partida.id) return;
    resultadoSalvoDe.current = partida.id;
    const resultado = montarResultado(partida);
    // "Novo recorde" só faz sentido com conta: visitante não tem histórico no banco para comparar.
    setNovoRecorde(Boolean(usuario) && ehNovoRecorde(partidasDaConta, resultado)); // antes de salvar!
    if (usuario) salvarResultado(resultado); // visitante: nada fica salvo, nem no navegador
    // Logado: envia também para o servidor. Falha de rede não pode atrapalhar o jogo.
    sincronizarPartida(resultado).then(() => aoSincronizar?.()).catch(() => {});
  }, [partida]);

  return {
    partida,
    novoRecorde,
    responder: (texto) => enviar({ tipo: 'responder', texto }),
    pausar: () => enviar({ tipo: 'pausar' }),
    continuar: () => enviar({ tipo: 'continuar' }),
    desistir: () => enviar({ tipo: 'desistir' }),
  };
}
