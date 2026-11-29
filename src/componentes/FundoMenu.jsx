/**
 * COMPONENTE · Fundo animado da tela de entrada (visual original, sem imagens).
 *
 * Camadas: névoa verde que respira, grade fina de papel milimetrado, feixes de luz e
 * partículas subindo como vapor de laboratório. Só decoração e só CSS (transform e opacidade),
 * então é leve. Quem tem "reduzir movimento" no sistema vê tudo parado.
 *
 * Quem usa: componentes/Fundo.jsx
 */
import './FundoMenu.css';

// Gerador simples com semente: as partículas são sempre as mesmas (sem sorteio a cada render)
function particulas(quantidade) {
  let semente = 7;
  const proximo = () => {
    semente = (semente * 16807) % 2147483647;
    return (semente - 1) / 2147483646;
  };
  return Array.from({ length: quantidade }, () => ({
    esquerda: Math.round(proximo() * 100),
    tamanho: 3 + Math.round(proximo() * 9),
    duracao: 14 + Math.round(proximo() * 18),
    atraso: -Math.round(proximo() * 30), // atraso negativo: já começam espalhadas pela tela
    deriva: Math.round((proximo() - 0.5) * 80),
    brilho: 0.25 + proximo() * 0.55,
  }));
}

const PARTICULAS = particulas(34);

export default function FundoMenu() {
  return (
    <div className="fundo-menu" aria-hidden="true">
      <div className="fm-nevoa a" />
      <div className="fm-nevoa b" />
      <div className="fm-nevoa c" />
      <div className="fm-grade" />
      <div className="fm-feixe" />
      <div className="fm-particulas">
        {PARTICULAS.map((p, i) => (
          <i
            key={i}
            style={{
              left: `${p.esquerda}%`,
              width: p.tamanho,
              height: p.tamanho,
              opacity: p.brilho,
              animationDuration: `${p.duracao}s`,
              animationDelay: `${p.atraso}s`,
              '--deriva': `${p.deriva}px`,
            }}
          />
        ))}
      </div>
      <div className="fm-vinheta" />
    </div>
  );
}
