/**
 * RELATÓRIO · PDF de uma partida (extra: relatório pós-partida).
 *
 * Duas partes separadas, para ficar fácil de testar:
 *   1. montarRelatorioPartida(partida)  → dados puros (sem PDF): resumo, erros, acertados, faltantes;
 *   2. gerarPdfPartida(partida)         → desenha esses dados num PDF (jsPDF);
 *      baixarRelatorioPartida(partida)  → gera e baixa o arquivo.
 *
 * Quem usa: componentes/ResultadoPartida.jsx
 */
import { jsPDF } from 'jspdf';
import { ELEMENTOS, TOTAL_ELEMENTOS } from '../dados/elementos.js';
import { buscarDificuldade } from '../dados/dificuldades.js';
import { formatarTempo } from '../logica/placar.js';
import { tempoUsado } from '../logica/partida.js';

const RESULTADOS = {
  completou: 'Vitória: tabela completa',
  tempo: 'Derrota: o tempo acabou',
  desistencia: 'Derrota: desistência',
};

// ===== 1. DADOS DO RELATÓRIO =====

export function formatarData(dataIso) {
  const d = new Date(dataIso);
  const dois = (n) => String(n).padStart(2, '0');
  return `${dois(d.getDate())}/${dois(d.getMonth() + 1)}/${d.getFullYear()} ${dois(d.getHours())}:${dois(d.getMinutes())}`;
}

export function montarRelatorioPartida(partida, dataIso = new Date().toISOString()) {
  const acertos = partida.encontrados.length;
  const porNumero = (numeros) => numeros.map((n) => ELEMENTOS[n - 1]);
  const faltantes = ELEMENTOS.filter((e) => !partida.encontrados.includes(e.numero));

  return {
    titulo: 'Elementar 118 · Relatório da partida',
    resumo: [
      ['Jogador', partida.jogador],
      ['Data', formatarData(dataIso)],
      ['Dificuldade', buscarDificuldade(partida.dificuldade).nome],
      ['Resultado', RESULTADOS[partida.motivoFim] ?? 'Partida em andamento'],
      ['Acertos', `${acertos}/${TOTAL_ELEMENTOS} (${Math.round((acertos / TOTAL_ELEMENTOS) * 100)}%)`],
      ['Tempo usado', formatarTempo(tempoUsado(partida))],
    ],
    erros: {
      quantidade: partida.errosDetalhe.length,
      tempoDescontado: partida.tempoDescontado,
      detalhe: partida.errosDetalhe.map((e, i) => ({
        ordem: i + 1,
        texto: e.texto,
        tipo: e.tipo === 'repetido' ? 'já estava na tabela' : 'não existe',
        desconto: e.desconto,
        instante: formatarTempo(e.segundos),
      })),
      // No Fácil os erros aparecem na lista, mas sem desconto.
      descontaTempo: buscarDificuldade(partida.dificuldade).penalidade !== null,
    },
    acertados: porNumero([...partida.encontrados].sort((a, b) => a - b)),
    faltantes,
  };
}

// ===== 2. DESENHO DO PDF =====

const MARGEM = 15;
const LARGURA = 210;
const ALTURA_UTIL = 282;

/** Cursor simples: escreve de cima para baixo e cria página nova quando acaba o espaço. */
export function criarEscritor(doc) {
  let y = MARGEM;
  const garantir = (altura) => {
    if (y + altura > ALTURA_UTIL) {
      doc.addPage();
      y = MARGEM;
    }
  };
  return {
    titulo(texto) {
      garantir(16);
      doc.setFont('helvetica', 'bold').setFontSize(18).setTextColor(20, 20, 20);
      doc.text(texto, MARGEM, y + 6);
      y += 14;
    },
    secao(texto) {
      garantir(14);
      y += 4;
      doc.setFont('helvetica', 'bold').setFontSize(13).setTextColor(30, 80, 150);
      doc.text(texto, MARGEM, y + 5);
      doc.setDrawColor(30, 80, 150).line(MARGEM, y + 7, LARGURA - MARGEM, y + 7);
      y += 12;
    },
    linha(rotulo, valor) {
      garantir(7);
      doc.setFontSize(11).setTextColor(20, 20, 20);
      doc.setFont('helvetica', 'bold').text(`${rotulo}:`, MARGEM, y);
      doc.setFont('helvetica', 'normal').text(String(valor), MARGEM + 38, y);
      y += 6.5;
    },
    texto(conteudo) {
      doc.setFont('helvetica', 'normal').setFontSize(11).setTextColor(60, 60, 60);
      for (const parte of doc.splitTextToSize(conteudo, LARGURA - 2 * MARGEM)) {
        garantir(6);
        doc.text(parte, MARGEM, y);
        y += 5.5;
      }
    },
    /** Lista em 3 colunas: "001 H  Hidrogênio". */
    colunas(elementos) {
      const larguraColuna = (LARGURA - 2 * MARGEM) / 3;
      doc.setFont('helvetica', 'normal').setFontSize(9.5).setTextColor(20, 20, 20);
      elementos.forEach((e, i) => {
        const coluna = i % 3;
        if (coluna === 0) garantir(5.2);
        const rotulo = `${String(e.numero).padStart(3, '0')}  ${e.simbolo.padEnd(2, ' ')}  ${e.nome}`;
        doc.text(rotulo, MARGEM + coluna * larguraColuna, y);
        if (coluna === 2 || i === elementos.length - 1) y += 5.2;
      });
    },
    /** Lista de textos soltos em 3 colunas. */
    colunasTexto(textos) {
      const larguraColuna = (LARGURA - 2 * MARGEM) / 3;
      doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(20, 20, 20);
      textos.forEach((t, i) => {
        const coluna = i % 3;
        if (coluna === 0) garantir(5.5);
        doc.text(t, MARGEM + coluna * larguraColuna, y);
        if (coluna === 2 || i === textos.length - 1) y += 5.5;
      });
    },
    /** Tabela genérica: colunas = [[título, posição x em mm]], linhas = [[células...]]. Repete o cabeçalho a cada página. */
    tabela(colunas, linhas) {
      const cabecalho = () => {
        doc.setFont('helvetica', 'bold').setFontSize(10).setTextColor(20, 20, 20);
        for (const [nome, x] of colunas) doc.text(nome, MARGEM + x, y);
        y += 5.5;
        doc.setFont('helvetica', 'normal').setFontSize(9.5);
      };
      garantir(14);
      cabecalho();
      for (const celulas of linhas) {
        if (y + 6 > ALTURA_UTIL) {
          doc.addPage();
          y = MARGEM;
          cabecalho();
        }
        celulas.forEach((c, i) => doc.text(String(c), MARGEM + colunas[i][1], y));
        y += 5;
      }
    },
    tabelaErros(detalhe) {
      const colunas = [['#', 0], ['Digitado', 10], ['Tipo', 70], ['No relógio', 120], ['Desconto', 150]];
      garantir(8);
      doc.setFont('helvetica', 'bold').setFontSize(10).setTextColor(20, 20, 20);
      for (const [nome, x] of colunas) doc.text(nome, MARGEM + x, y);
      y += 5.5;
      doc.setFont('helvetica', 'normal');
      for (const e of detalhe) {
        garantir(6);
        const celulas = [String(e.ordem), e.texto.slice(0, 30), e.tipo, e.instante, e.desconto > 0 ? `-${e.desconto} s` : 'sem desconto'];
        celulas.forEach((c, i) => doc.text(c, MARGEM + colunas[i][1], y));
        y += 5.5;
      }
    },
  };
}

export function gerarPdfPartida(partida, dataIso = new Date().toISOString()) {
  const dados = montarRelatorioPartida(partida, dataIso);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const e = criarEscritor(doc);

  e.titulo(dados.titulo);

  e.secao('Resumo');
  for (const [rotulo, valor] of dados.resumo) e.linha(rotulo, valor);

  e.secao('Erros e desconto de tempo');
  if (dados.erros.quantidade === 0) {
    e.texto('Nenhum erro nesta partida. Nenhum tempo foi descontado.');
  } else {
    e.linha('Erros', dados.erros.quantidade);
    e.linha('Tempo descontado', formatarTempo(dados.erros.tempoDescontado));
    if (!dados.erros.descontaTempo) e.texto('Na dificuldade Fácil os erros não descontam tempo.');
    e.tabelaErros(dados.erros.detalhe);
  }

  e.secao(`Elementos acertados (${dados.acertados.length})`);
  if (dados.acertados.length === 0) e.texto('Nenhum elemento acertado.');
  else e.colunas(dados.acertados);

  e.secao(`Elementos que faltaram (${dados.faltantes.length})`);
  if (dados.faltantes.length === 0) e.texto('Nenhum. Tabela completa!');
  else e.colunas(dados.faltantes);

  return doc;
}

export function nomeDoArquivo(partida, dataIso = new Date().toISOString()) {
  const nome = String(partida.jogador)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
  return `relatorio-partida-${nome || 'jogador'}-${dataIso.slice(0, 10)}.pdf`;
}

export function baixarRelatorioPartida(partida) {
  const dataIso = new Date().toISOString();
  gerarPdfPartida(partida, dataIso).save(nomeDoArquivo(partida, dataIso));
}
