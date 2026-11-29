/**
 * HOOK · Quem está logado agora.
 *
 * Devolve { usuario, servidor, definirUsuario } onde "usuario" é o nome do jogador logado (ou null,
 * quando é convidado) e "servidor" diz se o Supabase está configurado.
 * Ao entrar, reenvia as partidas que ficaram na fila por falta de internet.
 *
 * "definirUsuario(nome)" é chamado assim que o login ou o cadastro dá certo: o jogo já mostra o
 * jogador logado, sem esperar nenhum aviso do servidor.
 *
 * Quem usa: App.jsx
 */
import { useEffect, useState } from 'react';
import { servidorAtivo, usuarioAtual, aoMudarUsuario } from '../servidor/api.js';
import { sincronizarPartida } from '../servidor/sincronizacao.js';

export function useConta() {
  const [usuario, setUsuario] = useState(null);

  useEffect(() => {
    if (!servidorAtivo()) return undefined;
    let vivo = true;
    usuarioAtual().then((nome) => vivo && setUsuario(nome));
    const parar = aoMudarUsuario((nome) => {
      if (!vivo) return;
      setUsuario(nome);
      if (nome) sincronizarPartida().catch(() => {});
    });
    return () => {
      vivo = false;
      parar();
    };
  }, []);

  const definirUsuario = (nome) => {
    setUsuario(nome);
    if (nome) sincronizarPartida().catch(() => {});
  };

  return { usuario, servidor: servidorAtivo(), definirUsuario };
}
