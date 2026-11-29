/**
 * COMPONENTE · Campo onde o jogador digita o nome do elemento (UC04 / HU04).
 *
 * Envio automático, sem apertar Enter:
 *   - nome certo e completo: envia na hora;
 *   - nome com pequeno erro de digitação (ou sem acento): envia quando o jogador faz uma pausa;
 *   - o que não é elemento só é enviado com Enter (e aí desconta o tempo).
 * Enter (ou o botão) continua enviando qualquer coisa e limpa o campo. O cursor fica sempre no campo.
 * Quando a resposta não existe, o campo treme (prop "tremer").
 *
 * Props: aoEnviar(texto), tremer (número que muda a cada erro), desativado
 */
import { useEffect, useRef, useState } from 'react';
import { quandoEnviar } from '../logica/validarResposta.js';
import Botao from './Botao.jsx';
import { IconeEnter } from './Icones.jsx';
import './CampoResposta.css';

/** Quanto tempo parado (em ms) para enviar um nome com erro de digitação. */
export const PAUSA_PARA_ENVIAR = 900;

export default function CampoResposta({ aoEnviar, tremer, desativado = false }) {
  const [texto, setTexto] = useState('');
  const [tremendo, setTremendo] = useState(false);
  const campo = useRef(null);
  const espera = useRef(null); // contagem da pausa antes de enviar um nome com erro de digitação

  // O cursor já fica no campo ao começar e ao voltar da pausa
  useEffect(() => {
    if (!desativado) campo.current?.focus();
  }, [desativado]);

  // Treme sempre que "tremer" muda (a cada resposta inexistente)
  useEffect(() => {
    if (tremer) setTremendo(true);
  }, [tremer]);

  // Se a partida pausa ou a tela sai, cancela qualquer envio que estava esperando
  useEffect(() => {
    if (desativado) clearTimeout(espera.current);
    return () => clearTimeout(espera.current);
  }, [desativado]);

  function enviarTexto(valor) {
    clearTimeout(espera.current);
    aoEnviar(valor);
    setTexto('');
    campo.current?.focus();
  }

  function aoDigitar(evento) {
    const valor = evento.target.value;
    setTexto(valor);
    clearTimeout(espera.current);
    if (desativado) return;
    const quando = quandoEnviar(valor);
    if (quando === 'agora') enviarTexto(valor);
    else if (quando === 'depois') espera.current = setTimeout(() => enviarTexto(valor), PAUSA_PARA_ENVIAR);
  }

  function enviar(evento) {
    evento.preventDefault();
    enviarTexto(texto);
  }

  return (
    <form className="entrada" onSubmit={enviar}>
      <input
        ref={campo}
        className={`campo ${tremendo ? 'treme' : ''}`}
        value={texto}
        onChange={aoDigitar}
        onAnimationEnd={() => setTremendo(false)}
        placeholder="Digite o nome de um elemento"
        aria-label="Nome do elemento"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        enterKeyHint="send"
        disabled={desativado}
      />
      <Botao type="submit" variante="primario" icone={IconeEnter} disabled={desativado}>Enter</Botao>
    </form>
  );
}
