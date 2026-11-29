/**
 * TELA · Menu inicial (UC01 Consultar instruções, UC02, UC10, UC11).
 *
 * Nome do jogo, frase de apresentação e os botões
 * Iniciar jogo, Ranking, Conquistas e Como jogar.
 * Com o servidor configurado também aparece "Entrar" (convidado) ou "Perfil" (logado).
 */
import { useState } from 'react';
import Logo from '../componentes/Logo.jsx';
import Botao from '../componentes/Botao.jsx';
import { IconePlay, IconeRanking, IconeMedalha, IconeAjuda, IconeUsuario } from '../componentes/Icones.jsx';
import ComoJogar from './ComoJogar.jsx';
import './Menu.css';

export default function Menu({ aoIniciar, aoRanking, aoConquistas, servidor = false, usuario = null, aoConta, aoPerfil }) {
  const [mostrandoInstrucoes, setMostrandoInstrucoes] = useState(false);

  return (
    <section className="tela">
      <main className="menu">
        <Logo grande />
        <p className="slogan">
          Quantos dos <b>118 elementos</b> você lembra<br />antes do tempo acabar?
        </p>
        <div className="botoes">
          <Botao variante="primario" icone={IconePlay} onClick={aoIniciar}>Iniciar jogo</Botao>
          <Botao icone={IconeRanking} onClick={aoRanking}>Ranking</Botao>
          <Botao icone={IconeMedalha} onClick={aoConquistas}>Conquistas</Botao>
          {servidor && (
            usuario
              ? <Botao icone={IconeUsuario} onClick={aoPerfil}>Perfil</Botao>
              : <Botao icone={IconeUsuario} onClick={aoConta}>Entrar</Botao>
          )}
          <Botao variante="fantasma" icone={IconeAjuda} onClick={() => setMostrandoInstrucoes(true)}>Como jogar</Botao>
        </div>
      </main>
      <footer className="creditos">Theo Simão Lonkoski e Heloyse Angelina Ferreira, UTFPR Campo Mourão</footer>

      {mostrandoInstrucoes && <ComoJogar aoFechar={() => setMostrandoInstrucoes(false)} />}
    </section>
  );
}
