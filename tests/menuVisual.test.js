// @vitest-environment node
//
// Tela de entrada: regras de CSS que o jsdom não consegue medir. A conferência visual foi feita
// no Chrome (12 tamanhos, tema escuro e claro): sem rolagem, sem vazamento e alvos de toque de 44 px.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { ELEMENTOS } from '../src/dados/elementos.js';

const ler = (caminho) => readFileSync(join(process.cwd(), caminho), 'utf8');
const listar = (pasta) => readdirSync(pasta).flatMap((n) => {
  const c = join(pasta, n);
  return statSync(c).isDirectory() ? listar(c) : [c];
});

describe('Tela de entrada · identidade original', () => {
  it('não usa mais a foto da série: nem o arquivo, nem nenhuma referência a ela', () => {
    expect(existsSync(join(process.cwd(), 'public/menu-foto.jpg'))).toBe(false);
    for (const arquivo of listar('src').filter((a) => ['.css', '.jsx', '.js'].includes(extname(a)))) {
      expect(readFileSync(arquivo, 'utf8'), arquivo).not.toContain('menu-foto');
    }
    expect(ler('index.html')).not.toContain('menu-foto');
  });

  it('o fundo é todo feito de CSS (sem imagens externas)', () => {
    const css = ler('src/componentes/FundoMenu.css') + ler('src/componentes/MiniTabela.css') + ler('src/telas/Menu.css');
    expect(css).not.toMatch(/url\(['"]?\/?[\w./-]+\.(jpg|jpeg|png|webp)/i);
  });
});

describe('Tela de entrada · cores e movimento', () => {
  it('toda categoria de elemento tem a sua cor na tabela viva', () => {
    const css = ler('src/componentes/MiniTabela.css');
    for (const categoria of new Set(ELEMENTOS.map((e) => e.categoria))) {
      expect(css, `sem cor para ${categoria}`).toContain(`.mc[data-c='${categoria}']`);
    }
  });

  it('as animações só mexem em opacidade e transformação (leves para o celular)', () => {
    const css = ler('src/componentes/FundoMenu.css') + ler('src/componentes/MiniTabela.css') + ler('src/telas/Menu.css');
    // lê o conteúdo de cada @keyframes contando as chaves (as animações têm chaves por dentro)
    const quadros = [];
    for (const inicio of css.matchAll(/@keyframes [\w-]+ \{/g)) {
      let fundo = 1;
      let i = inicio.index + inicio[0].length;
      const comeco = i;
      while (fundo > 0 && i < css.length) {
        if (css[i] === '{') fundo += 1;
        if (css[i] === '}') fundo -= 1;
        i += 1;
      }
      quadros.push(css.slice(comeco, i - 1));
    }
    expect(quadros.length).toBeGreaterThanOrEqual(10);
    expect(quadros.join('\n')).not.toMatch(/\b(width|height|top|left|margin|padding|box-shadow|background)\s*:/);
  });

  it('as casas da tabela viva não têm animação própria (poucas acendem por vez, por classe)', () => {
    const css = ler('src/componentes/MiniTabela.css');
    const regrasDasCasas = [...css.matchAll(/(^|\n)(\.mc[^{]*)\{([^}]*)\}/g)].map((m) => m[3]).join('\n');
    expect(regrasDasCasas).not.toMatch(/animation\s*:/); // 118 animações derrubavam o celular fraco para 21 fps
    expect(css).toMatch(/\.mc\.acesa b/);
  });

  it('quem pede menos movimento ao sistema vê tudo parado, e o menu ainda tem casas acesas', () => {
    for (const arquivo of ['src/componentes/FundoMenu.css', 'src/componentes/MiniTabela.css', 'src/telas/Menu.css']) {
      expect(ler(arquivo), arquivo).toContain('prefers-reduced-motion: reduce');
    }
    expect(ler('src/componentes/MiniTabela.css')).toMatch(/prefers-reduced-motion[\s\S]*nth-child\(7n \+ 2\)::before\s*{\s*opacity:\s*1/);
  });

  it('o brilho do mouse só vale com mouse (hover) e os cartões não "grudam" no toque', () => {
    expect(ler('src/telas/Menu.css')).toMatch(/@media \(hover: hover\)[\s\S]*\.atalho:hover/);
    expect(ler('src/componentes/MiniTabela.css')).toMatch(/@media \(hover: hover\) and \(pointer: fine\)[\s\S]*\.mc:hover/);
  });
});

describe('Tela de entrada · encaixe nas telas', () => {
  const menu = ler('src/telas/Menu.css');

  it('no computador o texto fica à esquerda e a tabela viva à direita', () => {
    expect(menu).toMatch(/@media \(min-width: 960px\) and \(min-height: 560px\)[\s\S]*\.menu\s*{[^}]*flex-direction:\s*row/);
  });

  it('a caixa da tabela viva não encolhe em celular pequeno (já sumiu uma vez)', () => {
    expect(menu).toMatch(/\.mini-caixa\s*{[^}]*flex:\s*0 0 auto/);
  });

  it('em celular pequeno e baixo cai o que é só enfeite para a tabela ainda caber', () => {
    expect(menu).toMatch(/@media \(max-width: 720px\) and \(max-height: 660px\)[\s\S]*\.recorde-card[\s\S]*\.faixa-nomes[\s\S]*display:\s*none/);
  });

  it('os atalhos têm pelo menos 44 px de altura para o toque', () => {
    expect(Number(menu.match(/\.atalho\s*{[^}]*min-height:\s*(\d+)px/)[1])).toBeGreaterThanOrEqual(44);
    expect(Number(menu.match(/\.menu-hero > \.botao\.cta\s*{[^}]*height:\s*(\d+)px/)[1])).toBeGreaterThanOrEqual(44);
  });
});
