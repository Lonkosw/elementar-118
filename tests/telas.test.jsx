// Testes de tela: o jogador usando o jogo do começo ao fim, uma história de usuário por vez.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, render } from '@testing-library/react';
import Jogo from '../src/telas/Jogo.jsx';
import Ranking from '../src/telas/Ranking.jsx';
import NovaPartida from '../src/telas/NovaPartida.jsx';
import Conquistas from '../src/telas/Conquistas.jsx';
import {
  abrirJogo, botao, iniciarPartida, responder, acertar, tempoNaTela, acertosNaTela, casa,
  screen, fireEvent, within,
} from './ajudantes.jsx';
import { ELEMENTOS } from '../src/dados/elementos.js';

// O jsPDF cria o "save" em cada instância (baixaria um arquivo): troca por um espião.
const { salvarPdf } = vi.hoisted(() => ({ salvarPdf: vi.fn() }));
vi.mock('jspdf', async (importOriginal) => {
  const original = await importOriginal();
  class JsPdfDeTeste extends original.jsPDF {
    save = salvarPdf;
  }
  return { ...original, jsPDF: JsPdfDeTeste };
});

const esc = () => fireEvent.keyDown(document, { key: 'Escape' });
// O nome também aparece no cabeçalho; aqui interessa só a célula do ranking.
const celula = (nome) => screen.getByRole('cell', { name: nome });
const partidaDaConta = (extra = {}) => ({
  id: String(Math.random()), jogador: 'Ana', acertos: 10, tempoUsado: 300, dificuldade: 'normal', venceu: false,
  data: '2026-11-20T10:00:00.000Z', ...extra,
});
// Abre só a tela do jogo, como se o jogador estivesse logado, com o histórico vindo do banco.
const abrirJogoLogado = (partidasDaConta = []) => render(
  <Jogo
    config={{ jogador: 'Ana', dificuldade: 'normal' }}
    usuario="Ana"
    partidasDaConta={partidasDaConta}
    aoJogarNovamente={() => {}} aoRanking={() => {}} aoMenu={() => {}}
  />,
);
const desistir = () => {
  fireEvent.click(botao('Desistir'));
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Desistir' }));
};
const passarSegundos = (n) => act(() => { vi.advanceTimersByTime(n * 1000); });

afterEach(() => {
  vi.useRealTimers();
  delete document.documentElement.dataset.tema;
  delete document.documentElement.dataset.tela;
});

describe('UC01 · Consultar instruções (HU01)', () => {
  it('HU01: o menu mostra o nome do jogo, a frase e os botões', () => {
    abrirJogo();
    expect(screen.getByText(/ELEMENTAR/)).toBeInTheDocument();
    expect(screen.getByText(/118 elementos/)).toBeInTheDocument();
    for (const nome of ['Iniciar jogo', 'Ranking', 'Como jogar']) expect(botao(nome)).toBeInTheDocument();
  });

  it('HU01: as instruções explicam as respostas e quando a partida acaba', () => {
    abrirJogo();
    fireEvent.click(botao('Como jogar'));
    const janela = screen.getByRole('dialog', { name: 'Como jogar' });
    for (const texto of [/Acertou/, /Já digitado/, /Não existe/, /118/, /tempo acaba/, /desiste/]) {
      expect(within(janela).getAllByText(texto).length).toBeGreaterThan(0);
    }
  });

  it('HU01: as instruções fecham pelo X, por "Entendi" e pela tecla Esc', () => {
    abrirJogo();
    for (const fechar of [
      () => fireEvent.click(screen.getByRole('button', { name: 'Fechar' })),
      () => fireEvent.click(botao('Entendi')),
      () => esc(),
    ]) {
      fireEvent.click(botao('Como jogar'));
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      fechar();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    }
  });
});

describe('UC02 · Iniciar partida (HU02)', () => {
  it('HU02: "Iniciar jogo" abre a escolha de dificuldade; visitante não precisa digitar nome e é avisado', () => {
    abrirJogo();
    fireEvent.click(botao('Iniciar jogo'));
    expect(screen.getByRole('dialog', { name: 'Nova partida' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Seu nome')).not.toBeInTheDocument();
    expect(screen.getByText('Você está jogando como visitante.')).toBeInTheDocument();
    expect(screen.getByText(/Nada fica salvo: nem partida, nem recorde, nem conquistas/)).toBeInTheDocument();
    expect(screen.getByText(/Para salvar o seu progresso, crie uma conta/)).toBeInTheDocument();
    expect(botao('Começar')).toBeEnabled(); // sem nome também começa
  });

  it('HU02: o aviso do visitante tem atalho para criar conta', () => {
    const aoCriarConta = vi.fn();
    render(<NovaPartida aoComecar={() => {}} aoCriarConta={aoCriarConta} aoFechar={() => {}} />);
    fireEvent.click(botao('Criar conta'));
    expect(aoCriarConta).toHaveBeenCalledTimes(1);
  });

  it('HU02: visitante joga como "Visitante" e nada do nome fica salvo', () => {
    abrirJogo();
    iniciarPartida();
    expect(screen.getByText('Visitante')).toBeInTheDocument();
    expect(localStorage.getItem('elementar118:jogador')).toBeNull();
  });

  it('HU02: logado não vê o aviso de visitante', () => {
    render(<NovaPartida usuario="Ana" aoComecar={() => {}} aoFechar={() => {}} />);
    expect(screen.queryByText('Você está jogando como visitante.')).not.toBeInTheDocument();
    expect(screen.getByText(/Jogando como/)).toBeInTheDocument();
  });

  it('HU02: ao começar, a tabela está em branco, o cronômetro corre e o cursor está no campo', () => {
    vi.useFakeTimers();
    abrirJogo();
    iniciarPartida();
    expect(acertosNaTela()).toBe('0/118');
    expect(screen.getByLabelText('Nome do elemento')).toHaveFocus();
    expect(document.querySelectorAll('.casa.certa')).toHaveLength(0);
    expect(tempoNaTela()).toBe('12:00');
    passarSegundos(3);
    expect(tempoNaTela()).toBe('11:57');
  });
});

describe('UC02 <<include>> UC03 · Selecionar dificuldade (HU03)', () => {
  it('HU03: Normal já vem selecionado e todas as opções mostram o tempo', () => {
    abrirJogo();
    fireEvent.click(botao('Iniciar jogo'));
    expect(screen.getByRole('radio', { name: /Normal/ })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: /Fácil/ })).toHaveTextContent('15:00');
    expect(screen.getByRole('radio', { name: /Normal/ })).toHaveTextContent('12:00');
    expect(screen.getByRole('radio', { name: /Difícil/ })).toHaveTextContent('10:00');
  });

  it('HU03: a dificuldade escolhida define o tempo e aparece no topo da partida', () => {
    abrirJogo();
    iniciarPartida({ dificuldade: 'Difícil' });
    expect(tempoNaTela()).toBe('10:00');
    expect(screen.getByText('Difícil')).toBeInTheDocument();
  });

  it('HU03: Fácil começa com 15:00', () => {
    abrirJogo();
    iniciarPartida({ dificuldade: 'Fácil' });
    expect(tempoNaTela()).toBe('15:00');
  });
});

describe('UC04 · Jogar partida (HU04)', () => {
  it('HU04: Enter envia a resposta e limpa o campo', () => {
    abrirJogo();
    iniciarPartida();
    responder('Ouro');
    expect(screen.getByLabelText('Nome do elemento')).toHaveValue('');
    expect(acertosNaTela()).toBe('1/118');
  });

  it('HU04: a tabela tem 118 casas, em branco, que acendem ao acertar', () => {
    abrirJogo();
    iniciarPartida();
    expect(document.querySelectorAll('[data-numero]')).toHaveLength(118);
    responder('Ouro');
    expect(casa(79)).toHaveClass('certa');
    expect(casa(79)).toHaveTextContent('Au');
    expect(casa(79)).toHaveTextContent('Ouro');
    expect(casa(1)).not.toHaveClass('certa');
  });
});

describe('UC04 <<include>> UC05 · Validar resposta (HU05)', () => {
  it('HU05: sem acento e em minúsculas também acerta, e mostra "+1 Acertou!"', () => {
    abrirJogo();
    iniciarPartida();
    responder('helio');
    expect(screen.getByText(/Acertou! Hélio \(He\)/)).toBeInTheDocument();
    expect(screen.getByText('+1')).toBeInTheDocument();
    expect(casa(2)).toHaveClass('certa');
  });

  it('HU05: aceita sinônimo (Azoto = Nitrogênio)', () => {
    abrirJogo();
    iniciarPartida();
    responder('Azoto');
    expect(casa(7)).toHaveClass('certa');
  });

  it('HU05: já digitado: a casa pisca e aparece "já está na tabela"', () => {
    abrirJogo();
    iniciarPartida();
    responder('Ouro');
    responder('Ouro');
    expect(screen.getByText(/já está na tabela/)).toBeInTheDocument();
    expect(casa(79)).toHaveClass('pisca');
    expect(acertosNaTela()).toBe('1/118');
  });

  it('HU05: não existe: o campo treme e aparece "Esse elemento não existe"', () => {
    abrirJogo();
    iniciarPartida();
    responder('Vibranium');
    expect(screen.getByText(/Esse elemento não existe/)).toBeInTheDocument();
    expect(screen.getByLabelText('Nome do elemento')).toHaveClass('treme');
    expect(acertosNaTela()).toBe('0/118');
  });
});

describe('UC05 <<include>> UC06 · Atualizar placar (HU06)', () => {
  it('HU06: o topo mostra tempo, acertos (x/118) e dificuldade', () => {
    abrirJogo();
    iniciarPartida();
    expect(tempoNaTela()).toBe('12:00');
    expect(acertosNaTela()).toBe('0/118');
    expect(screen.getByText('Normal')).toBeInTheDocument();
  });

  it('HU06: a cada 10 acertos aparece "Subiu de nível!"', () => {
    abrirJogo();
    iniciarPartida();
    acertar(1, 2, 3, 4, 5, 6, 7, 8, 9);
    expect(screen.queryByText(/Subiu de nível/)).not.toBeInTheDocument();
    acertar(10);
    expect(screen.getByText(/Subiu de nível!/)).toBeInTheDocument();
  });

  it('HU06: com menos de 1 minuto o cronômetro muda de cor e aparece um aviso', () => {
    vi.useFakeTimers();
    abrirJogo();
    iniciarPartida();
    passarSegundos(12 * 60 - 61);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    passarSegundos(2);
    expect(screen.getByRole('alert')).toHaveTextContent('menos de 1 minuto');
    expect(screen.getByLabelText('Tempo restante').closest('.stat')).toHaveClass('critico');
  });
});

describe('UC07 <<extend>> UC04 · Pausar partida (HU07)', () => {
  it('HU07: Pausar para o cronômetro, esconde a tabela e oferece Continuar, Reiniciar e Voltar ao menu', () => {
    vi.useFakeTimers();
    abrirJogo();
    iniciarPartida();
    passarSegundos(5);
    fireEvent.click(botao('Pausar'));

    expect(screen.getByRole('dialog', { name: 'Pausado' })).toBeInTheDocument();
    expect(document.querySelector('.tabela')).toHaveClass('oculta');
    for (const nome of ['Continuar', 'Reiniciar', 'Voltar ao menu']) expect(botao(nome)).toBeInTheDocument();

    passarSegundos(10);
    fireEvent.click(botao('Continuar'));
    expect(tempoNaTela()).toBe('11:55'); // o tempo da pausa não contou
    passarSegundos(1);
    expect(tempoNaTela()).toBe('11:54');
  });

  it('HU07: a tecla Esc pausa e, na pausa, continua', () => {
    abrirJogo();
    iniciarPartida();
    esc();
    expect(screen.getByRole('dialog', { name: 'Pausado' })).toBeInTheDocument();
    esc();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('HU07: Reiniciar começa uma partida nova com as mesmas configurações', () => {
    abrirJogo();
    iniciarPartida({ dificuldade: 'Difícil' });
    acertar(1, 2, 3);
    fireEvent.click(botao('Pausar'));
    fireEvent.click(botao('Reiniciar'));
    expect(acertosNaTela()).toBe('0/118');
    expect(tempoNaTela()).toBe('10:00');
  });

  it('HU07: Voltar ao menu abandona a partida', () => {
    abrirJogo();
    iniciarPartida();
    fireEvent.click(botao('Pausar'));
    fireEvent.click(botao('Voltar ao menu'));
    expect(botao('Iniciar jogo')).toBeInTheDocument();
  });
});

describe('UC08 <<extend>> UC04 · Desistir da partida (HU08)', () => {
  it('HU08: Desistir pede confirmação e dá pra voltar ao jogo', () => {
    abrirJogo();
    iniciarPartida();
    fireEvent.click(botao('Desistir'));
    expect(screen.getByRole('dialog', { name: /Desistir/ })).toBeInTheDocument();
    fireEvent.click(botao('Voltar ao jogo'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByText('Fim de jogo')).not.toBeInTheDocument();
  });

  it('HU08: ao confirmar, termina como derrota e o resultado vai para o ranking', () => {
    abrirJogo();
    iniciarPartida({ nome: 'Ana' });
    acertar(1, 2, 3);
    fireEvent.click(botao('Desistir'));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Desistir' }));
    expect(screen.getByText('Fim de jogo')).toBeInTheDocument();
    expect(screen.getByText(/Você desistiu/)).toBeInTheDocument();
  });
});

describe('UC04 <<include>> UC09 · Encerrar partida (HU09)', () => {
  it('HU09: derrota por tempo mostra "Fim de jogo" com o motivo e destaca o que faltou', () => {
    vi.useFakeTimers();
    abrirJogo();
    iniciarPartida();
    acertar(1, 2, 3);
    passarSegundos(12 * 60);
    expect(screen.getByText('Fim de jogo')).toBeInTheDocument();
    expect(screen.getByText(/O tempo acabou/)).toBeInTheDocument();
    expect(screen.getByText(/Faltaram 115 elementos/)).toBeInTheDocument();
    // os elementos que faltaram ficam destacados e revelados na tabela
    expect(document.querySelectorAll('.casa.faltou')).toHaveLength(115);
    expect(casa(79)).toHaveClass('faltou');
    expect(casa(79)).toHaveTextContent('Ouro');
    expect(casa(1)).not.toHaveClass('faltou');
  });

  it('HU09: vitória com 118/118 mostra "Tabela completa!" com acertos e tempo usado', () => {
    vi.useFakeTimers();
    abrirJogo();
    iniciarPartida();
    passarSegundos(65);
    for (const e of ELEMENTOS) responder(e.nome);
    expect(screen.getByText('Tabela completa!')).toBeInTheDocument();
    expect(screen.getByText(/em 01:05/)).toBeInTheDocument();
    expect(screen.getByText('118', { selector: 'b' })).toBeInTheDocument();
    expect(screen.queryByText('Novo recorde!')).not.toBeInTheDocument(); // visitante não tem histórico no banco
    expect(document.querySelectorAll('.casa.faltou')).toHaveLength(0);
  }, 30000); // digita os 118 elementos; em máquina lenta passa dos 5 s padrão

  it('HU09: logado vê "Novo recorde!" só quando supera o melhor resultado da conta', () => {
    const { unmount } = abrirJogoLogado([]);
    acertar(1, 2, 3, 4, 5);
    desistir();
    expect(screen.getByText('Novo recorde!')).toBeInTheDocument();
    unmount();

    abrirJogoLogado([partidaDaConta({ acertos: 5 })]);
    acertar(1, 2);
    desistir();
    expect(screen.queryByText('Novo recorde!')).not.toBeInTheDocument();
  });

  it('HU09: visitante nunca vê "Novo recorde!" (não há histórico no banco)', () => {
    abrirJogo();
    iniciarPartida({ nome: 'Ana' });
    acertar(1, 2, 3, 4, 5);
    desistir();
    expect(screen.queryByText('Novo recorde!')).not.toBeInTheDocument();
  });
});

describe('UC10 · Consultar ranking (HU10) e UC13 · Salvar resultado (HU13)', () => {
  function jogarEDesistir(nome, dificuldade, ...elementos) {
    iniciarPartida({ nome, dificuldade });
    acertar(...elementos);
    desistir();
  }

  it('HU10: o menu tem o botão "Ranking"; sem ninguém no ranking aparece uma mensagem', () => {
    abrirJogo();
    fireEvent.click(botao('Ranking'));
    expect(screen.getByText(/Ainda não há partidas/)).toBeInTheDocument();
  });

  it('HU10: a tabela tem as colunas pedidas e mostra os dados do banco', () => {
    render(<Ranking aoJogar={() => {}} aoMenu={() => {}} publico={[partidaDaConta({ jogador: 'Ana', acertos: 3 })]} />);
    for (const coluna of ['#', 'Jogador', 'Acertos', 'Tempo', 'Data']) {
      expect(screen.getByRole('columnheader', { name: coluna })).toBeInTheDocument();
    }
    expect(celula('Ana').closest('tr')).toHaveTextContent('3/118');
  });

  it('HU10: visitante vê o ranking público e não o que está no localStorage', () => {
    localStorage.setItem('elementar118:ranking', JSON.stringify([partidaDaConta({ jogador: 'Local', acertos: 99 })]));
    render(<Ranking aoJogar={() => {}} aoMenu={() => {}} publico={[partidaDaConta({ jogador: 'Bia', acertos: 8 })]} />);
    expect(celula('Bia')).toBeInTheDocument();
    expect(screen.queryByRole('cell', { name: 'Local' })).not.toBeInTheDocument();
  });

  it('HU10: ranking público e partidas da conta se juntam sem duplicar', () => {
    const minha = partidaDaConta({ id: 'x1', jogador: 'Ana', acertos: 20 });
    render(<Ranking aoJogar={() => {}} aoMenu={() => {}} publico={[minha, partidaDaConta({ jogador: 'Bia', acertos: 30 })]} partidas={[minha]} />);
    expect(screen.getAllByRole('row').slice(1)).toHaveLength(2);
  });

  it('HU10: abas Fácil, Normal e Difícil separam os resultados', () => {
    render(<Ranking aoJogar={() => {}} aoMenu={() => {}} publico={[partidaDaConta({ jogador: 'Ana', dificuldade: 'facil' })]} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Fácil' }));
    expect(celula('Ana')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Difícil' }));
    expect(screen.queryByRole('cell', { name: 'Ana' })).not.toBeInTheDocument();
  });

  it('HU10: mais acertos primeiro e a última partida aparece destacada', () => {
    localStorage.setItem('elementar118:ultima', JSON.stringify('b'));
    render(<Ranking aoJogar={() => {}} aoMenu={() => {}} partidas={[
      partidaDaConta({ id: 'a', jogador: 'Bia', acertos: 6 }),
      partidaDaConta({ id: 'b', jogador: 'Bia', acertos: 2 }),
    ]} />);
    const linhas = screen.getAllByRole('row').slice(1); // sem o cabeçalho
    expect(linhas[0]).toHaveTextContent('6/118');
    expect(linhas[1]).toHaveTextContent('2/118');
    expect(linhas[1]).toHaveClass('voce');
    expect(linhas[0]).not.toHaveClass('voce');
  });

  it('HU10: se o servidor falhar, avisa e não quebra a tela', () => {
    render(<Ranking aoJogar={() => {}} aoMenu={() => {}} falhou />);
    expect(screen.getByText(/Não foi possível buscar o ranking online/)).toBeInTheDocument();
  });

  it('HU13: logado: todo resultado grava nome, acertos, tempo, dificuldade e data', () => {
    abrirJogoLogado([]);
    acertar(1, 2, 3, 4);
    desistir();
    const salvos = JSON.parse(localStorage.getItem('elementar118:ranking'));
    expect(salvos).toHaveLength(1);
    expect(salvos[0]).toMatchObject({ jogador: 'Ana', acertos: 4, dificuldade: 'normal' });
    expect(typeof salvos[0].tempoUsado).toBe('number');
    expect(salvos[0].data).toBeTruthy();
  });

  it('HU13: o resultado é salvo uma única vez por partida', () => {
    abrirJogoLogado([]);
    acertar(1);
    desistir();
    expect(JSON.parse(localStorage.getItem('elementar118:ranking'))).toHaveLength(1);
  });

  it('visitante: nenhum progresso fica salvo no navegador', () => {
    abrirJogo();
    jogarEDesistir('Ana', undefined, 1, 2, 3);
    // só preferências de aparência (tema e som) podem ficar; nada de partida, conquista ou nome
    const chaves = Object.keys(localStorage).filter((k) => !/:(tema|som)$/.test(k));
    expect(chaves).toEqual([]);
  });
});

describe('UC14 <<extend>> UC09 · Jogar novamente (HU14)', () => {
  it('HU14: "Jogar novamente" zera o jogo com as mesmas configurações, sem recarregar', () => {
    abrirJogo();
    iniciarPartida({ nome: 'Ana', dificuldade: 'Difícil' });
    acertar(1, 2, 3);
    fireEvent.click(botao('Desistir'));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Desistir' }));

    fireEvent.click(botao('Jogar novamente'));
    expect(acertosNaTela()).toBe('0/118');
    expect(tempoNaTela()).toBe('10:00');
    expect(screen.getByText('Difícil')).toBeInTheDocument();
    expect(document.querySelectorAll('.casa.certa')).toHaveLength(0);
  });

  it('HU14: "Menu" no resultado volta ao menu', () => {
    abrirJogo();
    iniciarPartida();
    fireEvent.click(botao('Desistir'));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Desistir' }));
    fireEvent.click(botao('Menu'));
    expect(botao('Iniciar jogo')).toBeInTheDocument();
  });
});

describe('UC11 · Consultar conquistas e UC12 · Desbloquear conquista (HU11, HU12)', () => {
  it('HU11: lista todas as conquistas; as bloqueadas aparecem com cadeado e a descrição', () => {
    abrirJogo();
    fireEvent.click(botao('Conquistas'));
    expect(screen.getByText('0 de 9 desbloqueadas')).toBeInTheDocument();
    const itens = screen.getAllByRole('listitem');
    expect(itens).toHaveLength(9);
    for (const item of itens) expect(item).toHaveAttribute('data-estado', 'bloqueada');
    expect(screen.getByText('Complete toda a coluna 18')).toBeInTheDocument();
  });

  it('HU12: logado vê o desbloqueio na hora e no resultado final', () => {
    abrirJogoLogado([]);
    responder('Ouro');
    expect(screen.getByText(/Conquista desbloqueada: Primeiro contato/)).toBeInTheDocument();

    desistir();
    expect(screen.getByText(/Conquistas desbloqueadas/)).toBeInTheDocument();
    expect(screen.getByText(/🏆 Primeiro contato/)).toBeInTheDocument();
  });

  it('HU12: visitante joga sem conquistas', () => {
    abrirJogo();
    iniciarPartida();
    responder('Ouro');
    expect(screen.queryByText(/Conquista desbloqueada/)).not.toBeInTheDocument();
    desistir();
    expect(screen.queryByText(/Conquistas desbloqueadas/)).not.toBeInTheDocument();
  });

  it('HU11: logado vê as conquistas que estão no banco', () => {
    render(<Conquistas aoMenu={() => {}} usuario="ana" conquistas={{ 'primeiro-contato': '2026-11-20T10:00:00.000Z' }} />);
    expect(screen.getByText('1 de 9 desbloqueadas')).toBeInTheDocument();
  });

  it('HU11: visitante vê tudo bloqueado, mesmo com conquistas no localStorage, e é convidado a entrar', () => {
    localStorage.setItem('elementar118:conquistas', JSON.stringify({ 'primeiro-contato': '2026-11-20T10:00:00.000Z' }));
    render(<Conquistas aoMenu={() => {}} />);
    expect(screen.getByText('0 de 9 desbloqueadas')).toBeInTheDocument();
    expect(screen.getByText(/Entre na sua conta para salvar suas conquistas/)).toBeInTheDocument();
  });

  it('HU12: conquista já salva na conta não é desbloqueada de novo na partida', () => {
    render(
      <Jogo
        config={{ jogador: 'Ana', dificuldade: 'normal' }} usuario="Ana"
        conquistasDaConta={{ 'primeiro-contato': '2026-11-20T10:00:00.000Z' }}
        aoJogarNovamente={() => {}} aoRanking={() => {}} aoMenu={() => {}}
      />,
    );
    responder('Ouro');
    expect(screen.queryByText(/Conquista desbloqueada: Primeiro contato/)).not.toBeInTheDocument();
  });
});

describe('Tema claro/escuro (extra)', () => {
  it('alterna o tema e lembra a escolha', () => {
    abrirJogo();
    expect(document.documentElement.dataset.tema).toBe('escuro');
    fireEvent.click(screen.getByRole('button', { name: /tema claro/i }));
    expect(document.documentElement.dataset.tema).toBe('claro');
    expect(JSON.parse(localStorage.getItem('elementar118:tema'))).toBe('claro');
  });
});

describe('Desconto de tempo por erro (Normal e Difícil)', () => {
  const tempoNaTela = () => screen.getByLabelText('Tempo restante').textContent;

  it('Normal: o erro desconta 3 s, depois 6 s, e o aviso e o placar mostram o desconto', () => {
    abrirJogo();
    iniciarPartida({ dificuldade: 'Normal' });
    responder('Fuligem');
    expect(screen.getByText(/Esse elemento não existe · −3 s/)).toBeInTheDocument();
    expect(tempoNaTela()).toBe('11:57');
    responder('Nitrato');
    expect(tempoNaTela()).toBe('11:51');
    expect(screen.getByText(/Erros já custaram −9 s/)).toBeInTheDocument();
  });

  it('Difícil: repetir um elemento também desconta (5 s, depois 10 s)', () => {
    abrirJogo();
    iniciarPartida({ dificuldade: 'Difícil' });
    responder('Ouro');
    responder('Ouro');
    expect(screen.getByText(/Ouro já está na tabela · −5 s/)).toBeInTheDocument();
    expect(tempoNaTela()).toBe('09:55');
    responder('Fuligem');
    expect(tempoNaTela()).toBe('09:45');
  });

  it('Fácil: errar não desconta tempo nem mostra aviso de desconto', () => {
    abrirJogo();
    iniciarPartida({ dificuldade: 'Fácil' });
    responder('Fuligem');
    expect(tempoNaTela()).toBe('15:00');
    expect(screen.queryByText(/−\d+ s/)).not.toBeInTheDocument();
  });

  it('a tela Nova partida explica o desconto da dificuldade escolhida', () => {
    abrirJogo();
    fireEvent.click(botao('Iniciar jogo'));
    expect(screen.getByText(/3 s, 6 s, 9 s/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /Difícil/ }));
    expect(screen.getByText(/5 s, 10 s, 15 s/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /Fácil/ }));
    expect(screen.getByText('Errar não desconta tempo.')).toBeInTheDocument();
  });

  it('o resultado mostra quanto tempo os erros descontaram', () => {
    abrirJogo();
    iniciarPartida({ dificuldade: 'Normal' });
    responder('Fuligem');
    responder('Nitrato');
    fireEvent.click(botao('Desistir'));
    fireEvent.click(screen.getAllByRole('button', { name: 'Desistir' }).at(-1));
    expect(screen.getByText('Descontado por erros')).toBeInTheDocument();
    expect(screen.getByText('−00:09')).toBeInTheDocument();
  });

  it('o resultado tem o botão "Baixar relatório (PDF)" e ele gera o arquivo', () => {
    salvarPdf.mockClear();
    abrirJogo();
    iniciarPartida();
    fireEvent.click(botao('Desistir'));
    fireEvent.click(screen.getAllByRole('button', { name: 'Desistir' }).at(-1));
    fireEvent.click(botao('Baixar relatório (PDF)'));
    expect(salvarPdf).toHaveBeenCalledTimes(1);
    expect(salvarPdf.mock.calls[0][0]).toMatch(/\.pdf$/);
  });
});

describe('Envio automático: não precisa apertar Enter (HU05)', () => {
  const campo = () => screen.getByLabelText('Nome do elemento');
  const digitar = (texto) => fireEvent.change(campo(), { target: { value: texto } }); // sem Enter
  const esperar = (ms) => act(() => { vi.advanceTimersByTime(ms); });

  function comecar(dificuldade = 'Normal') {
    vi.useFakeTimers();
    abrirJogo();
    iniciarPartida({ dificuldade });
  }

  it('nome certo envia sozinho, na hora, e limpa o campo', () => {
    comecar();
    digitar('Ouro');
    expect(acertosNaTela()).toBe('1/118');
    expect(casa(79)).toHaveClass('certa');
    expect(campo()).toHaveValue('');
  });

  it('sem acento e em maiúsculas também envia sozinho', () => {
    comecar();
    digitar('HIDROGENIO');
    expect(acertosNaTela()).toBe('1/118');
    expect(casa(1)).toHaveClass('certa');
  });

  it('vários elementos seguidos, só digitando: cada um entra assim que fica certo', () => {
    comecar();
    for (const nome of ['Ouro', 'Prata', 'Cobre', 'Ferro']) digitar(nome);
    expect(acertosNaTela()).toBe('4/118');
    expect(tempoNaTela()).toBe('12:00'); // nenhum erro
  });

  it('com erro de digitação envia depois de uma pausa, sem descontar tempo', () => {
    comecar();
    digitar('Hidrojenio');
    expect(acertosNaTela()).toBe('0/118'); // ainda esperando o jogador terminar
    esperar(500);
    expect(acertosNaTela()).toBe('0/118');
    esperar(500);
    expect(acertosNaTela()).toBe('1/118');
    expect(casa(1)).toHaveClass('certa');
    expect(campo()).toHaveValue('');
    expect(tempoNaTela()).toBe('11:59'); // só o segundo que passou; o erro de grafia não desconta
  });

  it('continuar digitando antes da pausa recomeça a espera', () => {
    comecar();
    digitar('Potasi');
    esperar(800);
    digitar('Potasio');
    esperar(800);
    expect(acertosNaTela()).toBe('0/118');
    esperar(200);
    expect(acertosNaTela()).toBe('1/118');
  });

  it('no meio da palavra não envia, mesmo parando de digitar', () => {
    comecar();
    digitar('Hidrogeni');
    esperar(3000);
    expect(acertosNaTela()).toBe('0/118');
    expect(campo()).toHaveValue('Hidrogeni');
  });

  it('o que não é elemento não envia sozinho: só com Enter, e aí desconta o tempo', () => {
    comecar();
    digitar('Fuligem');
    esperar(3000);
    expect(campo()).toHaveValue('Fuligem');
    expect(screen.queryByText(/não existe/)).not.toBeInTheDocument();
    expect(tempoNaTela()).toBe('11:57'); // só os 3 s que passaram
    fireEvent.submit(campo().closest('form'));
    expect(screen.getByText(/Esse elemento não existe · −3 s/)).toBeInTheDocument();
    expect(tempoNaTela()).toBe('11:54'); // 3 s de relógio + 3 s de desconto
  });

  it('Enter continua enviando na hora um nome com erro de digitação', () => {
    comecar();
    digitar('Hidrojenio');
    fireEvent.submit(campo().closest('form'));
    expect(acertosNaTela()).toBe('1/118');
  });

  it('repetir um elemento que já está na tabela também é enviado sozinho e desconta', () => {
    comecar();
    digitar('Ouro');
    digitar('Ouro');
    expect(acertosNaTela()).toBe('1/118');
    expect(screen.getByText(/Ouro já está na tabela · −3 s/)).toBeInTheDocument();
  });

  it('pausar cancela um envio que estava esperando', () => {
    comecar();
    digitar('Hidrojenio');
    fireEvent.click(botao('Pausar'));
    esperar(2000);
    fireEvent.click(botao('Continuar'));
    esperar(2000);
    expect(acertosNaTela()).toBe('0/118');
  });

  it('no Fácil o nome certo também envia sozinho', () => {
    comecar('Fácil');
    digitar('Ouro');
    expect(acertosNaTela()).toBe('1/118');
  });
});

