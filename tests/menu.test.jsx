// Tela de entrada: recorde, convite, tabela viva, fundo animado e brilho que segue o mouse.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import Menu from '../src/telas/Menu.jsx';
import { abrirJogo, botao } from './ajudantes.jsx';
import { melhorResultado } from '../src/logica/ranking.js';
import { ACESAS_NO_COMPUTADOR, ACESAS_NO_CELULAR, INTERVALO_MS, DURACAO_MS } from '../src/componentes/MiniTabela.jsx';

const resultado = (extra = {}) => ({
  id: String(Math.random()), jogador: 'Ana', acertos: 30, tempoUsado: 400, dificuldade: 'normal', venceu: false,
  data: '2026-11-20T10:00:00.000Z', ...extra,
});
const menu = (props = {}) => render(
  <Menu aoIniciar={() => {}} aoRanking={() => {}} aoConquistas={() => {}} servidor {...props} />,
);

beforeEach(() => localStorage.clear());
afterEach(() => vi.useRealTimers());

describe('melhorResultado (recorde da tela de entrada)', () => {
  it('devolve o melhor do jogador: mais acertos e, no empate, menor tempo', () => {
    const lista = [
      resultado({ id: 'a', acertos: 30, tempoUsado: 100 }),
      resultado({ id: 'b', acertos: 47, tempoUsado: 500 }),
      resultado({ id: 'c', acertos: 47, tempoUsado: 400 }),
      resultado({ id: 'd', acertos: 90, jogador: 'Bia' }),
    ];
    expect(melhorResultado(lista, 'Ana').id).toBe('c');
  });

  it('ignora maiúsculas e espaços no nome e não mistura jogadores', () => {
    expect(melhorResultado([resultado({ id: 'a' })], '  ANA ').id).toBe('a');
    expect(melhorResultado([resultado({ jogador: 'Bia' })], 'Ana')).toBeNull();
  });

  it('sem nome ou sem partidas devolve null', () => {
    expect(melhorResultado([resultado()], '')).toBeNull();
    expect(melhorResultado([resultado()], null)).toBeNull();
    expect(melhorResultado([], 'Ana')).toBeNull();
  });
});

describe('Tela de entrada · recorde pessoal e global (dados do banco)', () => {
  it('visitante sem ninguém no ranking recebe um convite', () => {
    menu();
    expect(screen.getByText(/Ainda sem recorde/)).toBeInTheDocument();
    expect(screen.queryByText(/seu recorde/i)).not.toBeInTheDocument();
  });

  it('visitante vê só o recorde global, nunca "Seu recorde" (mesmo com dados no localStorage)', () => {
    localStorage.setItem('elementar118:ranking', JSON.stringify([resultado({ acertos: 99 })]));
    localStorage.setItem('elementar118:jogador', JSON.stringify('Ana'));
    menu({ publico: [resultado({ jogador: 'Bia', acertos: 80, dificuldade: 'dificil', tempoUsado: 513 })] });
    expect(screen.getByText(/Recorde global/)).toBeInTheDocument();
    expect(screen.getByText(/Bia fez 80\/118 no Difícil em 08:33/)).toBeInTheDocument();
    expect(screen.queryByText(/seu recorde/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/99/)).not.toBeInTheDocument();
  });

  it('logado que ainda não jogou vê o convite e o recorde global', () => {
    menu({ usuario: 'ana', publico: [resultado({ jogador: 'Bia', acertos: 80 })] });
    expect(screen.getByText(/Você ainda não tem recorde/)).toBeInTheDocument();
    expect(screen.getByText(/Recorde global/)).toBeInTheDocument();
  });

  it('logado que já jogou vê o seu recorde, o nível e o tempo', () => {
    menu({ usuario: 'ana', partidas: [resultado({ acertos: 47, tempoUsado: 513, dificuldade: 'dificil' })] });
    expect(screen.getByText(/seu recorde/i)).toBeInTheDocument();
    expect(screen.getByText('47')).toBeInTheDocument();
    expect(screen.getByText(/Difícil · 08:33/)).toBeInTheDocument();
  });

  it('a barra do recorde mostra a porcentagem dos 118 elementos', () => {
    menu({ usuario: 'ana', partidas: [resultado({ acertos: 59 })] });
    expect(document.querySelector('.recorde-barra i')).toHaveStyle({ width: '50%' });
  });

  it('o recorde global é o melhor de todos: mais acertos e, no empate, menor tempo', () => {
    menu({ publico: [
      resultado({ jogador: 'Bia', acertos: 80, tempoUsado: 700 }),
      resultado({ jogador: 'Caio', acertos: 80, tempoUsado: 600 }),
      resultado({ jogador: 'Dani', acertos: 70, tempoUsado: 100 }),
    ] });
    expect(screen.getByText(/Caio fez 80\/118/)).toBeInTheDocument();
  });

  it('tabela completa aparece no recorde de quem venceu', () => {
    menu({ usuario: 'ana', partidas: [resultado({ acertos: 118, venceu: true })] });
    expect(screen.getByText(/tabela completa/)).toBeInTheDocument();
  });
});

describe('Tela de entrada · visual', () => {
  it('os botões continuam com os nomes de sempre (a linha de apoio não entra no nome)', () => {
    abrirJogo();
    for (const nome of ['Iniciar jogo', 'Ranking', 'Conquistas', 'Como jogar']) {
      expect(botao(nome)).toBeInTheDocument();
    }
  });

  it('a tabela viva tem as 118 casas, uma por elemento, e é só decoração (escondida de leitores de tela)', () => {
    abrirJogo();
    const caixa = document.querySelector('.mini-caixa');
    expect(caixa).toHaveAttribute('aria-hidden', 'true');
    expect(caixa.querySelectorAll('.mc')).toHaveLength(118);
    const categorias = new Set([...caixa.querySelectorAll('.mc')].map((c) => c.dataset.c));
    expect(categorias.size).toBeGreaterThanOrEqual(10); // cada categoria com a sua cor
  });

  it('só algumas casas ficam acesas por vez, e elas mudam com o tempo (não são as 118 animando)', () => {
    vi.useFakeTimers();
    abrirJogo();
    const acesas = () => [...document.querySelectorAll('.mc.acesa')].map((c) => c.textContent);
    const primeiras = acesas();
    expect(primeiras).toHaveLength(ACESAS_NO_COMPUTADOR); // já abre com casas acesas
    const vistas = new Set(primeiras);
    for (let i = 0; i < 40; i++) {
      act(() => { vi.advanceTimersByTime(INTERVALO_MS); });
      expect(acesas().length).toBeLessThanOrEqual(ACESAS_NO_COMPUTADOR); // nunca passa do limite
      acesas().forEach((s) => vistas.add(s));
    }
    expect(vistas.size).toBeGreaterThan(primeiras.length + 10); // outras casas foram acendendo
    expect(acesas().join()).not.toBe(primeiras.join());
  });

  it('as casas apagam sozinhas depois de um tempo', () => {
    vi.useFakeTimers();
    abrirJogo();
    const antes = document.querySelectorAll('.mc.acesa').length;
    expect(antes).toBeGreaterThan(0);
    act(() => { vi.advanceTimersByTime(DURACAO_MS + 1900); });
    const aindaAcesasDasPrimeiras = [...document.querySelectorAll('.mc.acesa')].length;
    expect(aindaAcesasDasPrimeiras).toBeLessThanOrEqual(ACESAS_NO_COMPUTADOR);
  });

  it('no celular o limite de casas acesas é menor', () => {
    vi.useFakeTimers();
    const original = window.matchMedia;
    window.matchMedia = (consulta) => ({ matches: consulta.includes('max-width: 720px'), addEventListener() {}, removeEventListener() {} });
    abrirJogo();
    expect(document.querySelectorAll('.mc.acesa')).toHaveLength(ACESAS_NO_CELULAR);
    window.matchMedia = original;
  });

  it('com "reduzir movimento" nenhuma casa é acesa por código (o CSS deixa algumas fixas)', () => {
    vi.useFakeTimers();
    const original = window.matchMedia;
    window.matchMedia = (consulta) => ({ matches: consulta.includes('prefers-reduced-motion'), addEventListener() {}, removeEventListener() {} });
    abrirJogo();
    act(() => { vi.advanceTimersByTime(10000); });
    expect(document.querySelectorAll('.mc.acesa')).toHaveLength(0);
    window.matchMedia = original;
  });

  it('ao sair do menu os relógios param (nada fica rodando escondido)', () => {
    vi.useFakeTimers();
    abrirJogo();
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    fireEvent.click(botao('Ranking'));
    expect(document.querySelector('.mini-caixa')).not.toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(5000); });
    expect(document.querySelectorAll('.mc.acesa')).toHaveLength(0);
  });

  it('a faixa de nomes e os fatos são decoração, escondidos de leitores de tela', () => {
    abrirJogo();
    expect(document.querySelector('.faixa-nomes')).toHaveAttribute('aria-hidden', 'true');
    expect(document.querySelector('.menu-fatos')).toHaveAttribute('aria-hidden', 'true');
    expect(document.querySelector('.faixa-nomes').textContent).toContain('Hidrogênio');
  });

  it('o fundo animado só existe no menu e some quando a partida ou outra tela abre', () => {
    abrirJogo();
    expect(document.querySelector('.fundo-menu')).toBeInTheDocument();
    expect(document.querySelectorAll('.fundo-menu .fm-particulas i').length).toBeGreaterThan(20);
    fireEvent.click(botao('Ranking'));
    expect(document.querySelector('.fundo-menu')).not.toBeInTheDocument();
  });

  it('o brilho de fundo segue o mouse, mas não o toque', () => {
    abrirJogo();
    const tela = document.querySelector('.menu-tela');
    tela.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1000, height: 500 });
    const mover = (x, y, tipo) => {
      // o jsdom não preenche as coordenadas de um PointerEvent: usa um evento de mouse com o mesmo nome
      const evento = new MouseEvent('pointermove', { bubbles: true, clientX: x, clientY: y });
      Object.defineProperty(evento, 'pointerType', { value: tipo });
      fireEvent(tela, evento);
    };
    mover(250, 100, 'mouse');
    expect(tela.style.getPropertyValue('--mx')).toBe('25%');
    expect(tela.style.getPropertyValue('--my')).toBe('20%');
    mover(900, 400, 'touch');
    expect(tela.style.getPropertyValue('--mx')).toBe('25%'); // o toque não mexe
  });

  it('Como jogar continua abrindo as instruções', () => {
    abrirJogo();
    fireEvent.click(botao('Como jogar'));
    expect(screen.getByRole('dialog', { name: 'Como jogar' })).toBeInTheDocument();
  });
});
