// Relatório em PDF de uma partida.
import { describe, it, expect, vi } from 'vitest';
import { criarPartida, responder, desistir } from '../src/logica/partida.js';
import {
  montarRelatorioPartida, gerarPdfPartida, nomeDoArquivo, baixarRelatorioPartida,
} from '../src/relatorios/relatorioPartida.js';

// O jsPDF cria o "save" em cada instância (baixaria um arquivo): troca por um espião.
const { salvar } = vi.hoisted(() => ({ salvar: vi.fn() }));
vi.mock('jspdf', async (importOriginal) => {
  const original = await importOriginal();
  class JsPdfDeTeste extends original.jsPDF {
    save = salvar;
  }
  return { ...original, jsPDF: JsPdfDeTeste };
});

const DATA = '2026-11-30T14:05:00.000Z';
const partidaJogada = (dificuldade = 'normal') => {
  let p = criarPartida({ id: 1, jogador: 'Ana Júlia', dificuldade });
  p = responder(p, 'Ouro');
  p = responder(p, 'Fuligem');
  p = responder(p, 'Ouro');
  return desistir(p);
};

describe('Relatório da partida · dados', () => {
  it('traz resumo com jogador, dificuldade, resultado, acertos e tempo usado', () => {
    const r = montarRelatorioPartida(partidaJogada(), DATA);
    const resumo = Object.fromEntries(r.resumo);
    expect(resumo.Jogador).toBe('Ana Júlia');
    expect(resumo.Dificuldade).toBe('Normal');
    expect(resumo.Resultado).toBe('Derrota: desistência');
    expect(resumo.Acertos).toBe('1/118 (1%)');
    expect(resumo['Tempo usado']).toBe('00:09'); // 3 s + 6 s de desconto
  });

  it('lista erros com tipo, desconto e total descontado', () => {
    const { erros } = montarRelatorioPartida(partidaJogada(), DATA);
    expect(erros.quantidade).toBe(2);
    expect(erros.tempoDescontado).toBe(9);
    expect(erros.detalhe.map((e) => [e.texto, e.tipo, e.desconto])).toEqual([
      ['Fuligem', 'não existe', 3],
      ['Ouro', 'já estava na tabela', 6],
    ]);
  });

  it('separa elementos acertados e faltantes (somam 118)', () => {
    const r = montarRelatorioPartida(partidaJogada(), DATA);
    expect(r.acertados.map((e) => e.nome)).toEqual(['Ouro']);
    expect(r.faltantes).toHaveLength(117);
    expect(r.faltantes.find((e) => e.nome === 'Ouro')).toBeUndefined();
  });

  it('no Fácil lista os erros, mas sem desconto', () => {
    const { erros } = montarRelatorioPartida(partidaJogada('facil'), DATA);
    expect(erros.quantidade).toBe(2);
    expect(erros.tempoDescontado).toBe(0);
    expect(erros.descontaTempo).toBe(false);
  });
});

describe('Relatório da partida · PDF', () => {
  it('gera um PDF de verdade (cabeçalho %PDF)', () => {
    const doc = gerarPdfPartida(partidaJogada(), DATA);
    const bytes = new Uint8Array(doc.output('arraybuffer'));
    expect(String.fromCharCode(...bytes.slice(0, 5))).toBe('%PDF-');
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(1);
  });

  it('o nome do arquivo não tem acento nem espaço', () => {
    expect(nomeDoArquivo({ jogador: 'Ana Júlia' }, DATA)).toBe('relatorio-partida-ana-julia-2026-11-30.pdf');
    expect(nomeDoArquivo({ jogador: '???' }, DATA)).toBe('relatorio-partida-jogador-2026-11-30.pdf');
  });

  it('baixar chama o save do jsPDF com o nome do arquivo', () => {
    salvar.mockClear();
    baixarRelatorioPartida(partidaJogada());
    expect(salvar).toHaveBeenCalledTimes(1);
    expect(salvar.mock.calls[0][0]).toMatch(/^relatorio-partida-ana-julia-\d{4}-\d{2}-\d{2}\.pdf$/);
  });
});
