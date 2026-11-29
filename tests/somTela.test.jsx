// Extra: o jogo toca o som certo em cada momento, e o botão de mudo aparece e funciona.
// O motor de som é trocado por um espião; o motor em si é testado em som.test.js.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/react';
import { abrirJogo, botao, iniciarPartida, responder, acertar, acertosNaTela } from './ajudantes.jsx';

const { espiao } = vi.hoisted(() => ({ espiao: { chamadas: [], ligado: true, ouvintes: new Set() } }));
vi.mock('../src/audio/som.js', () => {
  const registrar = (nome) => (...args) => { espiao.chamadas.push([nome, ...args]); };
  return {
    som: {
      disponivel: () => true,
      ligado: () => espiao.ligado,
      alternar: () => { espiao.ligado = !espiao.ligado; espiao.ouvintes.forEach((f) => f()); },
      assinar: (f) => { espiao.ouvintes.add(f); return () => espiao.ouvintes.delete(f); },
      instalar: () => () => {},
      acerto: registrar('acerto'), nivel: registrar('nivel'), erro: registrar('erro'),
      pausa: registrar('pausa'), continuar: registrar('continuar'), clique: registrar('clique'),
      abrirJanela: registrar('abrirJanela'), fecharJanela: registrar('fecharJanela'),
      geiger: registrar('geiger'), tensao: registrar('tensao'),
    },
  };
});

const tocou = (nome) => espiao.chamadas.filter((c) => c[0] === nome);
const campo = () => screen.getByLabelText('Nome do elemento');
const digitar = (texto) => fireEvent.change(campo(), { target: { value: texto } });
const passar = (segundos) => act(() => { vi.advanceTimersByTime(segundos * 1000); });

beforeEach(() => {
  localStorage.clear();
  espiao.chamadas = [];
  espiao.ligado = true;
  espiao.ouvintes.clear();
});
afterEach(() => vi.useRealTimers());

function comecar(dificuldade = 'Normal') {
  vi.useFakeTimers();
  abrirJogo();
  iniciarPartida({ dificuldade });
  espiao.chamadas = []; // ignora o que tocou ao abrir as janelas
}

describe('Botão de mudo', () => {
  it('aparece no topo e liga e desliga o som (com a escolha refletida no rótulo)', () => {
    abrirJogo();
    fireEvent.click(screen.getByRole('button', { name: 'Desligar o som' }));
    expect(espiao.ligado).toBe(false);
    const ligar = screen.getByRole('button', { name: 'Ligar o som' });
    expect(ligar).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(ligar);
    expect(espiao.ligado).toBe(true);
    expect(screen.getByRole('button', { name: 'Desligar o som' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('continua no topo durante a partida', () => {
    comecar();
    expect(screen.getByRole('button', { name: 'Desligar o som' })).toBeInTheDocument();
  });
});

describe('Sons da partida', () => {
  it('acertar toca o timbre da categoria do elemento (Ouro é metal de transição, Hidrogênio é não metal)', () => {
    comecar();
    digitar('Ouro');
    digitar('Hidrogenio');
    digitar('Hélio');
    expect(tocou('acerto').map((c) => c[1])).toEqual(['mt', 'nm', 'gn']);
  });

  it('elemento que não existe toca o erro com o desconto crescente (3 s, depois 6 s)', () => {
    comecar();
    digitar('Fuligem');
    fireEvent.submit(campo().closest('form'));
    digitar('Nitrato');
    fireEvent.submit(campo().closest('form'));
    expect(tocou('erro')).toEqual([['erro', 'inexistente', 3], ['erro', 'inexistente', 6]]);
  });

  it('repetir um elemento toca o erro de repetido', () => {
    comecar();
    digitar('Ouro');
    digitar('Ouro');
    expect(tocou('erro')).toEqual([['erro', 'repetido', 3]]);
  });

  it('no Fácil o erro toca com desconto 0 (som mais baixo)', () => {
    comecar('Fácil');
    digitar('Ouro');
    digitar('Ouro');
    expect(tocou('erro')).toEqual([['erro', 'repetido', 0]]);
  });

  it('a cada 10 acertos toca o som de nível, junto com o do acerto', () => {
    comecar();
    acertar(1, 2, 3, 4, 5, 6, 7, 8, 9);
    expect(tocou('nivel')).toHaveLength(0);
    digitar('Neônio'); // 10º acerto
    expect(acertosNaTela()).toBe('10/118');
    expect(tocou('nivel')).toHaveLength(1);
  });

  it('pausar e continuar tocam os seus sons, sem o "swoosh" de janela na pausa', () => {
    comecar();
    fireEvent.click(botao('Pausar'));
    expect(tocou('pausa')).toHaveLength(1);
    expect(tocou('abrirJanela')).toHaveLength(0); // a janela da pausa é silenciosa
    fireEvent.click(botao('Continuar'));
    expect(tocou('continuar')).toHaveLength(1);
    expect(tocou('fecharJanela')).toHaveLength(0);
  });

  it('abrir e fechar uma janela toca o swoosh', () => {
    abrirJogo();
    fireEvent.click(botao('Como jogar'));
    expect(tocou('abrirJanela')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(tocou('fecharJanela')).toHaveLength(1);
  });
});

describe('Último minuto: Geiger e tensão', () => {
  it('antes de faltar 1 minuto não há Geiger nem tensão', () => {
    comecar();
    passar(30);
    expect(tocou('geiger')).toHaveLength(0);
    expect(tocou('tensao').every((c) => c[1] === false)).toBe(true);
  });

  it('com 1 minuto restante o Geiger toca uma vez por segundo e a música fica tensa', () => {
    comecar();
    passar(720 - 61); // faltam 61 s
    espiao.chamadas = [];
    passar(1); // 60 s
    expect(tocou('tensao').at(-1)).toEqual(['tensao', true]);
    expect(tocou('geiger')).toEqual([['geiger', 60]]);
    passar(1); // um segundo de cada vez, como no relógio real
    passar(1);
    expect(tocou('geiger').map((c) => c[1])).toEqual([60, 59, 58]);
  });

  it('pausar no último minuto para o Geiger e tira a tensão', () => {
    comecar();
    passar(720 - 30);
    passar(1);
    expect(tocou('tensao').at(-1)).toEqual(['tensao', true]); // já estava tensa
    espiao.chamadas = [];
    fireEvent.click(botao('Pausar'));
    expect(tocou('tensao').at(-1)).toEqual(['tensao', false]);
    espiao.chamadas = [];
    passar(10);
    expect(tocou('geiger')).toHaveLength(0);
  });

  it('ao terminar a partida a tensão da música é desligada', () => {
    comecar();
    passar(720 - 20);
    fireEvent.click(botao('Desistir'));
    fireEvent.click(screen.getAllByRole('button', { name: 'Desistir' }).at(-1));
    expect(tocou('tensao').at(-1)).toEqual(['tensao', false]);
  });

  it('o desconto de tempo por erro pode empurrar o jogo para o último minuto', () => {
    comecar('Difícil'); // 10:00, erro desconta 5 s, 10 s, 15 s...
    passar(600 - 62);
    espiao.chamadas = [];
    responder('Fuligem'); // -5 s: faltam 57 s
    expect(tocou('geiger').at(-1)).toEqual(['geiger', 57]);
  });
});
