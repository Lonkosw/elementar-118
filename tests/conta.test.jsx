// Telas de conta: Entrar / Criar conta e Perfil (com o servidor de mentira, sem rede).
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from '../src/App.jsx';
import { botao, iniciarPartida, responder } from './ajudantes.jsx';

// O jsPDF cria o "save" em cada instância (baixaria um arquivo): troca por um espião.
const { salvarPdf } = vi.hoisted(() => ({ salvarPdf: vi.fn() }));
vi.mock('jspdf', async (importOriginal) => {
  const original = await importOriginal();
  class JsPdfDeTeste extends original.jsPDF {
    save = salvarPdf;
  }
  return { ...original, jsPDF: JsPdfDeTeste };
});

// Servidor de mentira: guarda quem está logado e avisa quem estiver ouvindo.
const { servidor } = vi.hoisted(() => ({
  servidor: { ativo: true, usuario: null, ouvintes: [], partidas: [], publico: [], conquistas: {}, falharListagem: false, senhaCerta: '123456', enviadas: [], semEvento: false },
}));
vi.mock('../src/servidor/api.js', async (importOriginal) => {
  const original = await importOriginal();
  const definir = (nome) => {
    servidor.usuario = nome;
    if (!servidor.semEvento) servidor.ouvintes.forEach((f) => f(nome)); // semEvento: o servidor não avisa ninguém
  };
  return {
    ...original,
    servidorAtivo: () => servidor.ativo,
    usuarioAtual: async () => servidor.usuario,
    aoMudarUsuario: (f) => {
      servidor.ouvintes.push(f);
      return () => { servidor.ouvintes = servidor.ouvintes.filter((x) => x !== f); };
    },
    cadastrar: async (usuario, senha) => {
      const erro = original.validarCredenciais(usuario, senha);
      if (erro) throw new Error(erro);
      definir(original.normalizarUsuario(usuario));
      return original.normalizarUsuario(usuario);
    },
    entrar: async (usuario, senha) => {
      if (senha !== servidor.senhaCerta) throw new Error('Usuário ou senha incorretos.');
      definir(original.normalizarUsuario(usuario));
      return original.normalizarUsuario(usuario);
    },
    sair: async () => definir(null),
    enviarPartida: async (resultado) => {
      servidor.enviadas.push(resultado);
      return 'enviada';
    },
    listarRankingPublico: async () => servidor.publico,
    listarConquistas: async () => servidor.conquistas,
    listarPartidas: async () => {
      if (servidor.falharListagem) throw new Error('Sem conexão com o servidor. Confira sua internet.');
      return servidor.partidas;
    },
  };
});

const partida = (id, extra = {}) => ({
  id, jogador: 'Ana', acertos: 30, tempoUsado: 400, dificuldade: 'normal', venceu: false,
  data: '2026-11-20T10:00:00.000Z', elementos: [79, 47], erros: [], tempoDescontado: 0, ...extra,
});

const abrir = () => act(async () => { render(<App />); });

beforeEach(() => {
  localStorage.clear();
  Object.assign(servidor, { ativo: true, usuario: null, ouvintes: [], partidas: [], publico: [], conquistas: {}, falharListagem: false, enviadas: [], semEvento: false });
  salvarPdf.mockClear();
});

describe('Entrar e criar conta', () => {
  it('sem servidor configurado o menu não mostra o botão Entrar (jogo só como convidado)', async () => {
    servidor.ativo = false;
    await abrir();
    expect(screen.queryByRole('button', { name: 'Entrar' })).not.toBeInTheDocument();
  });

  it('o menu mostra "Entrar" para convidado e abre a janela de login', async () => {
    await abrir();
    fireEvent.click(botao('Entrar'));
    expect(screen.getByRole('dialog', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.getByLabelText('Usuário')).toBeInTheDocument();
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'password');
  });

  it('"Agora não" fecha a janela e continua como convidado', async () => {
    await abrir();
    fireEvent.click(botao('Entrar'));
    fireEvent.click(botao('Agora não'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(botao('Entrar')).toBeInTheDocument();
  });

  it('senha errada mostra o erro e mantém a janela aberta', async () => {
    await abrir();
    fireEvent.click(botao('Entrar'));
    fireEvent.change(screen.getByLabelText('Usuário'), { target: { value: 'ana' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'errada' } });
    fireEvent.submit(screen.getByLabelText('Usuário').closest('form'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Usuário ou senha incorretos.');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('login certo fecha a janela e o menu passa a mostrar "Perfil"', async () => {
    await abrir();
    fireEvent.click(botao('Entrar'));
    fireEvent.change(screen.getByLabelText('Usuário'), { target: { value: 'Ana' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: '123456' } });
    fireEvent.submit(screen.getByLabelText('Usuário').closest('form'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await screen.findByRole('button', { name: 'Perfil' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Entrar' })).not.toBeInTheDocument();
  });

  it('criar conta confere usuário e senha antes de falar com o servidor', async () => {
    await abrir();
    fireEvent.click(botao('Entrar'));
    fireEvent.click(screen.getByRole('tab', { name: 'Criar conta' }));
    fireEvent.change(screen.getByLabelText('Usuário'), { target: { value: 'João' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: '123456' } });
    fireEvent.submit(screen.getByLabelText('Usuário').closest('form'));
    expect(await screen.findByRole('alert')).toHaveTextContent(/usuário precisa ter de 3 a 20/i);

    fireEvent.change(screen.getByLabelText('Usuário'), { target: { value: 'joao' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: '123' } });
    fireEvent.submit(screen.getByLabelText('Usuário').closest('form'));
    expect(await screen.findByRole('alert')).toHaveTextContent(/senha precisa ter pelo menos 6/i);
  });

  it('criar conta com dados bons já entra na conta', async () => {
    await abrir();
    fireEvent.click(botao('Entrar'));
    fireEvent.click(screen.getByRole('tab', { name: 'Criar conta' }));
    fireEvent.change(screen.getByLabelText('Usuário'), { target: { value: 'bia' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'senhaboa' } });
    fireEvent.submit(screen.getByLabelText('Usuário').closest('form'));
    expect(await screen.findByRole('button', { name: 'Perfil' })).toBeInTheDocument();
  });
});

describe('Perfil do jogador', () => {
  async function entrarEAbrirPerfil() {
    servidor.usuario = 'ana';
    await abrir();
    fireEvent.click(await screen.findByRole('button', { name: 'Perfil' }));
  }

  it('mostra o resumo e as últimas partidas', async () => {
    servidor.partidas = [partida('a', { acertos: 118, venceu: true }), partida('b', { acertos: 20 })];
    await entrarEAbrirPerfil();
    expect(await screen.findByText('Perfil')).toBeInTheDocument();
    expect(screen.getByText('ana')).toBeInTheDocument();
    expect(screen.getByText('Partidas').nextSibling).toHaveTextContent('2');
    expect(screen.getByText('Vitórias').nextSibling).toHaveTextContent('1');
    expect(screen.getByText('Melhor').nextSibling).toHaveTextContent('118/118');
    expect(screen.getAllByRole('row')).toHaveLength(3); // cabeçalho + 2 partidas
  });

  it('sem partidas explica como começar', async () => {
    await entrarEAbrirPerfil();
    expect(await screen.findByText(/ainda não tem partidas na conta/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /relatório geral/i })).not.toBeInTheDocument();
  });

  it('o botão do relatório geral gera o PDF', async () => {
    servidor.partidas = [partida('a')];
    await entrarEAbrirPerfil();
    fireEvent.click(await screen.findByRole('button', { name: 'Baixar relatório geral (PDF)' }));
    expect(salvarPdf).toHaveBeenCalledTimes(1);
    expect(salvarPdf.mock.calls[0][0]).toMatch(/^relatorio-geral-ana-.*\.pdf$/);
  });

  it('se o servidor falhar mostra o aviso e "Tentar de novo" recarrega', async () => {
    servidor.falharListagem = true;
    await entrarEAbrirPerfil();
    expect(await screen.findByRole('alert')).toHaveTextContent(/sem conexão/i);
    servidor.falharListagem = false;
    servidor.partidas = [partida('a')];
    fireEvent.click(botao('Tentar de novo'));
    expect(await screen.findByText('Últimas partidas')).toBeInTheDocument();
  });

  it('"Sair da conta" volta ao menu como convidado', async () => {
    await entrarEAbrirPerfil();
    fireEvent.click(await screen.findByRole('button', { name: 'Sair da conta' }));
    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Iniciar jogo' })).toBeInTheDocument();
  });
});

describe('Partidas enviadas ao servidor', () => {
  async function jogarEDesistir() {
    await abrir();
    if (servidor.usuario) {
      // logado: o nome é o da conta, só falta escolher a dificuldade (Normal já vem marcada)
      fireEvent.click(await screen.findByRole('button', { name: 'Iniciar jogo' }));
      fireEvent.click(botao('Começar'));
    } else {
      iniciarPartida();
    }
    responder('Ouro');
    responder('Fuligem');
    fireEvent.click(botao('Desistir'));
    await act(async () => { fireEvent.click(screen.getAllByRole('button', { name: 'Desistir' }).at(-1)); });
  }

  it('logado: ao terminar a partida o resultado, com os elementos e os erros, vai para o servidor', async () => {
    servidor.usuario = 'ana';
    await jogarEDesistir();
    await waitFor(() => expect(servidor.enviadas).toHaveLength(1));
    expect(servidor.enviadas[0]).toMatchObject({
      jogador: 'ana', acertos: 1, elementos: [79], dificuldade: 'normal', tempoDescontado: 3,
    });
    expect(servidor.enviadas[0].erros).toHaveLength(1);
  });

  it('convidado: nada é salvo, nem no servidor nem no navegador', async () => {
    await jogarEDesistir();
    expect(servidor.enviadas).toEqual([]);
    for (const chave of ['ranking', 'ultima', 'conquistas', 'jogador', 'pendentes']) {
      expect(localStorage.getItem(`elementar118:${chave}`)).toBeNull();
    }
  });
});

describe('Usuário logado joga com o nome da conta', () => {
  it('criar conta já deixa o jogador logado, mesmo que o servidor não avise ninguém', async () => {
    servidor.semEvento = true;
    await abrir();
    fireEvent.click(botao('Entrar'));
    fireEvent.click(screen.getByRole('tab', { name: 'Criar conta' }));
    fireEvent.change(screen.getByLabelText('Usuário'), { target: { value: 'bia' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'senhaboa' } });
    fireEvent.submit(screen.getByLabelText('Usuário').closest('form'));
    expect(await screen.findByRole('button', { name: 'Perfil' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Entrar' })).not.toBeInTheDocument();
  });

  it('entrar numa conta existente também já fica logado, sem entrar de novo', async () => {
    servidor.semEvento = true;
    await abrir();
    fireEvent.click(botao('Entrar'));
    fireEvent.change(screen.getByLabelText('Usuário'), { target: { value: 'ana' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: '123456' } });
    fireEvent.submit(screen.getByLabelText('Usuário').closest('form'));
    expect(await screen.findByRole('button', { name: 'Perfil' })).toBeInTheDocument();
  });

  it('logado, a janela Nova partida não pede o nome: mostra "Jogando como" e só a dificuldade', async () => {
    servidor.usuario = 'ana';
    await abrir();
    fireEvent.click(await screen.findByRole('button', { name: 'Perfil' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Jogar' }));
    expect(screen.queryByLabelText('Seu nome')).not.toBeInTheDocument();
    expect(screen.getByText(/Jogando como/)).toHaveTextContent('Jogando como ana');
    expect(screen.getByRole('radio', { name: /Difícil/ })).toBeInTheDocument();
    expect(botao('Começar')).toBeEnabled();
  });

  it('logado, a partida usa o usuário da conta como nome do jogador', async () => {
    servidor.usuario = 'ana';
    await abrir();
    fireEvent.click(await screen.findByRole('button', { name: 'Iniciar jogo' }));
    fireEvent.click(screen.getByRole('radio', { name: /Fácil/ }));
    fireEvent.click(botao('Começar'));
    expect(await screen.findByLabelText('Nome do elemento')).toBeInTheDocument();
    expect(screen.getByTitle('Jogador atual')).toHaveTextContent('ana');
    fireEvent.click(botao('Desistir'));
    await act(async () => { fireEvent.click(screen.getAllByRole('button', { name: 'Desistir' }).at(-1)); });
    await waitFor(() => expect(servidor.enviadas).toHaveLength(1));
    expect(servidor.enviadas[0]).toMatchObject({ jogador: 'ana', dificuldade: 'facil' });
  });

  it('convidado não digita nome e vê o aviso de que nada fica salvo', async () => {
    await abrir();
    fireEvent.click(botao('Iniciar jogo'));
    expect(screen.queryByLabelText('Seu nome')).not.toBeInTheDocument();
    expect(screen.getByText('Você está jogando como visitante.')).toBeInTheDocument();
    expect(screen.queryByText(/Jogando como/)).not.toBeInTheDocument();
  });
});

describe('Tela de entrada com o jogador logado', () => {
  it('cumprimenta pelo nome de usuário', async () => {
    servidor.usuario = 'ana';
    await abrir();
    expect(await screen.findByText(/Olá, ana/)).toBeInTheDocument();
  });

  it('o recorde mostrado é o das partidas da conta, mesmo com outro nome no localStorage', async () => {
    localStorage.setItem('elementar118:jogador', JSON.stringify('Bia'));
    localStorage.setItem('elementar118:ranking', JSON.stringify([
      { id: '1', jogador: 'Bia', acertos: 90, tempoUsado: 300, dificuldade: 'normal', venceu: false, data: '2026-11-20T10:00:00.000Z' },
    ]));
    servidor.partidas = [partida('2', { jogador: 'ana', acertos: 12, dificuldade: 'facil' })];
    servidor.usuario = 'ana';
    await abrir();
    expect(await screen.findByText('12')).toBeInTheDocument();
    expect(screen.queryByText('90')).not.toBeInTheDocument();
  });

  it('visitante vê o recorde global do banco, e não "Seu recorde"', async () => {
    servidor.publico = [partida('9', { jogador: 'bia', acertos: 80, dificuldade: 'dificil', tempoUsado: 513 })];
    await abrir();
    expect(await screen.findByText(/bia fez 80\/118 no Difícil em 08:33/)).toBeInTheDocument();
    expect(screen.queryByText(/seu recorde/i)).not.toBeInTheDocument();
  });

  it('as conquistas e o ranking da conta aparecem em qualquer navegador (vêm do banco)', async () => {
    servidor.usuario = 'ana';
    servidor.conquistas = { 'primeiro-contato': '2026-11-20T10:00:00.000Z', mestre: '2026-11-21T10:00:00.000Z' };
    servidor.partidas = [partida('3', { jogador: 'ana', acertos: 21 })];
    await abrir();
    fireEvent.click(botao('Conquistas'));
    expect(await screen.findByText('2 de 9 desbloqueadas')).toBeInTheDocument();
    fireEvent.click(botao('Menu'));
    fireEvent.click(botao('Ranking'));
    expect(await screen.findByText('21')).toBeInTheDocument();
  });
});

describe('Sair da conta', () => {
  it('depois de sair, conquistas e recorde pessoal da conta desaparecem da tela', async () => {
    servidor.usuario = 'ana';
    servidor.conquistas = { 'primeiro-contato': '2026-11-20T10:00:00.000Z' };
    servidor.partidas = [partida('3', { jogador: 'ana', acertos: 21 })];
    await abrir();
    expect(await screen.findByText('21')).toBeInTheDocument();

    await act(async () => { servidor.ouvintes.forEach((f) => f(null)); servidor.usuario = null; });
    expect(screen.queryByText(/seu recorde/i)).not.toBeInTheDocument();
    fireEvent.click(botao('Conquistas'));
    expect(screen.getByText('0 de 9 desbloqueadas')).toBeInTheDocument();
  });
});
