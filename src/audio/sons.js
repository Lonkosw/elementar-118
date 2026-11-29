/**
 * ÁUDIO · Os efeitos sonoros, sintetizados com Web Audio (nenhum arquivo de áudio).
 *
 * Cada função recebe o contexto de áudio, os "canais" onde o som sai e o instante em que
 * começa. Não guardam estado, então dá para renderizar cada uma fora do jogo (testes).
 *
 *   canais.seco    som direto (passa pelo compressor e pelo volume geral)
 *   canais.reverb  eco de "sala de laboratório" (cada som manda um pouco para cá)
 *
 * Quem usa: audio/som.js
 */
import { TIMBRES, TIMBRE_PADRAO, NIVEL, ERRO, pesoDoDesconto } from './config.js';

const SILENCIO = 0.0001; // a rampa exponencial não aceita zero

// ===== 1. PEÇAS BÁSICAS =====

const RUIDOS = new WeakMap();

/** Ruído branco de 2 s (criado uma vez por contexto e reaproveitado). */
export function bufferDeRuido(ctx) {
  if (!RUIDOS.has(ctx)) {
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2), ctx.sampleRate);
    const dados = buffer.getChannelData(0);
    for (let i = 0; i < dados.length; i++) dados[i] = Math.random() * 2 - 1;
    RUIDOS.set(ctx, buffer);
  }
  return RUIDOS.get(ctx);
}

/** Liga um nó ao som direto e, se "envio" > 0, também ao reverb. */
function saida(ctx, canais, no, envio) {
  no.connect(canais.seco);
  if (envio > 0) {
    const mandar = ctx.createGain();
    mandar.gain.value = envio;
    no.connect(mandar);
    mandar.connect(canais.reverb);
  }
}

/** Uma nota: sobe rápido, decai em curva. */
export function tom(ctx, canais, { tipo = 'sine', freq, freqFim, quando, ataque = 0.004, duracao = 0.4, ganho = 0.2, envio = 0.3, detune = 0 }) {
  const osc = ctx.createOscillator();
  const volume = ctx.createGain();
  osc.type = tipo;
  osc.frequency.setValueAtTime(freq, quando);
  if (freqFim) osc.frequency.exponentialRampToValueAtTime(freqFim, quando + duracao);
  if (detune) osc.detune.value = detune;
  volume.gain.setValueAtTime(SILENCIO, quando);
  volume.gain.exponentialRampToValueAtTime(Math.max(ganho, SILENCIO), quando + ataque);
  volume.gain.exponentialRampToValueAtTime(SILENCIO, quando + duracao);
  osc.connect(volume);
  saida(ctx, canais, volume, envio);
  osc.start(quando);
  osc.stop(quando + duracao + 0.05);
  return osc;
}

/** Um sopro de ruído filtrado (estalos, chiado, "swoosh"). */
export function ruido(ctx, canais, { quando, duracao = 0.05, filtro = 'highpass', freq = 3000, freqFim, q = 0.7, ganho = 0.15, envio = 0.1, ataque = 0.002 }) {
  const fonte = ctx.createBufferSource();
  fonte.buffer = bufferDeRuido(ctx);
  const passa = ctx.createBiquadFilter();
  passa.type = filtro;
  passa.Q.value = q;
  passa.frequency.setValueAtTime(freq, quando);
  if (freqFim) passa.frequency.exponentialRampToValueAtTime(freqFim, quando + duracao);
  const volume = ctx.createGain();
  volume.gain.setValueAtTime(SILENCIO, quando);
  volume.gain.exponentialRampToValueAtTime(Math.max(ganho, SILENCIO), quando + ataque);
  volume.gain.exponentialRampToValueAtTime(SILENCIO, quando + duracao);
  fonte.connect(passa);
  passa.connect(volume);
  saida(ctx, canais, volume, envio);
  fonte.start(quando, Math.random() * 1.5);
  fonte.stop(quando + duracao + 0.05);
}

// ===== 2. ACERTO: plim de vidro e metal, com timbre por categoria =====

export function acerto(ctx, canais, quando, categoria = TIMBRE_PADRAO) {
  const t = TIMBRES[categoria] ?? TIMBRES[TIMBRE_PADRAO];
  const desafino = 1 + (Math.random() - 0.5) * 0.006; // quase imperceptível: cada acerto soa um pouco diferente

  for (const [razao, volume, duracaoRelativa] of t.parciais) {
    tom(ctx, canais, {
      tipo: t.tipo ?? 'sine',
      freq: t.freq * razao * desafino,
      quando,
      duracao: t.decai * duracaoRelativa,
      ganho: 0.26 * volume,
      envio: 0.35,
    });
  }
  // Batida entre duas notas quase iguais: o "tremido" radioativo dos actinídeos
  if (t.batida) {
    tom(ctx, canais, { freq: t.freq + t.batida, quando, duracao: t.decai, ganho: 0.16, envio: 0.35 });
  }
  // Estalo agudo no começo (halogênios, metais de transição)
  if (t.brilho) {
    ruido(ctx, canais, { quando, duracao: 0.06, freq: 5000, ganho: t.brilho * 1.5, envio: 0.2 });
  }
  // Sopro arejado (gases nobres)
  if (t.ar) {
    ruido(ctx, canais, { quando, duracao: t.decai, filtro: 'bandpass', freq: 3200, freqFim: 2200, q: 1.5, ganho: 0.08 * t.ar, envio: 0.5, ataque: 0.08 });
  }
}

// ===== 3. SUBIR DE NÍVEL: arpejo cristalino =====

export function nivel(ctx, canais, quando) {
  NIVEL.notas.forEach((freq, i) => {
    const inicio = quando + i * NIVEL.intervalo;
    tom(ctx, canais, { freq, quando: inicio, duracao: NIVEL.decai, ganho: 0.2, envio: 0.55 });
    tom(ctx, canais, { tipo: 'triangle', freq: freq * 2.01, quando: inicio, duracao: NIVEL.decai * 0.5, ganho: 0.08, envio: 0.55 });
  });
}

// ===== 4. ERRO: pancada grave e seca; mais pesada quanto maior o desconto =====

/** tipo: 'inexistente' ou 'repetido'. desconto: segundos descontados (0 no Fácil). */
export function erro(ctx, canais, quando, tipo = 'inexistente', desconto = 0) {
  const peso = pesoDoDesconto(desconto);
  const fraco = desconto > 0 ? 1 : ERRO.semDesconto;
  const grave = ERRO.graveLeve + (ERRO.graveForte - ERRO.graveLeve) * peso;
  const duracao = ERRO.duracaoLeve + (ERRO.duracaoForte - ERRO.duracaoLeve) * peso;

  if (tipo === 'repetido') {
    // "toc-toc": duas batidas curtas e opacas (já está na tabela)
    for (const atraso of [0, 0.09]) {
      tom(ctx, canais, { tipo: 'triangle', freq: 260 - peso * 60, freqFim: 170, quando: quando + atraso, duracao: 0.12, ganho: 0.3 * fraco, envio: 0.08 });
    }
    ruido(ctx, canais, { quando, duracao: 0.05, filtro: 'lowpass', freq: 900, ganho: 0.12 * fraco });
    return;
  }
  // Elemento que não existe: pancada grave + zumbido de segunda menor (dissonante)
  tom(ctx, canais, { freq: grave, freqFim: 45, quando, duracao, ganho: 0.5 * fraco, envio: 0.06 });
  ruido(ctx, canais, { quando, duracao: 0.09, filtro: 'lowpass', freq: 600, ganho: 0.22 * fraco, envio: 0.05 });
  for (const freq of [233.1, 246.9]) {
    tom(ctx, canais, { tipo: 'sawtooth', freq, quando, duracao: 0.16 + peso * 0.12, ganho: 0.04 * fraco, envio: 0.1 });
  }
}

// ===== 5. GEIGER, PAUSA, CLIQUE E JANELAS =====

/** Um clique de contador Geiger (estalo seco). */
export function geiger(ctx, canais, quando) {
  const forca = 0.75 + Math.random() * 0.25; // pouca variação: todo estalo se ouve
  ruido(ctx, canais, { quando, duracao: 0.012, freq: 2200 + Math.random() * 2000, ganho: 0.5 * forca, envio: 0.15, ataque: 0.0006 });
  tom(ctx, canais, { freq: 3100 + Math.random() * 800, quando, duracao: 0.008, ganho: 0.14 * forca, envio: 0.1, ataque: 0.0006 });
}

/** O ar "segura": tom que desce e chiado que some. */
export function pausa(ctx, canais, quando) {
  tom(ctx, canais, { freq: 220, freqFim: 100, quando, duracao: 0.55, ganho: 0.14, envio: 0.5, ataque: 0.05 });
  ruido(ctx, canais, { quando, duracao: 0.5, filtro: 'lowpass', freq: 2400, freqFim: 200, ganho: 0.07, envio: 0.4, ataque: 0.04 });
}

/** O ar "solta": o mesmo gesto ao contrário. */
export function continuar(ctx, canais, quando) {
  tom(ctx, canais, { freq: 100, freqFim: 220, quando, duracao: 0.4, ganho: 0.12, envio: 0.5, ataque: 0.04 });
  ruido(ctx, canais, { quando, duracao: 0.35, filtro: 'lowpass', freq: 200, freqFim: 2400, ganho: 0.06, envio: 0.4, ataque: 0.04 });
}

/** "tic" macio de botão. */
export function clique(ctx, canais, quando) {
  ruido(ctx, canais, { quando, duracao: 0.014, freq: 3500, ganho: 0.16, envio: 0.05, ataque: 0.001 });
  tom(ctx, canais, { freq: 1700, quando, duracao: 0.06, ganho: 0.07, envio: 0.1, ataque: 0.002 });
}

/** Janela abrindo: "swoosh" que sobe. */
export function abrirJanela(ctx, canais, quando) {
  ruido(ctx, canais, { quando, duracao: 0.24, filtro: 'bandpass', freq: 300, freqFim: 2200, q: 1.1, ganho: 0.3, envio: 0.3, ataque: 0.08 });
}

/** Janela fechando: "swoosh" que desce, mais curto. */
export function fecharJanela(ctx, canais, quando) {
  ruido(ctx, canais, { quando, duracao: 0.17, filtro: 'bandpass', freq: 2000, freqFim: 280, q: 1.1, ganho: 0.24, envio: 0.25, ataque: 0.05 });
}
