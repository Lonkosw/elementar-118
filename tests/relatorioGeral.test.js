// Relatório geral do jogador: porcentagem de acerto por elemento e PDF.
import { describe, it, expect, vi } from 'vitest';
import {
  estatisticasPorElemento, resumoGeral, maisEsquecidos, montarRelatorioGeral,
  gerarPdfGeral, nomeDoArquivoGeral, baixarRelatorioGeral,
} from '../src/relatorios/relatorioGeral.js';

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
const OURO = 79;
const PRATA = 47;

const partida = (extra = {}) => ({
  id: String(Math.random()), jogador: 'Ana', acertos: 0, tempoUsado: 100, dificuldade: 'normal',
  venceu: false, data: DATA, elementos: [], erros: [], tempoDescontado: 0, ...extra,
});

// 10 partidas: Ouro em 8, Prata em 5, nenhuma outra.
const dezPartidas = () => Array.from({ length: 10 }, (_, i) => partida({
  acertos: (i < 8 ? 1 : 0) + (i < 5 ? 1 : 0),
  elementos: [...(i < 8 ? [OURO] : []), ...(i < 5 ? [PRATA] : [])],
}));

describe('Porcentagem de acerto por elemento', () => {
  it('Ouro acertado em 8 de 10 partidas = 80%', () => {
    const ouro = estatisticasPorElemento(dezPartidas()).find((x) => x.elemento.numero === OURO);
    expect(ouro).toMatchObject({ acertos: 8, partidas: 10, percentual: 80 });
  });

  it('traz os 118 elementos, os nunca acertados com 0%', () => {
    const lista = estatisticasPorElemento(dezPartidas());
    expect(lista).toHaveLength(118);
    expect(lista.find((x) => x.elemento.nome === 'Hélio').percentual).toBe(0);
  });

  it('arredonda a porcentagem (1 de 3 = 33%)', () => {
    const lista = estatisticasPorElemento([partida({ elementos: [OURO] }), partida(), partida()]);
    expect(lista.find((x) => x.elemento.numero === OURO).percentual).toBe(33);
  });

  it('partidas antigas, sem detalhe dos elementos, não entram na conta', () => {
    const antiga = partida();
    delete antiga.elementos;
    const lista = estatisticasPorElemento([antiga, partida({ elementos: [OURO] })]);
    expect(lista.find((x) => x.elemento.numero === OURO)).toMatchObject({ acertos: 1, partidas: 1, percentual: 100 });
  });

  it('sem nenhuma partida não divide por zero', () => {
    expect(estatisticasPorElemento([]).every((x) => x.percentual === 0 && x.partidas === 0)).toBe(true);
  });

  it('o mesmo elemento repetido numa partida conta uma vez só', () => {
    const lista = estatisticasPorElemento([partida({ elementos: [OURO, OURO] })]);
    expect(lista.find((x) => x.elemento.numero === OURO).acertos).toBe(1);
  });

  it('os mais esquecidos são os de menor porcentagem', () => {
    const piores = maisEsquecidos(estatisticasPorElemento(dezPartidas()), 3);
    expect(piores.map((x) => x.percentual)).toEqual([0, 0, 0]);
    expect(piores.map((x) => x.elemento.numero)).toEqual([1, 2, 3]);
  });
});

describe('Resumo geral', () => {
  it('soma partidas, vitórias, melhor resultado, média, erros e tempo descontado', () => {
    const r = resumoGeral([
      partida({ acertos: 118, venceu: true, tempoUsado: 500, erros: [{}, {}], tempoDescontado: 9 }),
      partida({ acertos: 40, venceu: false, tempoUsado: 300, erros: [{}], tempoDescontado: 3, dificuldade: 'dificil' }),
    ]);
    expect(r).toMatchObject({
      partidas: 2, vitorias: 1, melhorAcertos: 118, melhorTempoVitoria: 500,
      mediaAcertos: 79, totalErros: 3, tempoDescontado: 12,
    });
    expect(r.porDificuldade).toEqual([
      { nome: 'Fácil', partidas: 0 }, { nome: 'Normal', partidas: 1 }, { nome: 'Difícil', partidas: 1 },
    ]);
  });

  it('sem partidas devolve zeros e sem melhor tempo', () => {
    expect(resumoGeral([])).toMatchObject({ partidas: 0, vitorias: 0, melhorAcertos: 0, melhorTempoVitoria: null, mediaAcertos: 0 });
  });
});

describe('PDF do relatório geral', () => {
  it('gera um PDF de verdade (cabeçalho %PDF) com várias páginas por causa dos 118 elementos', () => {
    const doc = gerarPdfGeral('ana', dezPartidas(), DATA);
    const bytes = new Uint8Array(doc.output('arraybuffer'));
    expect(String.fromCharCode(...bytes.slice(0, 5))).toBe('%PDF-');
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(2);
  });

  it('sem detalhe dos elementos ainda gera o PDF, com um aviso no lugar da tabela', () => {
    const antiga = partida();
    delete antiga.elementos;
    expect(montarRelatorioGeral('ana', [antiga], DATA).maisEsquecidos).toEqual([]);
    expect(gerarPdfGeral('ana', [antiga], DATA).getNumberOfPages()).toBe(1);
  });

  it('o nome do arquivo leva o usuário e a data', () => {
    expect(nomeDoArquivoGeral('Ana.Silva', DATA)).toBe('relatorio-geral-ana.silva-2026-11-30.pdf');
  });

  it('baixar chama o save do jsPDF', () => {
    salvar.mockClear();
    baixarRelatorioGeral('ana', dezPartidas());
    expect(salvar).toHaveBeenCalledTimes(1);
    expect(salvar.mock.calls[0][0]).toMatch(/^relatorio-geral-ana-\d{4}-\d{2}-\d{2}\.pdf$/);
  });
});
