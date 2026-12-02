# Histórias de usuário

Equipe: Theo Simão Lonkoski e Heloyse Angelina Ferreira

Formato: *Como jogador, quero … para …*, com critérios de aceitação. Cada história vem de um
caso de uso do diagrama ([casos-de-uso.md](casos-de-uso.md)) e vira um cartão no Trello (Kanban).
Prioridade: **Obrigatório** = pedido na especificação; **Extra** = vale nota adicional na avaliação.
Versão em texto: [historias-de-usuario.txt](historias-de-usuario.txt).

Regras: sem vidas e sem pontos; o placar é o número de acertos (x/118). A dificuldade muda o tempo
(Fácil 15:00, Normal 12:00, Difícil 10:00) e, no Normal e no Difícil, cada erro desconta tempo
(Normal 3 s, 6 s, 9 s...; Difícil 5 s, 10 s, 15 s...; máximo 30 s por erro). Ranking por acertos; no empate, menor tempo.
Conta: o jogo funciona sem conta (visitante), mas o visitante joga sem salvar nada e sem conquistas. Partidas, recorde e conquistas ficam na conta (Supabase).

### HU01 · Consultar instruções (UC01) · Obrigatório
Como jogador, quero ler como o jogo funciona para saber o que fazer antes de começar.
- [ ] O menu mostra o nome do jogo, uma frase de apresentação e o botão "Como jogar".
- [ ] As instruções explicam as respostas possíveis (acertou, já digitado, não existe) e quando a partida acaba.
- [ ] As instruções fecham pelo X, por "Entendi" ou pela tecla Esc.

### HU02 · Iniciar partida (UC02) · Obrigatório
Como jogador, quero iniciar uma partida pelo menu para começar a jogar rapidamente.
- [ ] "Iniciar jogo" pede o nome do jogador. Quem entrou na conta joga com o nome de usuário, sem digitar de novo.
- [ ] Ao começar, a tabela aparece em branco, o cronômetro começa a correr e o cursor já fica no campo de resposta.
- [ ] Sempre passa pela escolha de dificuldade (inclui o Caso 3).

### HU03 · Selecionar dificuldade (UC03) · Extra
Como jogador, quero escolher a dificuldade para o desafio combinar com o que eu sei.
- [ ] Fácil: 15:00. Normal (já vem selecionado): 12:00. Difícil: 10:00.
- [ ] A dificuldade escolhida aparece no topo durante a partida.

### HU04 · Jogar partida (UC04) · Obrigatório
Como jogador, quero digitar nomes de elementos e ver a tabela se completar para acompanhar meu progresso.
- [ ] Nome certo é enviado sozinho, sem Enter; nome com pequeno erro de digitação é enviado após uma pausa; o que não é elemento só é enviado com Enter ou o botão. O campo é limpo a cada envio.
- [ ] A partida continua até completar 118/118 ou o tempo zerar.
- [ ] Toda resposta passa pela validação (inclui o Caso 5).

### HU05 · Validar resposta (UC05) · Obrigatório
Como jogador, quero que o jogo entenda o que eu digitei mesmo sem acento para não ser punido por digitação.
- [ ] Acentos, maiúsculas e espaços são ignorados (helio = Hélio) e sinônimos são aceitos (ex.: Azoto, Volfrâmio).
- [ ] Acertou: a casa acende com símbolo e nome e aparece "+1 Acertou!".
- [ ] Já digitado: a casa pisca e aparece "já está na tabela".
- [ ] Não existe: o campo treme e aparece "Esse elemento não existe".
- [ ] Toda validação atualiza o placar (inclui o Caso 6).

### HU06 · Atualizar placar (UC06) · Obrigatório
Como jogador, quero ver tempo e acertos o tempo todo para saber como estou indo.
- [ ] O topo mostra tempo restante, acertos (x/118) e dificuldade.
- [ ] Cada acerto soma +1 no contador.
- [ ] A cada 10 acertos aparece a mensagem "Subiu de nível!".
- [ ] Com menos de 1 minuto, o cronômetro muda de cor e aparece um aviso.

### HU07 · Pausar partida (UC07) · Obrigatório (Recomendado)
Como jogador, quero pausar a partida para sair um momento sem perder tempo.
- [ ] O botão Pausar ou Esc para o cronômetro e esconde a tabela.
- [ ] A pausa tem Continuar, Reiniciar e Voltar ao menu.

### HU08 · Desistir da partida (UC08) · Obrigatório
Como jogador, quero desistir para ver as respostas quando não lembrar de mais nada.
- [ ] Desistir pede confirmação.
- [ ] Ao confirmar, a partida termina como derrota e, se o jogador estiver logado, o resultado vai para o ranking.

### HU09 · Encerrar partida (UC09) · Obrigatório
Como jogador, quero ver o resultado ao final para saber se venci e o que faltou.
- [ ] Vitória: com 118/118 aparece "Tabela completa!" com acertos e tempo usado.
- [ ] Derrota: quando o tempo zera ou o jogador desiste, aparece "Fim de jogo" com o motivo.
- [ ] Na derrota, os elementos que faltaram aparecem destacados na tabela.
- [ ] Se for o melhor resultado da conta, aparece "Novo recorde!" (só para quem está logado).
- [ ] Todo resultado de quem está logado é salvo (inclui o Caso 13). Visitante joga sem salvar nada.

### HU10 · Consultar ranking (UC10) · Obrigatório
Como jogador, quero ver os melhores resultados para comparar com os meus e os de amigos.
- [ ] O menu tem o botão "Ranking".
- [ ] O ranking mostra o top 10 de todos os jogadores com abas Fácil, Normal e Difícil, e é visível também para visitantes (sem login).
- [ ] Colunas: posição, jogador, acertos (x/118), tempo e data.
- [ ] Ordem: mais acertos; empate, menor tempo. A última partida aparece destacada.
- [ ] O menu mostra o "Recorde global" (o melhor de todos) para instigar a jogar; "Seu recorde" só aparece para quem está logado e já jogou.

### HU11 · Consultar conquistas (UC11) · Extra
Como jogador, quero ver minhas conquistas para saber o que já desbloqueei e o que falta.
- [ ] A tela lista todas as conquistas; as bloqueadas aparecem com cadeado.
- [ ] Cada conquista mostra o nome e como desbloquear. As conquistas são da conta: quem não está logado vê todas bloqueadas e é convidado a entrar.

### HU12 · Desbloquear conquista (UC12) · Extra
Como jogador, quero desbloquear conquistas durante a partida para ter objetivos além do ranking.
- [ ] Exemplos: Gases nobres (coluna 18 completa), Metais alcalinos (coluna 1), Relâmpago (10 acertos em 30 s), Mendeleiev (tabela completa).
- [ ] O desbloqueio aparece na hora e no resultado final.
- [ ] Para quem está logado, a conquista fica salva na conta (Supabase) e aparece em qualquer navegador. Visitante joga sem conquistas.

### HU13 · Salvar resultado (UC13) · Obrigatório
Como jogador, quero que meus resultados fiquem salvos para aparecerem no ranking depois.
- [ ] Toda partida encerrada de quem está logado grava nome, acertos, tempo usado, dificuldade e data, no servidor (Supabase) e no localStorage. Visitante: nada é salvo.
- [ ] Os dados continuam lá depois de fechar e abrir o navegador e aparecem em outro navegador, ao entrar na mesma conta.

### HU14 · Jogar novamente (UC14) · Obrigatório
Como jogador, quero jogar de novo ou voltar ao menu sem recarregar a página para treinar mais sem perder tempo.
- [ ] O resultado final tem os botões "Jogar novamente" (mesmas configurações) e "Menu".
- [ ] O jogo é zerado sem recarregar a página.

### HU15 · Jogar no celular (requisito não funcional) · Obrigatório
Como jogador, quero jogar pelo celular para jogar em qualquer lugar.
- [ ] Funciona no desktop e se adapta ao celular a partir de 360 px de largura.
- [ ] A tabela periódica inteira e o campo de resposta aparecem juntos na tela, sem rolar (no celular as casas ficam menores).
