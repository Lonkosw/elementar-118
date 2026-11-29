/**
 * COMPONENTE · Cabeçalho: logo (fora do menu), nome do jogador e botão de tema.
 *
 * Props:
 *   mostrarLogo  false no menu (lá o logo grande já aparece)
 *   jogador      nome do jogador atual (opcional)
 *   tema         'escuro' | 'claro'
 *   aoAlternarTema
 *   somDisponivel, somLigado, aoAlternarSom   botão de mudo (só aparece se o navegador tem Web Audio)
 */
import Logo from './Logo.jsx';
import { IconeUsuario, IconeSol, IconeLua, IconeSom, IconeMudo } from './Icones.jsx';
import './Topo.css';

export default function Topo({ mostrarLogo, jogador, tema, aoAlternarTema, somDisponivel = false, somLigado = true, aoAlternarSom }) {
  const irParaClaro = tema === 'escuro';

  return (
    <header className="topo">
      {mostrarLogo && <Logo />}
      <div className="conta">
        {jogador && (
          <span className="jogador" title="Jogador atual">
            <span className="avatar"><IconeUsuario /></span>
            <span className="nome">{jogador}</span>
          </span>
        )}
        {somDisponivel && (
          <button
            type="button"
            className="tema som"
            onClick={aoAlternarSom}
            aria-label={somLigado ? 'Desligar o som' : 'Ligar o som'}
            aria-pressed={!somLigado}
            title={somLigado ? 'Som ligado (M)' : 'Som desligado (M)'}
          >
            {somLigado ? <IconeSom /> : <IconeMudo />}
          </button>
        )}
        <button
          type="button"
          className="tema"
          onClick={aoAlternarTema}
          aria-label={irParaClaro ? 'Mudar para o tema claro' : 'Mudar para o tema escuro'}
          title={irParaClaro ? 'Tema claro' : 'Tema escuro'}
        >
          {irParaClaro ? <IconeSol /> : <IconeLua />}
        </button>
      </div>
    </header>
  );
}
