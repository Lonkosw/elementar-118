/**
 * TELA · Perfil do jogador (precisa de conta).
 *
 * Mostra o resumo do jogador, as últimas partidas e o botão do relatório geral em PDF,
 * que traz a porcentagem de acerto de cada elemento em todas as partidas.
 * Os dados vêm do servidor (Supabase); se falhar, aparece um aviso com "Tentar de novo".
 *
 * Props: usuario, aoSair, aoJogar, aoMenu
 */
import { useCallback, useEffect, useState } from 'react';
import { TOTAL_ELEMENTOS } from '../dados/elementos.js';
import { buscarDificuldade } from '../dados/dificuldades.js';
import { formatarTempo } from '../logica/placar.js';
import { listarPartidas } from '../servidor/api.js';
import { resumoGeral, baixarRelatorioGeral } from '../relatorios/relatorioGeral.js';
import Botao from '../componentes/Botao.jsx';
import { IconePlay, IconeCasa } from '../componentes/Icones.jsx';
import './Perfil.css';

const ULTIMAS = 10;

export default function Perfil({ usuario, aoSair, aoJogar, aoMenu }) {
  const [estado, setEstado] = useState('carregando'); // 'carregando' | 'erro' | 'ok'
  const [partidas, setPartidas] = useState([]);
  const [mensagem, setMensagem] = useState('');

  const carregar = useCallback(() => {
    setEstado('carregando');
    listarPartidas()
      .then((lista) => {
        setPartidas(lista);
        setEstado('ok');
      })
      .catch((falha) => {
        setMensagem(falha.message);
        setEstado('erro');
      });
  }, []);

  useEffect(carregar, [carregar]);

  const resumo = resumoGeral(partidas);

  return (
    <section className="tela">
      <main className="pagina perfil">
        <h1>Perfil</h1>
        <p className="perfil-usuario">Jogador: <b>{usuario}</b></p>

        {estado === 'carregando' && <p className="vazio" role="status">Carregando suas partidas...</p>}

        {estado === 'erro' && (
          <div className="perfil-erro" role="alert">
            <p>{mensagem}</p>
            <Botao onClick={carregar}>Tentar de novo</Botao>
          </div>
        )}

        {estado === 'ok' && partidas.length === 0 && (
          <p className="vazio">Você ainda não tem partidas na conta. Jogue logado e elas aparecem aqui.</p>
        )}

        {estado === 'ok' && partidas.length > 0 && (
          <>
            <div className="perfil-numeros">
              <div className="stat"><small>Partidas</small><b>{resumo.partidas}</b></div>
              <div className="stat"><small>Vitórias</small><b>{resumo.vitorias}</b></div>
              <div className="stat"><small>Melhor</small><b>{resumo.melhorAcertos}<span className="total">/{TOTAL_ELEMENTOS}</span></b></div>
              <div className="stat"><small>Média</small><b>{resumo.mediaAcertos}</b></div>
            </div>

            <h2>Últimas partidas</h2>
            <table className="ranking perfil-tabela">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Nível</th>
                  <th className="num">Acertos</th>
                  <th className="num">Tempo</th>
                </tr>
              </thead>
              <tbody>
                {partidas.slice(0, ULTIMAS).map((p) => (
                  <tr key={p.id}>
                    <td>{new Date(p.data).toLocaleDateString('pt-BR')}</td>
                    <td>{buscarDificuldade(p.dificuldade).nome}</td>
                    <td className="num"><b>{p.acertos}</b>/{TOTAL_ELEMENTOS}</td>
                    <td className="num">{formatarTempo(p.tempoUsado)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <Botao variante="primario" onClick={() => baixarRelatorioGeral(usuario, partidas)}>
              Baixar relatório geral (PDF)
            </Botao>
          </>
        )}

        <div className="acoes">
          <Botao icone={IconePlay} onClick={aoJogar}>Jogar</Botao>
          <Botao variante="fantasma" icone={IconeCasa} onClick={aoMenu}>Menu</Botao>
          <Botao variante="fantasma" onClick={aoSair}>Sair da conta</Botao>
        </div>
      </main>
    </section>
  );
}
