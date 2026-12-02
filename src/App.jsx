/**
 * APP · Escolhe qual tela mostrar e guarda o que as telas compartilham.
 *
 * Telas: menu → jogo → (resultado dentro do jogo) → ranking / conquistas / perfil.
 * Não usamos biblioteca de rotas: um simples estado "tela" resolve.
 *
 * "chavePartida" muda a cada nova partida; como a tela do jogo usa essa chave,
 * o React a recria do zero. É assim que "Jogar novamente" zera tudo sem recarregar a página (UC14).
 */
import { useEffect, useState } from 'react';
import { useTema } from './hooks/useTema.js';
import { useConta } from './hooks/useConta.js';
import { useDadosDaConta } from './hooks/useDadosDaConta.js';
import { useSomLigado } from './hooks/useSom.js';
import { som } from './audio/som.js';
import { sair } from './servidor/api.js';
import { salvarJogador } from './armazenamento/armazenamento.js';
import Fundo from './componentes/Fundo.jsx';
import Topo from './componentes/Topo.jsx';
import Menu from './telas/Menu.jsx';
import NovaPartida from './telas/NovaPartida.jsx';
import Jogo from './telas/Jogo.jsx';
import Ranking from './telas/Ranking.jsx';
import Conquistas from './telas/Conquistas.jsx';
import Conta from './telas/Conta.jsx';
import Perfil from './telas/Perfil.jsx';

export default function App() {
  const [tela, setTela] = useState('menu'); // 'menu' | 'jogo' | 'ranking' | 'conquistas' | 'perfil'
  const [config, setConfig] = useState(null); // { jogador, dificuldade } da última partida
  const [chavePartida, setChavePartida] = useState(0);
  const [escolhendoPartida, setEscolhendoPartida] = useState(false);
  const [entrandoNaConta, setEntrandoNaConta] = useState(false);
  const { usuario, servidor, definirUsuario } = useConta();
  const dados = useDadosDaConta(usuario, servidor);
  const somLigado = useSomLigado();

  // Libera o áudio no primeiro toque ou tecla (regra dos navegadores) e liga cliques e a tecla M
  useEffect(() => som.instalar(), []);
  const [tema, alternarTema] = useTema();

  // O CSS usa data-tela para mudar o fundo (foto no menu, névoa no jogo)
  useEffect(() => {
    document.documentElement.dataset.tela = tela;
  }, [tela]);

  // ===== Ações de navegação =====
  const irParaMenu = () => setTela('menu');
  const irParaRanking = () => setTela('ranking');

  function comecarPartida(novaConfig) {
    if (usuario) salvarJogador(novaConfig.jogador); // visitante: nada fica salvo
    setConfig(novaConfig);
    setChavePartida((n) => n + 1);
    setEscolhendoPartida(false);
    setTela('jogo');
  }

  async function sairDaConta() {
    await sair();
    setTela('menu');
  }

  // UC14 · mesmas configurações, partida nova, sem recarregar a página
  const jogarNovamente = () => setChavePartida((n) => n + 1);

  return (
    <>
      <Fundo tela={tela} />
      <div className="app">
        <Topo
          mostrarLogo={tela !== 'menu'}
          jogador={tela !== 'menu' ? config?.jogador : null}
          tema={tema}
          aoAlternarTema={alternarTema}
          somDisponivel={som.disponivel()}
          somLigado={somLigado}
          aoAlternarSom={som.alternar}
        />

        {tela === 'menu' && (
          <Menu
            aoIniciar={() => setEscolhendoPartida(true)}
            aoRanking={irParaRanking}
            aoConquistas={() => setTela('conquistas')}
            servidor={servidor}
            usuario={usuario}
            publico={dados.publico}
            partidas={dados.partidas}
            aoConta={() => setEntrandoNaConta(true)}
            aoPerfil={() => setTela('perfil')}
          />
        )}
        {tela === 'jogo' && (
          <Jogo
            key={chavePartida}
            config={config}
            partidasDaConta={dados.partidas}
            conquistasDaConta={dados.conquistas}
            usuario={usuario}
            aoSincronizar={dados.recarregar}
            aoJogarNovamente={jogarNovamente}
            aoRanking={irParaRanking}
            aoMenu={irParaMenu}
          />
        )}
        {tela === 'ranking' && (
          <Ranking
            aoJogar={() => setEscolhendoPartida(true)}
            aoMenu={irParaMenu}
            publico={dados.publico}
            partidas={dados.partidas}
            falhou={dados.falhou}
          />
        )}
        {tela === 'conquistas' && <Conquistas aoMenu={irParaMenu} usuario={usuario} conquistas={dados.conquistas} />}
        {tela === 'perfil' && usuario && (
          <Perfil
            usuario={usuario}
            aoSair={sairDaConta}
            aoJogar={() => setEscolhendoPartida(true)}
            aoMenu={irParaMenu}
          />
        )}
      </div>

      {entrandoNaConta && (
        <Conta
          aoConcluir={(nome) => {
            definirUsuario(nome); // criou a conta ou entrou: já fica logado, sem entrar de novo
            setEntrandoNaConta(false);
          }}
          aoFechar={() => setEntrandoNaConta(false)}
        />
      )}

      {escolhendoPartida && (
        <NovaPartida
          usuario={usuario}
          aoComecar={comecarPartida}
          aoCriarConta={() => { setEscolhendoPartida(false); setEntrandoNaConta(true); }}
          aoFechar={() => setEscolhendoPartida(false)}
        />
      )}
    </>
  );
}
