/**
 * COMPONENTE · Tabela periódica "viva" da tela de entrada (só decoração).
 *
 * Algumas casas acendem por vez, cada uma com a cor da sua categoria, e um feixe de luz varre a
 * tabela de tempos em tempos. Com mouse, as casas também reagem ao passar o cursor.
 * É decoração: fica escondida de leitores de tela e não revela nada da partida.
 *
 * Por que não deixar as 118 casas animando para sempre? Isso derruba a fluidez em celular fraco
 * (medido: de 82 para 21 quadros por segundo). Aqui só umas poucas casas mudam por vez, trocando
 * uma classe CSS ("acesa") a cada meio segundo; o resto da tabela fica parado.
 *
 * Quem usa: telas/Menu.jsx
 */
import { useEffect, useRef } from 'react';
import { ELEMENTOS } from '../dados/elementos.js';
import './MiniTabela.css';

export const ACESAS_NO_COMPUTADOR = 9;  // casas acesas ao mesmo tempo
export const ACESAS_NO_CELULAR = 5;
export const INTERVALO_MS = 520;        // a cada quanto tempo uma casa nova acende
export const DURACAO_MS = 2800;         // quanto tempo fica acesa (mais um pouco de sorteio)

export default function MiniTabela() {
  const caixa = useRef(null);

  useEffect(() => {
    const raiz = caixa.current;
    const menosMovimento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!raiz || menosMovimento) return undefined; // com "reduzir movimento" o CSS deixa algumas acesas, paradas

    const casas = [...raiz.querySelectorAll('.mc')];
    const limite = window.matchMedia?.('(max-width: 720px)').matches ? ACESAS_NO_CELULAR : ACESAS_NO_COMPUTADOR;
    const acesas = new Set();
    const apagar = new Set();

    function acender() {
      if (acesas.size >= limite) return;
      const casa = casas[Math.floor(Math.random() * casas.length)];
      if (acesas.has(casa)) return;
      acesas.add(casa);
      casa.classList.add('acesa');
      const relogio = setTimeout(() => {
        casa.classList.remove('acesa');
        acesas.delete(casa);
        apagar.delete(relogio);
      }, DURACAO_MS + Math.random() * 1800);
      apagar.add(relogio);
    }

    for (let i = 0; i < limite; i++) acender(); // a tabela já abre com casas acesas
    const ritmo = setInterval(acender, INTERVALO_MS);
    return () => {
      clearInterval(ritmo);
      apagar.forEach(clearTimeout);
      casas.forEach((c) => c.classList.remove('acesa'));
    };
  }, []);

  return (
    <div className="mini-caixa" aria-hidden="true" ref={caixa}>
      <div className="mini">
        {ELEMENTOS.map((e) => (
          <i
            key={e.numero}
            className="mc"
            data-c={e.categoria}
            style={{ gridRow: e.linha, gridColumn: e.coluna }}
          >
            <b>{e.simbolo}</b>
          </i>
        ))}
      </div>
    </div>
  );
}
