# ELEMENTAR 118

Jogo web para lembrar os **118 elementos da tabela periódica**. A tabela começa em branco e se
completa conforme o jogador acerta os nomes.

Projeto de Análise e Projeto de Sistemas (TI23L), UTFPR Campo Mourão, 2º semestre de 2026.

**Equipe:** Theo Simão Lonkoski e Heloyse Angelina Ferreira

![Tela de jogo](prototipos/neon/desktop-2-gameplay.png)

## Regras

- O jogador digita o nome de um elemento. Acentos, maiúsculas e espaços são ignorados, e sinônimos
  são aceitos (Azoto, Volfrâmio…). **Não precisa apertar Enter:** o nome certo é enviado sozinho; com
  um pequeno erro de digitação (1 letra trocada, a mais ou a menos) é enviado depois de uma pausa;
  só o que não é elemento (fuligem, nitrato) precisa de Enter, e aí desconta o tempo.
- **Tela:** a tabela periódica inteira e o campo de resposta cabem juntos na tela, sem rolar, do
  desktop ao celular (as casas se ajustam ao espaço). No celular na horizontal o painel fica à esquerda.
- **Conta:** quem entra na conta joga com o nome de usuário, sem digitar o nome de novo. Partidas, recorde e conquistas ficam na conta (Supabase) e aparecem em qualquer navegador.
- **Visitante:** quem joga sem login não salva nada (nem no navegador nem no banco) e joga sem conquistas. Vê o ranking público e o recorde global.
- **Tela de entrada:** fundo animado original (névoa, partículas e grade, sem imagens), uma tabela
  periódica viva em que as casas acendem sozinhas com a cor da categoria (e reagem ao mouse), título
  que pulsa, botão grande de Iniciar jogo, atalhos em cartões e o **recorde global** (o melhor de todos, para instigar a jogar). Quem está logado e
  já jogou vê também o **seu recorde**. Funciona em computador, celular em pé e na horizontal, nos temas escuro e
  claro, e respeita a opção "reduzir movimento" do sistema.
- **Som (extra):** efeitos e música ambiente de "laboratório sombrio", todos sintetizados pelo
  navegador (sem arquivos de áudio). O acerto muda de timbre conforme a categoria do elemento
  (metais brilhantes, gases nobres arejados...), o erro fica mais grave quanto maior o desconto de
  tempo, e no último minuto um contador Geiger acelera até o fim. Há "swoosh" nas janelas, "tic" nos
  botões e um efeito ao pausar. O botão de alto-falante no topo (ou a tecla **M**) liga e desliga o
  som, e a escolha fica salva. Os timbres e volumes ficam em `src/audio/config.js`.
- **Acertou:** a casa acende com o símbolo e o nome, e aparece "+1 Acertou!".
- **Já digitado:** a casa pisca e aparece "já está na tabela".
- **Não existe:** o campo treme e aparece "Esse elemento não existe".
- **Placar:** não há vidas nem pontos. O placar é o número de acertos (x/118). A cada 10 acertos
  aparece "Subiu de nível!".
- **Dificuldade:** muda o tempo (Fácil 15:00, Normal 12:00, Difícil 10:00). No Normal e no Difícil,
  cada erro (elemento que não existe ou já digitado) desconta tempo e o desconto cresce a cada erro:
  Normal 3 s, 6 s, 9 s...; Difícil 5 s, 10 s, 15 s... (máximo 30 s por erro). No Fácil o erro não desconta.
- **Relatório em PDF:** ao fim da partida dá para baixar o relatório (resumo, erros com desconto,
  elementos acertados e faltantes).
- **Vitória:** completar os 118. **Derrota:** o tempo zera ou o jogador desiste; os que faltaram
  aparecem destacados.
- **Ranking:** top 10 por dificuldade de todos os jogadores, público (visitante também vê), vindo do
  Supabase; quem está logado vê ainda as próprias partidas. Ordem por acertos; no empate,
  quem terminou em menos tempo.

## Atendimento à especificação

| Exigência | Onde |
|---|---|
| Tela inicial com nome, instruções, Iniciar e Ranking | Tela Menu · UC01, UC02, UC10 |
| Mecânica principal e pontuação (acertos + tempo) | Tela Gameplay · UC04, UC05, UC06 |
| Estados: andamento, pausa, vitória e derrota | UC04, UC07, UC09 |
| Persistência e ranking | Tela Ranking · UC10, UC13 · salvo no Supabase e no `localStorage` para quem está logado (visitante não salva nada) |
| Feedback (acertou, errou, subiu de nível, fim de jogo) | Tela Gameplay · UC05, UC06, UC09 |
| Jogar novamente e voltar ao menu | UC14 |
| Responsividade | 3 telas em desktop (1440×900) e celular (390×844) |
| **Extras:** níveis de dificuldade, conquistas e tema claro/escuro | UC03, UC11, UC12 |
| Diagrama de casos de uso com `<<include>>` e `<<extend>>` | [docs/casos-de-uso.md](docs/casos-de-uso.md) |
| Histórias de usuário | [docs/historias-de-usuario.md](docs/historias-de-usuario.md) · [.txt](docs/historias-de-usuario.txt) |
| Kanban no Trello | [Quadro Elementar 118](https://trello.com/b/m1udqTpZ/elementar-118) |

## Protótipos de tela

Os protótipos oficiais são as 3 telas abaixo, em desktop e celular
([`prototipos/neon`](prototipos/neon)). O protótipo navegável está em
[`prototipo-neon/index.html`](prototipo-neon/index.html).

| Tela | Desktop | Celular |
|---|---|---|
| Menu | <img src="prototipos/neon/desktop-1-menu.png" width="360"> | <img src="prototipos/neon/mobile-1-menu.png" width="120"> |
| Gameplay | <img src="prototipos/neon/desktop-2-gameplay.png" width="360"> | <img src="prototipos/neon/mobile-2-gameplay.png" width="120"> |
| Ranking | <img src="prototipos/neon/desktop-3-ranking.png" width="360"> | <img src="prototipos/neon/mobile-3-ranking.png" width="120"> |

Visual: fundo preto com textura, verde dos quadrados de elemento e neon ao passar o mouse.
Fonte **Mitr** (Google Fonts).

## Como rodar

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo.

```bash
npm install      # instala as dependências
npm run dev      # abre o jogo em http://localhost:5173
npm test         # roda os testes automáticos
npm run build    # gera a versão final na pasta dist/
```

Tecnologias: **React + JavaScript** (Vite), CSS puro, `localStorage` e Supabase (conta, ranking e conquistas). Sem biblioteca de rotas nem de estado.

## Estrutura do código

O código é dividido em camadas. A regra é: a **lógica** não conhece o React, e os **componentes**
não têm regra de negócio.

```
src/
├── dados/          elementos (118 + posição na grade), dificuldades, conquistas
├── logica/         regras do jogo em funções puras: validarResposta, placar, partida, ranking, conquistas
├── armazenamento/  único arquivo que lê e escreve no localStorage
├── servidor/       api (Supabase: conta, partidas, conquistas, ranking público) e fila de envio
├── hooks/          usePartida (liga a lógica à tela), useDadosDaConta (dados do banco), useConta,
│                   useCronometro, useTema, useSom, useTemporario
├── componentes/    peças reutilizáveis: TabelaPeriodica, Placar, CampoResposta, Avisos, Modal...
├── telas/          Menu, NovaPartida, ComoJogar, Jogo, Pausa, Ranking, Conquistas, Conta, Perfil
├── estilos/        global.css (cores dos temas escuro e claro)
├── App.jsx         escolhe a tela atual
└── main.jsx
tests/              testes automáticos (ver abaixo)
docs/               diagrama de casos de uso e histórias de usuário
prototipo-neon/     protótipo visual de referência (oficial)
```

Cada arquivo começa com um comentário dizendo o que faz e quem o usa.

## Testes automáticos

`npm test` roda mais de 340 testes e também confere o código contra os documentos:

| Arquivo | O que verifica |
|---|---|
| `dados`, `validarResposta`, `placar`, `partida`, `ranking`, `conquistas` | Regras do jogo (HU02 a HU13) |
| `telas.test.jsx` | O jogador usando o jogo de verdade, uma história por vez (HU01 a HU14) |
| `responsividade.test.js` | Regras de CSS do celular (HU15) |
| `relatorioPartida`, `relatorioGeral`, `servidor`, `conta` | Relatórios em PDF, fila de envio ao servidor e as telas de conta e perfil |
| `som`, `somTela` | Efeitos e música: timbres, mudo salvo, tecla M, Geiger no último minuto e o som certo em cada momento do jogo |
| `documentacao.test.js` | Toda HU e todo UC têm teste; cada `<<include>>`/`<<extend>>` do diagrama tem teste; tempos e mensagens das histórias existem no código; elementos, posições, textos e cores são iguais aos do protótipo |

O nome de cada teste começa com o ID da história (`HU05: ...`) e cada grupo com o caso de uso
(`UC04 <<include>> UC05`), o que liga código, testes e documentação.

## Extras implementados

Níveis de dificuldade (UC03), conquistas (UC11 e UC12), tema claro/escuro, efeitos sonoros e música
com opção de mudo, desconto de tempo por erro, relatórios em PDF e conta de jogador.

### Conta, perfil e relatório geral (opcional)

Sem conta o jogo funciona como visitante: dá para jogar, mas nada fica salvo e não há conquistas.
Com conta (usuário e senha, guardada no Supabase) as partidas e as conquistas ficam no servidor e
aparecem em qualquer navegador, e a tela **Perfil** mostra o histórico e baixa o **relatório geral
em PDF**, com a porcentagem de acerto de cada elemento.

Para ligar:

1. No Supabase, rode `supabase/schema.sql` no SQL Editor (cria as tabelas `partidas` e `conquistas` e a
   view pública `ranking_publico`) e desligue *Confirm email*
   (Authentication → Sign In / Providers → Email).
2. Copie `.env.example` para `.env.local` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`
   (só a chave **publicável**; nunca a `secret`/`service_role`).
3. Na Vercel, cadastre as mesmas duas variáveis em Settings → Environment Variables e faça um novo deploy.

## Pastas de apoio

`prototipo/elementos.js` é a primeira versão dos dados dos elementos, usada na prototipação.
O jogo usa `src/dados/elementos.js`, com as mesmas informações e a posição de cada elemento igual
à do protótipo neon (conferida por teste).
