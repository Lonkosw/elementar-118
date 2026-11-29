/**
 * ÁUDIO · O som do jogo (extra: efeitos sonoros e música, com opção de mudo).
 *
 * É o único arquivo que o resto do jogo usa para tocar sons:
 *
 *   som.acerto(categoria)  som.nivel()  som.erro(tipo, desconto)  som.geiger(segundosRestantes)
 *   som.pausa()  som.continuar()  som.clique()  som.abrirJanela()  som.fecharJanela()  som.tensao(ligada)
 *   som.ligado()  som.alternar()  som.assinar(aviso)      (botão de mudo e tecla M)
 *
 * Regras do navegador: o áudio só pode começar depois de um toque ou tecla do jogador. Por isso o
 * contexto de áudio só é criado no primeiro gesto ("desbloquear") e, antes disso, tudo é silêncio.
 * Se o navegador não tiver Web Audio, nada acontece e o botão de som nem aparece.
 *
 * A escolha de ligar ou desligar fica salva no navegador (localStorage).
 *
 * Quem usa: App.jsx, telas/Jogo.jsx, componentes/Modal.jsx, componentes/Topo.jsx
 */
import { carregarSom, salvarSom } from '../armazenamento/armazenamento.js';
import { VOLUMES, GEIGER, taxaGeiger } from './config.js';
import * as sons from './sons.js';
import { criarMusica } from './musica.js';

const estado = { ligado: carregarSom(), ctx: null, canais: null, musica: null, mestre: null, tensao: false, removerGestos: null };
const ouvintes = new Set();
const avisar = () => ouvintes.forEach((f) => f());

const ClasseDeAudio = () => globalThis.AudioContext ?? globalThis.webkitAudioContext;

// ===== 1. MONTAGEM DO ÁUDIO (uma vez, no primeiro gesto) =====

/** "Sala de laboratório": eco curto feito de ruído que some em curva. */
function criarEco(ctx) {
  const tamanho = Math.floor(ctx.sampleRate * 1.8);
  const buffer = ctx.createBuffer(2, tamanho, ctx.sampleRate);
  for (let canal = 0; canal < 2; canal++) {
    const dados = buffer.getChannelData(canal);
    for (let i = 0; i < tamanho; i++) dados[i] = (Math.random() * 2 - 1) * (1 - i / tamanho) ** 3;
  }
  const eco = ctx.createConvolver();
  eco.buffer = buffer;
  return eco;
}

/**
 * Monta a cadeia de áudio num contexto: efeitos e música -> compressor -> volume geral -> saída.
 * Exportada para os testes renderizarem os sons com a mesma cadeia do jogo.
 */
export function montarCanais(ctx, ligado = true) {
  const mestre = ctx.createGain();
  mestre.gain.value = ligado ? VOLUMES.mestre : 0;
  const compressor = ctx.createDynamicsCompressor(); // segura os picos: vários sons juntos não distorcem
  compressor.connect(mestre);
  mestre.connect(ctx.destination);

  const seco = ctx.createGain();
  seco.gain.value = VOLUMES.efeitos;
  seco.connect(compressor);

  const reverb = ctx.createGain();
  reverb.gain.value = VOLUMES.reverb;
  const eco = criarEco(ctx);
  reverb.connect(eco);
  eco.connect(compressor);

  const musica = ctx.createGain();
  musica.gain.value = VOLUMES.musica;
  musica.connect(compressor);

  return { mestre, canais: { seco, reverb, musica } };
}

function montar() {
  const Classe = ClasseDeAudio();
  if (!Classe) return false;
  const ctx = new Classe();
  const { mestre, canais } = montarCanais(ctx, estado.ligado);
  estado.ctx = ctx;
  estado.mestre = mestre;
  estado.canais = canais;
  estado.musica = criarMusica(ctx, canais);
  if (estado.tensao) estado.musica.tensao(1); // a tensão pode ter sido pedida antes do áudio existir
  return true;
}

const pronto = () => estado.ligado && estado.ctx !== null && estado.ctx.state === 'running';

/** Toca um dos efeitos de sons.js, se o som estiver ligado e liberado. */
function tocar(nome, ...argumentos) {
  if (!pronto()) return;
  sons[nome](estado.ctx, estado.canais, estado.ctx.currentTime + 0.01, ...argumentos);
}

// ===== 2. LIBERAR, LIGAR E DESLIGAR =====

/** Cria o áudio (se preciso), retoma e liga a música. Deve ser chamado dentro de um toque ou tecla. */
async function desbloquear() {
  if (!estado.ligado) return;
  if (!estado.ctx && !montar()) return;
  if (estado.ctx.state !== 'running') {
    try {
      await estado.ctx.resume();
    } catch {
      return;
    }
  }
  if (estado.ctx.state === 'running' && estado.ligado) {
    estado.mestre.gain.setTargetAtTime(VOLUMES.mestre, estado.ctx.currentTime, 0.05);
    estado.musica.iniciar();
  }
}

function definir(ligado) {
  if (ligado === estado.ligado) return;
  estado.ligado = ligado;
  salvarSom(ligado);
  if (ligado) {
    desbloquear().then(() => tocar('clique'));
  } else if (estado.ctx) {
    estado.musica.parar();
    estado.mestre.gain.setTargetAtTime(0, estado.ctx.currentTime, 0.05);
    // Desligado de verdade: o navegador para de processar áudio (poupa bateria)
    setTimeout(() => {
      if (!estado.ligado && estado.ctx) estado.ctx.suspend();
    }, 500);
  }
  avisar();
}

// ===== 3. GESTOS: liberar o áudio, cliques e a tecla M =====

function instalar() {
  const aoTocar = (evento) => {
    const botao = evento.target?.closest?.('button, [role="tab"], [role="radio"]');
    const clicavel = botao && !botao.disabled;
    desbloquear().then(() => {
      if (clicavel) tocar('clique');
    });
  };
  const aoApertar = (evento) => {
    const campo = evento.target;
    const digitando = campo?.tagName === 'INPUT' || campo?.tagName === 'TEXTAREA' || campo?.isContentEditable;
    if ((evento.key === 'm' || evento.key === 'M') && !digitando && !evento.ctrlKey && !evento.metaKey && !evento.altKey) {
      definir(!estado.ligado);
      return;
    }
    desbloquear();
  };
  const aoMudarVisibilidade = () => {
    if (!estado.ctx) return;
    if (document.hidden) estado.ctx.suspend();
    else if (estado.ligado) estado.ctx.resume();
  };

  document.addEventListener('pointerdown', aoTocar, true);
  document.addEventListener('keydown', aoApertar, true);
  document.addEventListener('visibilitychange', aoMudarVisibilidade);
  return () => {
    document.removeEventListener('pointerdown', aoTocar, true);
    document.removeEventListener('keydown', aoApertar, true);
    document.removeEventListener('visibilitychange', aoMudarVisibilidade);
  };
}

// ===== 4. A FACHADA =====

export const som = {
  disponivel: () => ClasseDeAudio() !== undefined,
  ligado: () => estado.ligado,
  alternar: () => definir(!estado.ligado),
  definir,
  assinar(aviso) {
    ouvintes.add(aviso);
    return () => ouvintes.delete(aviso);
  },
  desbloquear,
  instalar,

  acerto: (categoria) => tocar('acerto', categoria),
  nivel: () => tocar('nivel'),
  erro: (tipo, desconto = 0) => tocar('erro', tipo, desconto),
  pausa() {
    tocar('pausa');
    if (pronto()) estado.musica.abafar(true);
  },
  continuar() {
    tocar('continuar');
    if (pronto()) estado.musica.abafar(false);
  },
  clique: () => tocar('clique'),
  abrirJanela: () => tocar('abrirJanela'),
  fecharJanela: () => tocar('fecharJanela'),

  /** Contador Geiger: chame uma vez por segundo no último minuto; agenda os estalos do próximo segundo. */
  geiger(segundosRestantes) {
    if (!pronto() || segundosRestantes > GEIGER.segundosInicio || segundosRestantes <= 0) return;
    const taxa = taxaGeiger(segundosRestantes);
    let cliques = Math.floor(taxa);
    if (Math.random() < taxa - cliques) cliques += 1;
    const agora = estado.ctx.currentTime + 0.01;
    for (let i = 0; i < cliques; i++) sons.geiger(estado.ctx, estado.canais, agora + Math.random());
  },

  /** Liga ou desliga o clima de tensão da música (último minuto). */
  tensao(ligada) {
    if (ligada === estado.tensao) return;
    estado.tensao = ligada;
    if (estado.musica) estado.musica.tensao(ligada ? 1 : 0);
  },

  /** Só para testes: volta tudo ao começo. */
  _reiniciarParaTeste() {
    estado.removerGestos?.();
    Object.assign(estado, { ligado: carregarSom(), ctx: null, canais: null, musica: null, mestre: null, tensao: false, removerGestos: null });
    ouvintes.clear();
  },
};
