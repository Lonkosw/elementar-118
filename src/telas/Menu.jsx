/**
 * TELA · Menu inicial (UC01 Consultar instruções, UC02, UC10, UC11).
 *
 * Nome do jogo, frase de apresentação, a tabela viva, o botão grande Iniciar jogo e os atalhos
 * Ranking, Conquistas, Como jogar e Entrar (convidado) ou Perfil (logado).
 * Mostra "Seu recorde" para quem já jogou e um convite para quem ainda não.
 * Com mouse, um brilho acompanha o cursor.
 *
 * Props: aoIniciar, aoRanking, aoConquistas, servidor, usuario, aoConta, aoPerfil
 */
import { useMemo, useState } from 'react';
import { ELEMENTOS, TOTAL_ELEMENTOS } from '../dados/elementos.js';
import { buscarDificuldade } from '../dados/dificuldades.js';
import { melhorResultado } from '../logica/ranking.js';
import { formatarTempo } from '../logica/placar.js';
import { carregarResultados, carregarJogador } from '../armazenamento/armazenamento.js';
import Logo from '../componentes/Logo.jsx';
import Botao from '../componentes/Botao.jsx';
import MiniTabela from '../componentes/MiniTabela.jsx';
import { IconePlay, IconeRanking, IconeMedalha, IconeAjuda, IconeUsuario } from '../componentes/Icones.jsx';
import ComoJogar from './ComoJogar.jsx';
import './Menu.css';

/** Atalho em cartão: ícone, nome e uma linha de apoio (a linha de apoio não entra no nome do botão). */
function Atalho({ icone: Icone, nome, apoio, ...resto }) {
  return (
    <button type="button" className="atalho" {...resto}>
      <span className="atalho-icone"><Icone /></span>
      <span className="atalho-texto">
        <b>{nome}</b>
        <small aria-hidden="true">{apoio}</small>
      </span>
    </button>
  );
}

/** Cartão "Seu recorde" (ou o convite, para quem ainda não jogou). */
function Recorde({ usuario, recorde }) {
  const saudacao = usuario ? `Olá, ${usuario}` : null;
  if (!recorde) {
    return (
      <div className="recorde-card vazio">
        {saudacao && <span className="recorde-ola">{saudacao}</span>}
        <span className="recorde-convite">Ainda sem recorde. Que tal ser o primeiro?</span>
      </div>
    );
  }
  const porcento = Math.round((recorde.acertos / TOTAL_ELEMENTOS) * 100);
  return (
    <div className="recorde-card">
      <div className="recorde-topo">
        <span className="recorde-rotulo">{saudacao ? `${saudacao} · seu recorde` : 'Seu recorde'}</span>
        <span className="recorde-valor"><b>{recorde.acertos}</b>/{TOTAL_ELEMENTOS}</span>
      </div>
      <div className="recorde-barra" role="presentation"><i style={{ width: `${porcento}%` }} /></div>
      <span className="recorde-detalhe">
        {buscarDificuldade(recorde.dificuldade).nome} · {formatarTempo(recorde.tempoUsado)}
        {recorde.venceu ? ' · tabela completa' : ''}
      </span>
    </div>
  );
}

const NOMES = ELEMENTOS.map((e) => e.nome);

export default function Menu({ aoIniciar, aoRanking, aoConquistas, servidor = false, usuario = null, aoConta, aoPerfil }) {
  const [mostrandoInstrucoes, setMostrandoInstrucoes] = useState(false);
  const recorde = useMemo(
    () => melhorResultado(carregarResultados(), usuario ?? carregarJogador()),
    [usuario],
  );

  // O brilho de fundo segue o mouse (só com mouse; no toque ele fica parado)
  function seguirMouse(evento) {
    if (evento.pointerType === 'touch') return;
    const caixa = evento.currentTarget.getBoundingClientRect();
    evento.currentTarget.style.setProperty('--mx', `${((evento.clientX - caixa.left) / caixa.width) * 100}%`);
    evento.currentTarget.style.setProperty('--my', `${((evento.clientY - caixa.top) / caixa.height) * 100}%`);
  }

  return (
    <section className="tela menu-tela" onPointerMove={seguirMouse}>
      <main className="menu">
        <div className="menu-hero">
          <p className="menu-selo"><span className="menu-ponto" />Jogo de memória · Química</p>
          <Logo grande />
          <p className="slogan">
            Quantos dos <b>118 elementos</b> você lembra<br />antes do tempo acabar?
          </p>
          <Recorde usuario={usuario} recorde={recorde} />
          <Botao variante="primario" icone={IconePlay} className="cta" onClick={aoIniciar}>Iniciar jogo</Botao>
          <div className="atalhos">
            <Atalho icone={IconeRanking} nome="Ranking" apoio="Os 10 melhores" onClick={aoRanking} />
            <Atalho icone={IconeMedalha} nome="Conquistas" apoio="Medalhas a ganhar" onClick={aoConquistas} />
            <Atalho icone={IconeAjuda} nome="Como jogar" apoio="Regras rápidas" onClick={() => setMostrandoInstrucoes(true)} />
            {servidor && (usuario
              ? <Atalho icone={IconeUsuario} nome="Perfil" apoio="Seu histórico" onClick={aoPerfil} />
              : <Atalho icone={IconeUsuario} nome="Entrar" apoio="Salve suas partidas" onClick={aoConta} />)}
          </div>
          <ul className="menu-fatos" aria-hidden="true">
            <li>Tabela completa</li>
            <li>3 níveis</li>
            <li>Até 15 minutos</li>
          </ul>
        </div>
        <MiniTabela />
      </main>

      <div className="faixa-nomes" aria-hidden="true">
        <div className="trilho">
          {[...NOMES, ...NOMES].map((nome, i) => <span key={i}>{nome}</span>)}
        </div>
      </div>
      <footer className="creditos">Theo Simão Lonkoski e Heloyse Angelina Ferreira, UTFPR Campo Mourão</footer>

      {mostrandoInstrucoes && <ComoJogar aoFechar={() => setMostrandoInstrucoes(false)} />}
    </section>
  );
}
