/**
 * TELA · Como jogar (UC01 / HU01).
 *
 * Janela com as instruções. Fecha pelo X, pelo botão "Entendi" ou pela tecla Esc.
 */
import Modal from '../componentes/Modal.jsx';
import Botao from '../componentes/Botao.jsx';
import './ComoJogar.css';

export default function ComoJogar({ aoFechar }) {
  return (
    <Modal titulo="Como jogar" aoFechar={aoFechar}>
      <div className="instrucoes">
        <p>
          A tabela periódica começa em branco. Digite o nome de um dos <b>118 elementos</b>.
          Acentos, maiúsculas e espaços não importam.
        </p>
        <p>
          <b>Não precisa apertar Enter:</b> o nome certo é enviado sozinho. Com um errinho de
          digitação (uma letra trocada, a mais ou a menos), ele é enviado quando você faz uma pausa.
          Só o que não é elemento precisa de <kbd>Enter</kbd>, e aí o erro conta.
        </p>
        <ul>
          <li><b>Acertou:</b> a casa acende com o símbolo e o nome.</li>
          <li><b>Já digitado:</b> a casa pisca e o jogo avisa que já está na tabela.</li>
          <li><b>Não existe:</b> o campo treme e o jogo avisa.</li>
        </ul>
        <p>
          Não há vidas nem pontos: o placar é o número de acertos. A cada 10 acertos você
          sobe de nível.
        </p>
        <p>
          <b>Erros custam tempo no Normal e no Difícil.</b> Digitar algo que não é elemento ou
          repetir um que já está na tabela desconta segundos do relógio, e o desconto cresce a cada
          erro: no Normal 3 s, 6 s, 9 s...; no Difícil 5 s, 10 s, 15 s... (no máximo 30 s por erro).
          No Fácil errar não desconta nada.
        </p>
        <p>
          A partida termina quando você <b>completa os 118</b> (vitória), quando o
          <b> tempo acaba</b> ou quando você <b>desiste</b> (derrota). Os melhores resultados vão para o Ranking.
        </p>
      </div>
      <div className="modal-acoes">
        <Botao variante="primario" onClick={aoFechar}>Entendi</Botao>
      </div>
    </Modal>
  );
}
