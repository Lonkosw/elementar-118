/**
 * ÁUDIO · Música ambiente do laboratório, gerada pelo código (nunca é uma gravação repetida).
 *
 * Camadas:
 *   zumbido  duas serras graves e um tom ainda mais baixo, num filtro que "respira" devagar
 *   ar       chiado suave de ventilação
 *   gotas    notas agudas e distantes, com eco, em intervalos aleatórios
 *   tensão   uma nota dissonante que entra no último minuto
 *
 * Quem usa: audio/som.js
 */
import { MUSICA } from './config.js';
import { bufferDeRuido, tom } from './sons.js';

/** Cria a música. "canais" tem .musica (onde ela sai) e .reverb. */
export function criarMusica(ctx, canais) {
  const saidaMusica = ctx.createGain();
  saidaMusica.gain.value = 0; // começa em silêncio; "iniciar" faz o volume subir devagar
  saidaMusica.connect(canais.musica);

  // ----- zumbido -----
  const filtro = ctx.createBiquadFilter();
  filtro.type = 'lowpass';
  filtro.frequency.value = MUSICA.filtro;
  filtro.Q.value = 0.7;
  filtro.connect(saidaMusica);

  const fontes = [];
  MUSICA.drone.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const volume = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = freq;
    osc.detune.value = i === 0 ? -6 : 5; // levemente desafinadas: o zumbido "bate" devagar
    volume.gain.value = 0.32;
    osc.connect(volume);
    volume.connect(filtro);
    fontes.push(osc);
  });
  const sub = ctx.createOscillator();
  const subVolume = ctx.createGain();
  sub.type = 'sine';
  sub.frequency.value = MUSICA.sub;
  subVolume.gain.value = 0.5;
  sub.connect(subVolume);
  subVolume.connect(saidaMusica);
  fontes.push(sub);

  // ----- médios suaves: celulares e notebooks não reproduzem os graves -----
  MUSICA.pad.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const volume = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    osc.detune.value = i === 0 ? -4 : 4;
    volume.gain.value = 0.07;
    osc.connect(volume);
    volume.connect(saidaMusica);
    fontes.push(osc);
  });

  // ----- tensão (entra no último minuto) -----
  const tensaoOsc = ctx.createOscillator();
  const tensaoVolume = ctx.createGain();
  tensaoOsc.type = 'sawtooth';
  tensaoOsc.frequency.value = MUSICA.tensaoNota;
  tensaoVolume.gain.value = 0;
  tensaoOsc.connect(tensaoVolume);
  tensaoVolume.connect(filtro);
  fontes.push(tensaoOsc);

  // ----- o filtro "respira" -----
  const respiro = ctx.createOscillator();
  const respiroForca = ctx.createGain();
  respiro.type = 'sine';
  respiro.frequency.value = 0.07;
  respiroForca.gain.value = 70;
  respiro.connect(respiroForca);
  respiroForca.connect(filtro.frequency);
  fontes.push(respiro);

  // ----- ar -----
  const ar = ctx.createBufferSource();
  ar.buffer = bufferDeRuido(ctx);
  ar.loop = true;
  const arFiltro = ctx.createBiquadFilter();
  arFiltro.type = 'bandpass';
  arFiltro.frequency.value = 900;
  arFiltro.Q.value = 0.5;
  const arVolume = ctx.createGain();
  arVolume.gain.value = 0.05;
  ar.connect(arFiltro);
  arFiltro.connect(arVolume);
  arVolume.connect(saidaMusica);
  fontes.push(ar);

  // ----- gotas, com eco -----
  const gotas = ctx.createGain();
  gotas.gain.value = 1;
  const eco = ctx.createDelay(1);
  eco.delayTime.value = 0.42;
  const realimentacao = ctx.createGain();
  realimentacao.gain.value = 0.35;
  gotas.connect(saidaMusica);
  gotas.connect(eco);
  eco.connect(saidaMusica);
  eco.connect(realimentacao);
  realimentacao.connect(eco);
  const paraReverb = ctx.createGain();
  paraReverb.gain.value = 0.5;
  gotas.connect(paraReverb);
  paraReverb.connect(canais.reverb);

  let iniciado = false;
  let tocando = false;
  let abafado = false;
  let nivelTensao = 0;
  let relogio = null;

  const corte = () => (abafado ? 110 : MUSICA.filtro + 120 * nivelTensao);

  function pingarGota() {
    const nota = MUSICA.gotas[Math.floor(Math.random() * MUSICA.gotas.length)];
    tom(ctx, { seco: gotas, reverb: canais.reverb }, { freq: nota, quando: ctx.currentTime, duracao: 0.7, ganho: 0.06, envio: 0, ataque: 0.005 });
  }

  function agendarGota() {
    if (!tocando) return;
    const [minimo, maximo] = MUSICA.gotaIntervalo;
    relogio = setTimeout(() => {
      pingarGota();
      agendarGota();
    }, (minimo + Math.random() * (maximo - minimo)) * 1000);
  }

  return {
    /** Faz o volume subir devagar (3 s) e começa as gotas. */
    iniciar() {
      if (!iniciado) {
        fontes.forEach((f) => f.start());
        iniciado = true;
      }
      saidaMusica.gain.setTargetAtTime(abafado ? 0.5 : 1, ctx.currentTime, 1);
      if (!tocando) {
        tocando = true;
        agendarGota();
      }
    },
    /** Some em menos de meio segundo. */
    parar() {
      tocando = false;
      clearTimeout(relogio);
      saidaMusica.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    },
    /** Na pausa: a música fica abafada e mais baixa. */
    abafar(ligado) {
      abafado = ligado;
      filtro.frequency.setTargetAtTime(corte(), ctx.currentTime, 0.15);
      if (tocando) saidaMusica.gain.setTargetAtTime(ligado ? 0.5 : 1, ctx.currentTime, 0.2);
    },
    /** 0 = calma, 1 = último minuto (nota dissonante, mais brilho e respiro mais rápido). */
    tensao(nivel) {
      nivelTensao = nivel;
      tensaoVolume.gain.setTargetAtTime(nivel * 0.2, ctx.currentTime, 0.6);
      filtro.frequency.setTargetAtTime(corte(), ctx.currentTime, 0.4);
      respiro.frequency.setTargetAtTime(0.07 + 0.25 * nivel, ctx.currentTime, 0.5);
    },
  };
}
