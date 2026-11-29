/**
 * LÓGICA · Validação da resposta digitada (UC05 / HU05).
 *
 * Funções puras: não usam React nem o navegador, então são fáceis de testar.
 *
 * Aceita o nome certo (sem acento, maiúscula ou espaço), os sinônimos e também um pequeno erro
 * de digitação: 1 letra trocada, a mais, a menos ou duas letras trocadas de lugar
 * (2 letras de diferença só em nomes com 12 ou mais letras). "Fuligem" e "nitrato" continuam erro.
 * Quem usa: logica/partida.js
 */
import { ELEMENTOS } from '../dados/elementos.js';

// ===== 1. NORMALIZAÇÃO DO TEXTO =====

/**
 * Deixa o texto num formato único para comparar:
 * sem acento, sem espaço e em minúsculas ("  Hélio " vira "helio").
 */
export function normalizar(texto) {
  return String(texto)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // tira os acentos
    .replace(/[\s-]+/g, '')          // tira espaços e hifens
    .toLowerCase();
}

// ===== 2. ÍNDICE DE NOMES =====
// Mapa "nome normalizado → elemento", montado uma única vez.
// Inclui o nome oficial e todos os sinônimos de cada elemento.
const INDICE_NOMES = new Map();
for (const elemento of ELEMENTOS) {
  for (const nome of [elemento.nome, ...elemento.sinonimos]) {
    INDICE_NOMES.set(normalizar(nome), elemento);
  }
}

// ===== 3. ERRO DE DIGITAÇÃO (nome aproximado) =====

/**
 * Quantas letras de diferença ainda contam como "o jogador quis escrever esse elemento".
 * Nomes curtos não aceitam erro: "Boro" e "Bromo" são elementos diferentes.
 * Só nomes muito longos (12 letras ou mais) aceitam 2 letras de diferença; com menos que isso
 * o nome em inglês de alguns elementos passaria (ex.: "tennessine" a 2 letras de "tenessino").
 */
export function limiteDeErros(tamanho) {
  if (tamanho < 5) return 0;
  if (tamanho < 12) return 1;
  return 2;
}

/** Distância de edição: inserir, apagar, trocar uma letra ou trocar duas letras vizinhas de lugar. */
export function distancia(a, b) {
  const linhas = Array.from({ length: a.length + 1 }, (_, i) => {
    const linha = new Array(b.length + 1).fill(0);
    linha[0] = i;
    return linha;
  });
  for (let j = 0; j <= b.length; j++) linhas[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      linhas[i][j] = Math.min(
        linhas[i - 1][j] + 1,
        linhas[i][j - 1] + 1,
        linhas[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        linhas[i][j] = Math.min(linhas[i][j], linhas[i - 2][j - 2] + 1);
      }
    }
  }
  return linhas[a.length][b.length];
}

/** Todo começo (menor que o nome inteiro) de qualquer nome: "hidrogeni" ainda pode virar "hidrogenio". */
const COMECOS = new Set();
for (const nome of INDICE_NOMES.keys()) {
  for (let tamanho = 1; tamanho < nome.length; tamanho++) COMECOS.add(nome.slice(0, tamanho));
}

/**
 * Procura o elemento que o texto representa.
 * @returns {{elemento: object, aproximado: boolean} | null}
 *   "aproximado" é true quando havia erro de digitação. Se dois elementos diferentes
 *   estão igualmente perto do texto, não adivinha: devolve null.
 */
export function acharElemento(texto) {
  const alvo = normalizar(texto);
  const exato = INDICE_NOMES.get(alvo);
  if (exato) return { elemento: exato, aproximado: false };

  const limite = limiteDeErros(alvo.length);
  if (limite === 0) return null;

  let melhor = limite + 1;
  let candidatos = new Set();
  for (const [nome, elemento] of INDICE_NOMES) {
    if (nome.length < 5 || Math.abs(nome.length - alvo.length) > limite) continue;
    const d = distancia(alvo, nome);
    if (d > limite || d > melhor) continue;
    if (d < melhor) candidatos = new Set();
    melhor = d;
    candidatos.add(elemento);
  }
  return candidatos.size === 1 ? { elemento: [...candidatos][0], aproximado: true } : null;
}

// ===== 4. ENVIO AUTOMÁTICO (sem apertar Enter) =====

/**
 * Diz se o que está no campo já pode ser enviado sozinho:
 *   'agora'   o nome está certo e completo: envia na hora;
 *   'depois'  o nome tem erro de digitação: envia se o jogador parar de digitar um instante;
 *   null      não é um elemento (ou ainda pode estar no meio da palavra): espera o Enter.
 * Quem erra de verdade (fuligem, nitrato) só é enviado com Enter, e aí desconta o tempo.
 */
export function quandoEnviar(texto) {
  const achado = acharElemento(texto);
  if (!achado) return null;
  const alvo = normalizar(texto);
  if (COMECOS.has(alvo)) return achado.aproximado ? null : 'depois'; // ainda pode estar digitando
  return achado.aproximado ? 'depois' : 'agora';
}

// ===== 5. VALIDAÇÃO =====

/**
 * Confere uma resposta e diz o que ela é.
 *
 * @param {string} texto           o que o jogador digitou
 * @param {number[]} encontrados   números atômicos que já estão na tabela
 * @returns {{tipo: 'acertou'|'repetido'|'inexistente', elemento?: object, aproximado?: boolean}}
 */
export function validarResposta(texto, encontrados) {
  const achado = acharElemento(texto);

  if (!achado) return { tipo: 'inexistente' };
  const { elemento, aproximado } = achado;
  if (encontrados.includes(elemento.numero)) return { tipo: 'repetido', elemento, aproximado };
  return { tipo: 'acertou', elemento, aproximado };
}
