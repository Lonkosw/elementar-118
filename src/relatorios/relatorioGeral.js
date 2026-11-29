/**
 * RELATÓRIO · Geral do jogador, com todas as partidas dele (tela Perfil).
 *
 * Mostra, para cada um dos 118 elementos, em que porcentagem das partidas o jogador o acertou:
 *   % = partidas em que acertou ÷ partidas com detalhe × 100   (ex.: Ouro 8 de 10 = 80%)
 *
 * Só entram nessa conta as partidas que têm o detalhe dos elementos (campo "elementos").
 * Partidas antigas, de antes do detalhe existir, contam nos totais mas não nas porcentagens.
 *
 *   1. montarRelatorioGeral(usuario, partidas)  → dados puros (sem PDF);
 *   2. gerarPdfGeral / baixarRelatorioGeral     → desenham os dados num PDF (jsPDF).
 *
 * Quem usa: telas/Perfil.jsx
 */
import { jsPDF } from 'jspdf';
import { ELEMENTOS, TOTAL_ELEMENTOS } from '../dados/elementos.js';
import { DIFICULDADES } from '../dados/dificuldades.js';
import { formatarTempo } from '../logica/placar.js';
import { criarEscritor, formatarData } from './relatorioPartida.js';

const temDetalhe = (partida) => Array.isArray(partida.elementos);

// ===== 1. ESTATÍSTICAS =====

/** Uma linha por elemento: { elemento, acertos, partidas, percentual }. */
export function estatisticasPorElemento(partidas) {
  const comDetalhe = partidas.filter(temDetalhe);
  const contagem = new Map();
  for (const p of comDetalhe) {
    for (const numero of new Set(p.elementos)) contagem.set(numero, (contagem.get(numero) ?? 0) + 1);
  }
  return ELEMENTOS.map((elemento) => {
    const acertos = contagem.get(elemento.numero) ?? 0;
    return {
      elemento,
      acertos,
      partidas: comDetalhe.length,
      percentual: comDetalhe.length === 0 ? 0 : Math.round((acertos / comDetalhe.length) * 100),
    };
  });
}

/** Números do jogador: partidas, vitórias, melhor resultado, médias, erros e tempo descontado. */
export function resumoGeral(partidas) {
  const total = partidas.length;
  const soma = (campo) => partidas.reduce((n, p) => n + (p[campo] ?? 0), 0);
  const vitorias = partidas.filter((p) => p.venceu);
  const comErros = partidas.filter((p) => Array.isArray(p.erros));
  return {
    partidas: total,
    vitorias: vitorias.length,
    melhorAcertos: total === 0 ? 0 : Math.max(...partidas.map((p) => p.acertos)),
    melhorTempoVitoria: vitorias.length === 0 ? null : Math.min(...vitorias.map((p) => p.tempoUsado)),
    mediaAcertos: total === 0 ? 0 : Math.round((soma('acertos') / total) * 10) / 10,
    totalErros: comErros.reduce((n, p) => n + p.erros.length, 0),
    tempoDescontado: soma('tempoDescontado'),
    comDetalhe: partidas.filter(temDetalhe).length,
    porDificuldade: DIFICULDADES.map((d) => ({
      nome: d.nome,
      partidas: partidas.filter((p) => p.dificuldade === d.id).length,
    })),
  };
}

/** Os "n" elementos com menor porcentagem (os que o jogador mais esquece), só se houver detalhe. */
export function maisEsquecidos(estatisticas, n = 10) {
  return [...estatisticas]
    .sort((a, b) => a.percentual - b.percentual || a.elemento.numero - b.elemento.numero)
    .slice(0, n);
}

export function montarRelatorioGeral(usuario, partidas, dataIso = new Date().toISOString()) {
  const estatisticas = estatisticasPorElemento(partidas);
  return {
    titulo: 'Elementar 118 · Relatório geral do jogador',
    usuario,
    data: formatarData(dataIso),
    resumo: resumoGeral(partidas),
    estatisticas,
    maisEsquecidos: partidas.some(temDetalhe) ? maisEsquecidos(estatisticas) : [],
  };
}

// ===== 2. PDF =====

export function gerarPdfGeral(usuario, partidas, dataIso = new Date().toISOString()) {
  const r = montarRelatorioGeral(usuario, partidas, dataIso);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const e = criarEscritor(doc);

  e.titulo(r.titulo);

  e.secao('Resumo');
  e.linha('Jogador', r.usuario);
  e.linha('Gerado em', r.data);
  e.linha('Partidas', r.resumo.partidas);
  e.linha('Vitórias', r.resumo.vitorias);
  e.linha('Melhor resultado', `${r.resumo.melhorAcertos}/${TOTAL_ELEMENTOS} acertos`);
  if (r.resumo.melhorTempoVitoria !== null) {
    e.linha('Melhor vitória', formatarTempo(r.resumo.melhorTempoVitoria));
  }
  e.linha('Média de acertos', `${r.resumo.mediaAcertos}/${TOTAL_ELEMENTOS}`);
  e.linha('Erros', r.resumo.totalErros);
  e.linha('Tempo descontado', formatarTempo(r.resumo.tempoDescontado));
  e.linha('Por dificuldade', r.resumo.porDificuldade.map((d) => `${d.nome}: ${d.partidas}`).join('   '));

  if (r.resumo.partidas === 0 || r.resumo.comDetalhe === 0) {
    e.secao('Porcentagem de acerto por elemento');
    e.texto('Ainda não há partidas com o detalhe dos elementos. Jogue logado para gerar este relatório.');
    return doc;
  }

  e.secao(`Elementos que mais esquece (${r.resumo.comDetalhe} partidas analisadas)`);
  e.colunasTexto(
    r.maisEsquecidos.map((x) => `${x.elemento.nome}: ${x.percentual}%`),
  );

  e.secao('Porcentagem de acerto por elemento');
  e.tabela(
    [['Nº', 0], ['Símbolo', 14], ['Elemento', 38], ['Acertou em', 100], ['Porcentagem', 140]],
    r.estatisticas.map((x) => [
      String(x.elemento.numero).padStart(3, '0'),
      x.elemento.simbolo,
      x.elemento.nome,
      `${x.acertos} de ${x.partidas}`,
      `${x.percentual}%`,
    ]),
  );
  return doc;
}

export function nomeDoArquivoGeral(usuario, dataIso = new Date().toISOString()) {
  const nome = String(usuario).replace(/[^a-zA-Z0-9._-]+/g, '-').toLowerCase() || 'jogador';
  return `relatorio-geral-${nome}-${dataIso.slice(0, 10)}.pdf`;
}

export function baixarRelatorioGeral(usuario, partidas) {
  const dataIso = new Date().toISOString();
  gerarPdfGeral(usuario, partidas, dataIso).save(nomeDoArquivoGeral(usuario, dataIso));
}
