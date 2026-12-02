// @vitest-environment node
//
// HU15 · Jogar no celular (requisito não funcional).
// O jsdom não calcula layout, então aqui conferimos as regras de CSS que garantem
// o comportamento. A conferência visual foi feita no Chrome (360, 390, 412 px e na horizontal), medindo overflow e alvos de toque.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

const ler = (caminho) => readFileSync(join(process.cwd(), caminho), 'utf8');

function listar(pasta) {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) return listar(caminho);
    return extname(caminho) === '.css' ? [caminho] : [];
  });
}

describe('HU15 · responsividade', () => {
  it('HU15: a página declara viewport e o CSS se adapta a telas pequenas', () => {
    expect(ler('index.html')).toContain('width=device-width');
    const css = listar('src').map((a) => readFileSync(a, 'utf8')).join('\n');
    expect(css).toContain('@media (max-width: 720px)');
  });

  it('HU15: a tabela inteira cabe na tela junto com o campo de resposta (sem rolar)', () => {
    const tabela = ler('src/componentes/TabelaPeriodica.css');
    // a caixa da tabela mede o espaço que sobra e a tabela escolhe o maior tamanho de casa que cabe
    expect(tabela).toMatch(/\.rolagem\s*{[^}]*container-type:\s*size/);
    expect(tabela).toMatch(/\.rolagem\s*{[^}]*overflow:\s*hidden/);
    expect(tabela).toMatch(/--c:\s*max\([^;]*min\([^;]*100cqw[^;]*100cqh/);
    expect(tabela).toMatch(/grid-template-columns:\s*repeat\(18,\s*var\(--c\)\)/);
    expect(tabela).not.toMatch(/min-width:\s*780px/);   // nada de tabela larga demais para a tela
    expect(tabela).not.toMatch(/width:\s*max-content/);
    expect(ler('src/estilos/global.css')).toMatch(/body\s*{[^}]*overflow:\s*hidden/); // a página em si não rola
  });
});

describe('Celular otimizado (medido no Chrome em 360, 390, 412 px e na horizontal)', () => {
  it('o campo de resposta encolhe e o botão Enter nunca sai da tela', () => {
    const css = ler('src/componentes/CampoResposta.css');
    expect(css).toMatch(/\.campo\s*{[^}]*min-width:\s*0/);
    expect(css).toMatch(/@media \(max-width: 720px\)[\s\S]*\.entrada \.botao\s*{[^}]*flex:\s*none/);
  });

  it('botões e abas têm pelo menos 44 px de altura para o toque', () => {
    expect(ler('src/componentes/Modal.css')).toMatch(/\.modal-x\s*{[^}]*width:\s*44px;\s*height:\s*44px/);
    expect(ler('src/componentes/Topo.css')).toMatch(/@media \(pointer: coarse\)[\s\S]*\.tema\s*{[^}]*44px/);
    expect(ler('src/telas/Jogo.css')).toMatch(/\.controles \.botao\s*{[^}]*height:\s*48px/);
    expect(ler('src/telas/Ranking.css')).toMatch(/\.segmento button\s*{[^}]*min-height:\s*44px/);
  });

  it('o hover fica só para quem tem mouse (no toque ele gruda depois do toque)', () => {
    expect(ler('src/componentes/Botao.css')).toMatch(/@media \(hover: hover\)[\s\S]*\.botao:hover/);
    expect(ler('src/componentes/TabelaPeriodica.css')).toMatch(/@media \(hover: hover\)[\s\S]*\.casa:hover/);
  });

  it('a tela acompanha a barra do navegador e a área segura do notch', () => {
    const global = ler('src/estilos/global.css');
    expect(global).toMatch(/\.app\s*{[^}]*height:\s*100dvh/);
    expect(global).toContain('safe-area-inset-left');
    expect(global).toContain('safe-area-inset-right');
    expect(global).toMatch(/touch-action:\s*manipulation/);
    expect(ler('src/componentes/Modal.css')).toContain('92dvh');
    expect(ler('index.html')).toContain('interactive-widget=resizes-content');
  });

  it('na horizontal o menu fica em duas colunas (texto e tabela viva) e rola se não couber', () => {
    const menu = ler('src/telas/Menu.css');
    expect(menu).toMatch(/\.menu\s*{[^}]*overflow-y:\s*auto/);
    expect(menu).toMatch(/@media \(max-height: 500px\) and \(orientation: landscape\)[\s\S]*\.menu\s*{[^}]*flex-direction:\s*row/);
    expect(menu).toMatch(/\.atalhos\s*{[^}]*grid-template-columns:\s*1fr 1fr/);
  });

  it('campos de texto têm 16 px ou mais (o iPhone dá zoom na página com fonte menor)', () => {
    for (const arquivo of ['src/telas/Conta.css', 'src/telas/NovaPartida.css']) {
      const fonte = ler(arquivo).match(/input\s*{[^}]*font-size:\s*(\d+)px/);
      expect(Number(fonte[1])).toBeGreaterThanOrEqual(16);
    }
    expect(Number(ler('src/componentes/CampoResposta.css').match(/\.campo\s*{[^}]*font-size:\s*(\d+)px/)[1])).toBeGreaterThanOrEqual(16);
  });

  it('em celular de 320 px o topo cabe com o botão de som (some o nome do jogador)', () => {
    expect(ler('src/componentes/Topo.css')).toMatch(/@media \(max-width: 359px\)[\s\S]*\.jogador\s*{\s*display:\s*none/);
  });
});

describe('HU15 · celular em pé com o teclado aberto', () => {
  it('HU15: o layout de celular na horizontal só vale para telas largas (teclado aberto não vira "paisagem")', () => {
    const jogo = ler('src/telas/Jogo.css');
    expect(jogo).toMatch(/@media \(max-height: 500px\) and \(orientation: landscape\) and \(min-width: 540px\)\s*{[^@]*grid-template-columns/);
    expect(jogo).not.toMatch(/@media \(max-height: 500px\) and \(orientation: landscape\)\s*{/);
  });

  it('HU15: o botão de enviar só ganha texto em tela larga; em pé, o campo fica com a largura toda', () => {
    expect(ler('src/telas/Jogo.css')).toMatch(/@media \(max-height: 500px\) and \(min-width: 540px\)\s*{[^}]*\.botao\s*{[^}]*width:\s*auto/);
  });
});

describe('HU15 · cabeçalho em celular de 360 px', () => {
  it('HU15: até 399 px o nome do jogador some do topo para o cabeçalho caber na tela', () => {
    expect(ler('src/componentes/Topo.css')).toMatch(/@media \(max-width: 399px\)\s*{\s*\.jogador \.nome\s*{\s*display:\s*none/);
  });
});
