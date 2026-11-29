/**
 * ÁUDIO · Tudo o que se ajusta "de ouvido" fica aqui: volumes, timbres e ritmo do Geiger.
 *
 * Identidade sonora: laboratório sombrio. Nada de arquivo de áudio: todo som é sintetizado
 * pelo navegador (Web Audio), sem direitos autorais e sem peso.
 *
 * Quem usa: audio/sons.js, audio/musica.js, audio/som.js
 */

// ===== 1. VOLUMES (0 a 1) =====
export const VOLUMES = {
  mestre: 0.6,    // volume geral
  efeitos: 0.9,   // efeitos (acerto, erro, cliques...)
  musica: 0.14,   // ambiente de fundo (discreta, para não atrapalhar quem digita)
  reverb: 0.5,    // quanto de "sala de laboratório" os efeitos recebem
};

// ===== 2. ACERTO: um timbre por categoria de elemento =====
// freq: nota principal (Hz). parciais: [razão da frequência, volume, duração relativa].
// Razões "quebradas" (2.76, 5.4...) dão som de vidro e metal. decai: duração em segundos.
// brilho: estalo agudo no começo. ar: sopro (gases nobres). batida: oscilação entre duas notas (Hz).
export const TIMBRES = {
  am: { nome: 'metal alcalino', freq: 880, parciais: [[1, 1, 1], [2.76, 0.45, 0.5], [5.4, 0.2, 0.25]], decai: 0.7, brilho: 0.06 },
  at: { nome: 'alcalino-terroso', freq: 740, parciais: [[1, 1, 1], [2.0, 0.35, 0.6], [4.2, 0.15, 0.3]], decai: 0.8 },
  mt: { nome: 'metal de transição', freq: 988, parciais: [[1, 1, 1], [2.4, 0.6, 0.6], [4.1, 0.35, 0.4], [6.3, 0.15, 0.2]], decai: 0.9, brilho: 0.12 },
  mp: { nome: 'outros metais', freq: 659, parciais: [[1, 1, 1], [2.3, 0.4, 0.5]], decai: 0.6 },
  sm: { nome: 'semimetal', freq: 784, parciais: [[1, 1, 1], [3.0, 0.3, 0.4]], decai: 0.55, tipo: 'triangle' },
  nm: { nome: 'não metal', freq: 587, parciais: [[1, 1, 1], [2, 0.2, 0.5]], decai: 0.45, tipo: 'triangle' },
  ha: { nome: 'halogênio', freq: 1175, parciais: [[1, 1, 1], [2.76, 0.5, 0.4], [4.2, 0.3, 0.3]], decai: 0.4, brilho: 0.28 },
  gn: { nome: 'gás nobre', freq: 1318, parciais: [[1, 1, 1], [1.5, 0.25, 1.2], [2, 0.2, 1.4]], decai: 1.2, ar: 0.4 },
  la: { nome: 'lantanídeo', freq: 698, parciais: [[1, 1, 1], [2.4, 0.5, 0.9], [5.2, 0.2, 0.6]], decai: 1.3 },
  ac: { nome: 'actinídeo', freq: 622, parciais: [[1, 1, 1], [2.01, 0.5, 0.8]], decai: 1.0, batida: 6 },
  dc: { nome: 'propriedades desconhecidas', freq: 523, parciais: [[1, 1, 1], [1.5, 0.4, 0.9]], decai: 1.1, batida: 3 },
};
export const TIMBRE_PADRAO = 'nm';

// Acorde de "subiu de nível": notas do arpejo (Hz) e intervalo entre elas (s)
export const NIVEL = { notas: [523.25, 659.25, 783.99, 987.77, 1318.51], intervalo: 0.07, decai: 1.3 };

// ===== 3. ERRO: o tom fica mais grave e mais longo quanto maior o desconto de tempo =====
export const ERRO = {
  descontoMaximo: 30,        // mesmo teto do desconto no jogo (segundos)
  graveLeve: 150,            // Hz do tom com desconto pequeno
  graveForte: 80,            // Hz do tom com o desconto máximo
  duracaoLeve: 0.22,         // s
  duracaoForte: 0.55,        // s
  semDesconto: 0.55,         // no Fácil o erro não custa tempo: som mais baixo (fração do volume)
};

// ===== 4. CONTADOR GEIGER (último minuto) =====
export const GEIGER = {
  segundosInicio: 60,        // começa quando falta 1 minuto
  cliquesPorSegundoInicio: 2,
  cliquesPorSegundoFim: 14,  // no último segundo
};

/** Cliques por segundo do Geiger quando faltam "segundos": 2/s com 60 s, 14/s perto do zero. */
export function taxaGeiger(segundos) {
  const { segundosInicio, cliquesPorSegundoInicio: a, cliquesPorSegundoFim: b } = GEIGER;
  const avanco = 1 - Math.min(Math.max(segundos, 0), segundosInicio) / segundosInicio; // 0 no começo, 1 no fim
  return a + (b - a) * avanco;
}

/** Peso (0 a 1) de um desconto de tempo: 0 = sem desconto, 1 = desconto máximo. */
export function pesoDoDesconto(desconto) {
  return Math.min(Math.max(desconto, 0), ERRO.descontoMaximo) / ERRO.descontoMaximo;
}

// ===== 5. MÚSICA AMBIENTE =====
export const MUSICA = {
  drone: [55, 82.41],        // A1 e E2: o "zumbido" grave do equipamento
  sub: 41.2,
  pad: [220, 329.63],        // A3 e E4: médios suaves, para a música aparecer também em alto-falante pequeno
  filtro: 240,               // corte do zumbido (Hz)
  tensaoNota: 58.27,         // dissonância que entra no último minuto
  gotas: [1568, 1760, 2093, 2349, 2637], // notas das gotas distantes (Hz)
  gotaIntervalo: [3.5, 9],   // s entre uma gota e outra
};
