// Um "AudioContext de mentira" para testar o som sem placa de som: guarda o que foi criado e ligado.

class Parametro {
  constructor(valor = 0) {
    this.value = valor;
    this.chamadas = []; // [tipo, valor, instante]
  }

  setValueAtTime(valor, quando) { this.value = valor; this.chamadas.push(['valor', valor, quando]); }
  exponentialRampToValueAtTime(valor, quando) { this.chamadas.push(['rampa', valor, quando]); }
  linearRampToValueAtTime(valor, quando) { this.chamadas.push(['rampa', valor, quando]); }
  setTargetAtTime(valor, quando) { this.value = valor; this.chamadas.push(['alvo', valor, quando]); }
}

class No {
  constructor(tipo, contexto) {
    this.tipo = tipo;
    this.contexto = contexto;
    this.destinos = [];
    contexto.nos.push(this);
  }

  connect(destino) { this.destinos.push(destino); return destino; }
  disconnect() { this.destinos = []; }
}

class Ganho extends No {
  constructor(c) { super('ganho', c); this.gain = new Parametro(1); }
}
class Oscilador extends No {
  constructor(c) {
    super('oscilador', c);
    this.type = 'sine';
    this.frequency = new Parametro(440);
    this.detune = new Parametro(0);
    this.inicio = null;
    this.fim = null;
  }

  start(quando = 0) { this.inicio = quando; }
  stop(quando = 0) { this.fim = quando; }
}
class Fonte extends No {
  constructor(c) { super('fonte', c); this.buffer = null; this.loop = false; this.inicio = null; }
  start(quando = 0) { this.inicio = quando; }
  stop() {}
}
class Filtro extends No {
  constructor(c) { super('filtro', c); this.type = 'lowpass'; this.frequency = new Parametro(350); this.Q = new Parametro(1); }
}
class Atraso extends No {
  constructor(c) { super('atraso', c); this.delayTime = new Parametro(0); }
}

export class AudioContextFalso {
  static instancias = [];

  constructor() {
    this.nos = [];
    this.state = 'suspended';
    this.currentTime = 0;
    this.sampleRate = 44100;
    this.destination = new No('saida', this);
    AudioContextFalso.instancias.push(this);
  }

  async resume() { this.state = 'running'; }
  async suspend() { this.state = 'suspended'; }
  createGain() { return new Ganho(this); }
  createOscillator() { return new Oscilador(this); }
  createBufferSource() { return new Fonte(this); }
  createBiquadFilter() { return new Filtro(this); }
  createDelay() { return new Atraso(this); }
  createDynamicsCompressor() { return new No('compressor', this); }
  createConvolver() { const n = new No('eco', this); n.buffer = null; return n; }
  createBuffer(canais, tamanho) {
    return { getChannelData: () => new Float32Array(Math.min(tamanho, 16)) };
  }

  // ----- ajudas para os testes -----
  get osciladores() { return this.nos.filter((n) => n.tipo === 'oscilador'); }
  get fontes() { return this.nos.filter((n) => n.tipo === 'fonte'); }
}

/** Instala o contexto de mentira no lugar do AudioContext e devolve a função que desfaz. */
export function instalarAudioFalso() {
  AudioContextFalso.instancias = [];
  const original = globalThis.AudioContext;
  globalThis.AudioContext = AudioContextFalso;
  return () => {
    if (original === undefined) delete globalThis.AudioContext;
    else globalThis.AudioContext = original;
  };
}

export const contextoAtual = () => AudioContextFalso.instancias.at(-1);
