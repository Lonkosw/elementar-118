// Extra: efeitos sonoros e música, com opção de mudo. Usa um AudioContext de mentira (sem placa de som).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { instalarAudioFalso, contextoAtual, AudioContextFalso } from './audioFalso.js';
import { som } from '../src/audio/som.js';
import { TIMBRES, ERRO, GEIGER, taxaGeiger, pesoDoDesconto } from '../src/audio/config.js';
import { ELEMENTOS } from '../src/dados/elementos.js';

let desinstalar;

beforeEach(() => {
  localStorage.clear();
  desinstalar = instalarAudioFalso();
  som._reiniciarParaTeste();
});

afterEach(() => {
  som._reiniciarParaTeste();
  desinstalar();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Liga o som como o navegador faria depois do primeiro toque. */
async function liberar() {
  await som.desbloquear();
  return contextoAtual();
}

/** Osciladores criados a partir de agora (ignora os da música, que já existem). */
function novosOsciladores(ctx, fazer) {
  const antes = new Set(ctx.osciladores);
  fazer();
  return ctx.osciladores.filter((o) => !antes.has(o));
}

const frequenciaInicial = (osc) => osc.frequency.chamadas[0][1];

describe('Som · configuração', () => {
  it('toda categoria de elemento tem um timbre de acerto', () => {
    for (const categoria of new Set(ELEMENTOS.map((e) => e.categoria))) {
      expect(TIMBRES[categoria], `sem timbre para "${categoria}"`).toBeDefined();
    }
  });

  it('cada categoria tem uma nota principal diferente', () => {
    const notas = Object.values(TIMBRES).map((t) => t.freq);
    expect(new Set(notas).size).toBe(notas.length);
  });

  it('o Geiger acelera: 2 estalos por segundo com 1 minuto, 14 perto do zero', () => {
    expect(taxaGeiger(60)).toBe(GEIGER.cliquesPorSegundoInicio);
    expect(taxaGeiger(0)).toBe(GEIGER.cliquesPorSegundoFim);
    const taxas = [60, 45, 30, 15, 5, 1].map(taxaGeiger);
    expect(taxas).toEqual([...taxas].sort((a, b) => a - b));
    expect(taxaGeiger(500)).toBe(taxaGeiger(60)); // antes do último minuto fica no mínimo
  });

  it('o peso do desconto vai de 0 a 1 e nunca passa do teto', () => {
    expect(pesoDoDesconto(0)).toBe(0);
    expect(pesoDoDesconto(15)).toBe(0.5);
    expect(pesoDoDesconto(ERRO.descontoMaximo)).toBe(1);
    expect(pesoDoDesconto(500)).toBe(1);
  });
});

describe('Som · liberação pelo navegador', () => {
  it('antes do primeiro toque tudo é silêncio e o áudio nem é criado', () => {
    som.acerto('mt');
    som.erro('inexistente', 3);
    som.geiger(10);
    expect(AudioContextFalso.instancias).toHaveLength(0);
  });

  it('no primeiro gesto cria o áudio, retoma e liga a música', async () => {
    const ctx = await liberar();
    expect(ctx.state).toBe('running');
    expect(ctx.osciladores.length).toBeGreaterThan(5); // zumbido, médios, tensão e respiro
    expect(ctx.osciladores.every((o) => o.inicio !== null)).toBe(true);
  });

  it('sem Web Audio no navegador o som fica indisponível e nada quebra', async () => {
    desinstalar();
    delete globalThis.webkitAudioContext;
    expect(som.disponivel()).toBe(false);
    await som.desbloquear();
    expect(() => { som.acerto('mt'); som.nivel(); som.erro('repetido', 3); som.geiger(5); }).not.toThrow();
    desinstalar = instalarAudioFalso();
  });
});

describe('Som · acerto', () => {
  it('toca as notas do timbre da categoria (Ouro é metal de transição)', async () => {
    const ctx = await liberar();
    const osc = novosOsciladores(ctx, () => som.acerto('mt'));
    const frequencias = osc.map(frequenciaInicial);
    expect(osc).toHaveLength(TIMBRES.mt.parciais.length);
    TIMBRES.mt.parciais.forEach(([razao], i) => {
      const esperada = TIMBRES.mt.freq * razao;
      expect(Math.abs(frequencias[i] / esperada - 1)).toBeLessThan(0.004); // só o desafino mínimo de cada acerto
    });
  });

  it('categorias diferentes soam diferentes', async () => {
    const ctx = await liberar();
    const nota = (categoria) => frequenciaInicial(novosOsciladores(ctx, () => som.acerto(categoria))[0]);
    const notas = ['am', 'mt', 'ha', 'gn', 'nm'].map(nota);
    expect(new Set(notas.map(Math.round)).size).toBe(notas.length);
  });

  it('categoria desconhecida cai no timbre padrão em vez de quebrar', async () => {
    const ctx = await liberar();
    expect(() => som.acerto('xx')).not.toThrow();
    expect(novosOsciladores(ctx, () => som.acerto('xx')).length).toBeGreaterThan(0);
  });

  it('halogênios têm estalo agudo e gases nobres têm sopro (ruído)', async () => {
    const ctx = await liberar();
    const fontesAntes = ctx.fontes.length;
    som.acerto('ha');
    som.acerto('gn');
    expect(ctx.fontes.length - fontesAntes).toBe(2);
  });

  it('subir de nível toca um arpejo de 5 notas espaçadas', async () => {
    const ctx = await liberar();
    const osc = novosOsciladores(ctx, () => som.nivel());
    expect(osc).toHaveLength(10); // cada nota tem o tom e um harmônico
    const inicios = [...new Set(osc.map((o) => o.inicio))].sort((a, b) => a - b);
    expect(inicios).toHaveLength(5);
    expect(inicios[1] - inicios[0]).toBeCloseTo(0.07, 2);
  });
});

describe('Som · erro e desconto de tempo', () => {
  it('quanto maior o desconto, mais grave e mais longo é o tom', async () => {
    const ctx = await liberar();
    const tom = (desconto) => novosOsciladores(ctx, () => som.erro('inexistente', desconto))[0];
    const leve = tom(3);
    const forte = tom(30);
    expect(frequenciaInicial(forte)).toBeLessThan(frequenciaInicial(leve));
    expect(forte.fim - forte.inicio).toBeGreaterThan(leve.fim - leve.inicio);
  });

  it('no Fácil (desconto 0) o erro é mais baixo que com desconto', async () => {
    const ctx = await liberar();
    const picoDo = (osc) => Math.max(...osc.destinos[0].gain.chamadas.filter((c) => c[0] === 'rampa').map((c) => c[1]));
    const facil = novosOsciladores(ctx, () => som.erro('inexistente', 0))[0];
    const normal = novosOsciladores(ctx, () => som.erro('inexistente', 3))[0];
    expect(picoDo(facil)).toBeLessThan(picoDo(normal));
  });

  it('elemento repetido faz "toc-toc" (duas batidas) e inexistente faz pancada com zumbido', async () => {
    const ctx = await liberar();
    const repetido = novosOsciladores(ctx, () => som.erro('repetido', 3));
    const inexistente = novosOsciladores(ctx, () => som.erro('inexistente', 3));
    expect(repetido).toHaveLength(2);
    expect(repetido[1].inicio - repetido[0].inicio).toBeCloseTo(0.09, 2);
    expect(inexistente.some((o) => o.type === 'sawtooth')).toBe(true);
    expect(repetido.some((o) => o.type === 'sawtooth')).toBe(false);
  });
});

describe('Som · Geiger no último minuto', () => {
  const estalos = (ctx, fazer) => {
    const antes = ctx.fontes.length;
    fazer();
    return ctx.fontes.length - antes;
  };

  it('agenda os estalos do próximo segundo, cada vez mais', async () => {
    const ctx = await liberar();
    vi.spyOn(Math, 'random').mockReturnValue(0.99); // o sorteio da parte fracionária nunca acrescenta um estalo
    expect(estalos(ctx, () => som.geiger(60))).toBe(2);
    expect(estalos(ctx, () => som.geiger(30))).toBe(Math.floor(taxaGeiger(30)));
    expect(estalos(ctx, () => som.geiger(3))).toBe(Math.floor(taxaGeiger(3)));
    expect(taxaGeiger(3)).toBeGreaterThan(taxaGeiger(30));
  });

  it('não toca antes do último minuto nem depois que o tempo acaba', async () => {
    const ctx = await liberar();
    expect(estalos(ctx, () => som.geiger(61))).toBe(0);
    expect(estalos(ctx, () => som.geiger(300))).toBe(0);
    expect(estalos(ctx, () => som.geiger(0))).toBe(0);
  });

  it('a tensão da música liga e desliga (nota dissonante entra e sai)', async () => {
    const ctx = await liberar();
    const ultimoAlvo = (no) => no.gain.chamadas.filter((c) => c[0] === 'alvo').at(-1)?.[1];
    som.tensao(true);
    const nota = ctx.nos.find((n) => n.tipo === 'ganho' && ultimoAlvo(n) === 0.2); // o volume da nota dissonante
    expect(nota).toBeDefined();
    som.tensao(false);
    expect(ultimoAlvo(nota)).toBe(0); // a mesma nota some
  });
});

describe('Som · pausa, cliques e janelas', () => {
  it('pausar abafa a música e continuar solta', async () => {
    const ctx = await liberar();
    const alvosDoFiltro = () => ctx.nos.filter((n) => n.tipo === 'filtro').flatMap((n) => n.frequency.chamadas.filter((c) => c[0] === 'alvo').map((c) => c[1]));
    som.pausa();
    expect(alvosDoFiltro()).toContain(110);
    som.continuar();
    expect(alvosDoFiltro().at(-1)).toBeGreaterThan(110);
  });

  it('clique e janelas tocam sons curtos', async () => {
    const ctx = await liberar();
    const antes = ctx.nos.length;
    som.clique();
    som.abrirJanela();
    som.fecharJanela();
    expect(ctx.nos.length).toBeGreaterThan(antes);
  });
});

describe('Som · mudo (opção pedida pela especificação)', () => {
  it('começa ligado por padrão', () => {
    expect(som.ligado()).toBe(true);
  });

  it('desligar silencia tudo, salva a escolha e suspende o áudio', async () => {
    vi.useFakeTimers();
    const ctx = await liberar();
    som.alternar();
    expect(som.ligado()).toBe(false);
    expect(JSON.parse(localStorage.getItem('elementar118:som'))).toBe(false);
    const antes = ctx.nos.length;
    som.acerto('mt');
    som.erro('inexistente', 3);
    som.clique();
    expect(ctx.nos.length).toBe(antes); // nenhum som novo
    vi.advanceTimersByTime(600);
    expect(ctx.state).toBe('suspended'); // poupa bateria
  });

  it('o volume geral vai a zero no mudo', async () => {
    const ctx = await liberar();
    som.alternar();
    const mestre = ctx.destination && ctx.nos.find((n) => n.tipo === 'ganho' && n.destinos.includes(ctx.destination));
    expect(mestre.gain.value).toBe(0);
  });

  it('ligar de novo retoma o áudio e volta a tocar', async () => {
    const ctx = await liberar();
    som.alternar();
    await vi.waitFor(() => expect(som.ligado()).toBe(false));
    ctx.state = 'suspended';
    som.alternar();
    await vi.waitFor(() => expect(ctx.state).toBe('running'));
    expect(JSON.parse(localStorage.getItem('elementar118:som'))).toBe(true);
    expect(novosOsciladores(ctx, () => som.acerto('mt')).length).toBeGreaterThan(0);
  });

  it('a escolha de mudo é lembrada: abre desligado e nem cria o áudio', async () => {
    localStorage.setItem('elementar118:som', 'false');
    som._reiniciarParaTeste();
    expect(som.ligado()).toBe(false);
    await som.desbloquear();
    expect(AudioContextFalso.instancias).toHaveLength(0);
  });

  it('quem estiver ouvindo é avisado quando liga ou desliga', () => {
    const aviso = vi.fn();
    const parar = som.assinar(aviso);
    som.alternar();
    som.alternar();
    expect(aviso).toHaveBeenCalledTimes(2);
    parar();
    som.alternar();
    expect(aviso).toHaveBeenCalledTimes(2);
  });
});

describe('Som · gestos instalados (toque, tecla M e aba escondida)', () => {
  let remover;
  beforeEach(() => { remover = som.instalar(); });
  afterEach(() => remover());

  it('o primeiro toque libera o áudio', async () => {
    document.body.innerHTML = '<div id="x">oi</div>';
    document.getElementById('x').dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await vi.waitFor(() => expect(contextoAtual()?.state).toBe('running'));
  });

  it('tocar num botão faz o clique; tocar fora de botão não', async () => {
    document.body.innerHTML = '<button id="b">ok</button><button id="d" disabled>não</button><p id="t">texto</p>';
    await som.desbloquear();
    const ctx = contextoAtual();
    const toque = async (id) => {
      const antes = ctx.nos.length;
      document.getElementById(id).dispatchEvent(new Event('pointerdown', { bubbles: true }));
      await Promise.resolve();
      await Promise.resolve();
      return ctx.nos.length - antes;
    };
    expect(await toque('b')).toBeGreaterThan(0);
    expect(await toque('d')).toBe(0);
    expect(await toque('t')).toBe(0);
  });

  it('a tecla M liga e desliga o som', () => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'm', bubbles: true }));
    expect(som.ligado()).toBe(false);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'M', bubbles: true }));
    expect(som.ligado()).toBe(true);
  });

  it('a letra m digitada no campo de resposta NÃO liga nem desliga o som', () => {
    document.body.innerHTML = '<input id="campo" />';
    document.getElementById('campo').dispatchEvent(new KeyboardEvent('keydown', { key: 'm', bubbles: true }));
    expect(som.ligado()).toBe(true);
  });

  it('Ctrl+M não mexe no som (é atalho do navegador)', () => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'm', ctrlKey: true, bubbles: true }));
    expect(som.ligado()).toBe(true);
  });

  it('com a aba escondida o áudio suspende, e volta quando ela reaparece', async () => {
    await som.desbloquear();
    const ctx = contextoAtual();
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(ctx.state).toBe('suspended');
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.waitFor(() => expect(ctx.state).toBe('running'));
  });
});
