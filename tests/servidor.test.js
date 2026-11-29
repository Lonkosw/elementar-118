// Conta e envio de partidas: regras puras do servidor e a fila de reenvio.
import { describe, it, expect, vi, beforeEach } from 'vitest';

// O arquivo api.js fala com o Supabase; aqui só as funções puras são usadas de verdade
// e o resto é trocado por versões de mentira (sem rede).
const { falsa } = vi.hoisted(() => ({
  falsa: { usuario: null, falhar: false, enviadas: [] },
}));
vi.mock('../src/servidor/api.js', async (importOriginal) => {
  const original = await importOriginal();
  return {
    ...original,
    usuarioAtual: async () => falsa.usuario,
    enviarPartida: async (resultado) => {
      if (falsa.falhar) throw new Error('sem rede');
      falsa.enviadas.push(resultado.id);
      return 'enviada';
    },
  };
});

import {
  validarCredenciais, usuarioParaEmail, normalizarUsuario, traduzirErro, usuarioDaSessao, servidorAtivo,
} from '../src/servidor/api.js';
import { sincronizarPartida } from '../src/servidor/sincronizacao.js';
import { carregarPendentes } from '../src/armazenamento/armazenamento.js';

const resultado = (id) => ({ id, jogador: 'Ana', acertos: 3, tempoUsado: 10, dificuldade: 'normal', venceu: false, data: '2026-11-30T10:00:00.000Z' });

beforeEach(() => {
  localStorage.clear();
  Object.assign(falsa, { usuario: null, falhar: false, enviadas: [] });
});

describe('Usuário e senha', () => {
  it('o usuário vira um e-mail interno em minúsculas', () => {
    expect(normalizarUsuario('  Ana.Silva ')).toBe('ana.silva');
    expect(usuarioParaEmail('Ana.Silva')).toBe('ana.silva@elementar118.app');
  });

  it('aceita usuário de 3 a 20 caracteres simples e senha de 6 ou mais', () => {
    expect(validarCredenciais('ana', '123456')).toBeNull();
    expect(validarCredenciais('Ana_Silva-9', 'senhaboa')).toBeNull();
  });

  it('recusa usuário curto, longo, com acento ou espaço', () => {
    for (const ruim of ['an', 'a'.repeat(21), 'João', 'ana silva', 'ana@x.com']) {
      expect(validarCredenciais(ruim, '123456')).toMatch(/usuário/i);
    }
  });

  it('recusa senha com menos de 6 caracteres', () => {
    expect(validarCredenciais('ana', '12345')).toMatch(/senha/i);
  });

  it('traduz os erros do servidor para português', () => {
    expect(traduzirErro({ message: 'Invalid login credentials' })).toBe('Usuário ou senha incorretos.');
    expect(traduzirErro({ message: 'User already registered' })).toMatch(/já existe/);
    expect(traduzirErro({ message: 'Email not confirmed' })).toMatch(/confirmação por e-mail/);
    expect(traduzirErro({ message: 'Failed to fetch' })).toMatch(/conexão/);
    expect(traduzirErro({ message: 'qualquer coisa' })).toMatch(/Tente de novo/);
  });

  it('lê o nome do usuário da sessão', () => {
    expect(usuarioDaSessao({ user: { user_metadata: { usuario: 'ana' }, email: 'x@elementar118.app' } })).toBe('ana');
    expect(usuarioDaSessao({ user: { email: 'bia@elementar118.app' } })).toBe('bia');
    expect(usuarioDaSessao(null)).toBeNull();
  });

  it('sem chaves do Supabase o servidor fica desligado (jogo como convidado)', () => {
    expect(servidorAtivo()).toBe(false);
  });
});

describe('Envio das partidas ao servidor', () => {
  it('convidado: não envia nada e não cria fila', async () => {
    expect(await sincronizarPartida(resultado('a'))).toBe('sem-login');
    expect(falsa.enviadas).toEqual([]);
    expect(carregarPendentes()).toEqual([]);
  });

  it('logado: envia a partida', async () => {
    falsa.usuario = 'ana';
    expect(await sincronizarPartida(resultado('a'))).toBe('ok');
    expect(falsa.enviadas).toEqual(['a']);
    expect(carregarPendentes()).toEqual([]);
  });

  it('logado sem internet: guarda na fila com o dono da partida', async () => {
    falsa.usuario = 'ana';
    falsa.falhar = true;
    expect(await sincronizarPartida(resultado('a'))).toBe('pendente');
    expect(carregarPendentes()).toEqual([{ usuario: 'ana', resultado: resultado('a') }]);
  });

  it('quando a internet volta, reenvia a fila junto com a partida nova', async () => {
    falsa.usuario = 'ana';
    falsa.falhar = true;
    await sincronizarPartida(resultado('a'));
    falsa.falhar = false;
    expect(await sincronizarPartida(resultado('b'))).toBe('ok');
    expect(falsa.enviadas).toEqual(['a', 'b']);
    expect(carregarPendentes()).toEqual([]);
  });

  it('a fila de uma conta nunca é enviada por outra conta', async () => {
    falsa.usuario = 'ana';
    falsa.falhar = true;
    await sincronizarPartida(resultado('da-ana'));
    falsa.usuario = 'bia';
    falsa.falhar = false;
    expect(await sincronizarPartida(resultado('da-bia'))).toBe('ok');
    expect(falsa.enviadas).toEqual(['da-bia']);
    expect(carregarPendentes().map((p) => [p.usuario, p.resultado.id])).toEqual([['ana', 'da-ana']]);
  });

  it('sem partida nova, só reenvia o que estava na fila (login depois de jogar offline)', async () => {
    falsa.usuario = 'ana';
    falsa.falhar = true;
    await sincronizarPartida(resultado('a'));
    falsa.falhar = false;
    expect(await sincronizarPartida()).toBe('ok');
    expect(falsa.enviadas).toEqual(['a']);
  });
});
