/**
 * HOOK · Dados que vêm do banco (Supabase): ranking público e, se logado, partidas e conquistas da conta.
 *
 * As telas (menu, ranking, conquistas) leem DAQUI, nunca do localStorage. Assim visitante só vê o
 * ranking público, e quem está logado vê os mesmos dados em qualquer navegador.
 * "recarregar()" busca tudo de novo (chamado depois que uma partida é enviada).
 *
 * Quem usa: App.jsx
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { listarRankingPublico, listarPartidas, listarConquistas } from '../servidor/api.js';

export function useDadosDaConta(usuario, servidor) {
  const [publico, setPublico] = useState([]);
  const [partidas, setPartidas] = useState([]);
  const [conquistas, setConquistas] = useState({});
  const [falhou, setFalhou] = useState(false);
  const versao = useRef(0); // descarta respostas antigas (troca de usuário no meio da busca)

  const recarregar = useCallback(async () => {
    if (!servidor) return;
    const minha = ++versao.current;
    try {
      const [pub, minhas, conq] = await Promise.all([
        listarRankingPublico(),
        usuario ? listarPartidas() : [],
        usuario ? listarConquistas() : {},
      ]);
      if (minha !== versao.current) return;
      setPublico(pub);
      setPartidas(minhas);
      setConquistas(conq);
      setFalhou(false);
    } catch {
      if (minha === versao.current) setFalhou(true);
    }
  }, [usuario, servidor]);

  useEffect(() => {
    if (!usuario) {
      setPartidas([]);
      setConquistas({});
    }
    recarregar();
  }, [usuario, recarregar]);

  return { publico, partidas, conquistas, falhou, recarregar };
}
