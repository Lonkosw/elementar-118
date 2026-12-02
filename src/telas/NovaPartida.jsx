/**
 * TELA · Nova partida (UC02 Iniciar partida, que inclui UC03 Selecionar dificuldade).
 *
 * Pede a dificuldade (Normal já vem marcada).
 * Logado: joga com o nome de usuário da conta.
 * Visitante: não digita nome (nada fica salvo) e vê um aviso com o atalho para criar conta.
 * Toda partida passa por aqui, então toda partida tem dificuldade.
 *
 * Props: usuario (nome da conta, ou null para visitante), aoComecar({ jogador, dificuldade }), aoCriarConta, aoFechar
 */
import { useState } from 'react';
import { NOME_VISITANTE } from '../logica/partida.js';
import Modal from '../componentes/Modal.jsx';
import Botao from '../componentes/Botao.jsx';
import { IconePlay } from '../componentes/Icones.jsx';
import { DIFICULDADES, DIFICULDADE_PADRAO } from '../dados/dificuldades.js';
import { formatarTempo } from '../logica/placar.js';
import './NovaPartida.css';

// Explica, na hora de escolher, o que o erro custa em cada dificuldade.
const TEXTO_PENALIDADE = {
  facil: 'Errar não desconta tempo.',
  normal: 'Cada erro desconta tempo: 3 s, 6 s, 9 s...',
  dificil: 'Cada erro desconta tempo: 5 s, 10 s, 15 s...',
};

export default function NovaPartida({ usuario = null, aoComecar, aoCriarConta, aoFechar }) {
  const [dificuldade, setDificuldade] = useState(DIFICULDADE_PADRAO);

  function comecar(evento) {
    evento.preventDefault();
    aoComecar({ jogador: usuario ?? NOME_VISITANTE, dificuldade });
  }

  return (
    <Modal titulo="Nova partida" aoFechar={aoFechar}>
      <form className="nova-partida" onSubmit={comecar}>
        {usuario ? (
          <p className="jogando-como">Jogando como <b>{usuario}</b></p>
        ) : (
          <div className="aviso-visitante" role="note">
            <b>Você está jogando como visitante.</b>
            <p>Nada fica salvo: nem partida, nem recorde, nem conquistas. Não precisa colocar nome.</p>
            <p>Para salvar o seu progresso, crie uma conta.</p>
            {aoCriarConta && (
              <button type="button" className="aviso-visitante-acao" onClick={aoCriarConta}>Criar conta</button>
            )}
          </div>
        )}

        <span className="rotulo" id="rotulo-dificuldade">Dificuldade</span>
        <div className="dificuldades" role="radiogroup" aria-labelledby="rotulo-dificuldade">
          {DIFICULDADES.map((d) => (
            <button
              key={d.id}
              type="button"
              role="radio"
              aria-checked={dificuldade === d.id}
              className={`opcao ${dificuldade === d.id ? 'sel' : ''}`}
              onClick={() => setDificuldade(d.id)}
            >
              <b>{d.nome}</b>
              <small>{formatarTempo(d.segundos)}</small>
            </button>
          ))}
        </div>
        <p className="dica-penalidade">{TEXTO_PENALIDADE[dificuldade]}</p>

        <div className="modal-acoes">
          <Botao variante="fantasma" onClick={aoFechar}>Cancelar</Botao>
          <Botao type="submit" variante="primario" icone={IconePlay} autoFocus>Começar</Botao>
        </div>
      </form>
    </Modal>
  );
}
