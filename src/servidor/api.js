/**
 * SERVIDOR · Único arquivo que conversa com o Supabase (conta e partidas na nuvem).
 *
 * O jogo continua funcionando sem servidor: se as chaves do Supabase não estiverem
 * configuradas (.env.local), "servidorAtivo()" é false e nenhum botão de conta aparece.
 *
 * Conta: o jogador entra com USUÁRIO e SENHA. O Supabase pede um e-mail, então o usuário
 * vira "usuario@elementar118.app" (e-mail interno, que não existe de verdade).
 *
 * Quem usa: hooks/useConta.js, servidor/sincronizacao.js, telas/Conta.jsx, telas/Perfil.jsx
 */
import { createClient } from '@supabase/supabase-js';

const ENDERECO = import.meta.env.VITE_SUPABASE_URL;
const CHAVE = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = ENDERECO && CHAVE ? createClient(ENDERECO, CHAVE) : null;

const DOMINIO = 'elementar118.app';

export const servidorAtivo = () => supabase !== null;

// ===== 1. USUÁRIO E SENHA (funções puras, fáceis de testar) =====

/** "  Ana.Silva " → "ana.silva" */
export const normalizarUsuario = (usuario) => String(usuario).trim().toLowerCase();

/** Devolve uma mensagem de erro, ou null se o usuário e a senha servem. */
export function validarCredenciais(usuario, senha) {
  const nome = normalizarUsuario(usuario);
  if (!/^[a-z0-9._-]{3,20}$/.test(nome)) {
    return 'O usuário precisa ter de 3 a 20 caracteres: letras sem acento, números, ponto, hífen ou sublinhado.';
  }
  if (String(senha).length < 6) return 'A senha precisa ter pelo menos 6 caracteres.';
  return null;
}

export const usuarioParaEmail = (usuario) => `${normalizarUsuario(usuario)}@${DOMINIO}`;

/** Traduz as mensagens de erro do Supabase (em inglês) para algo que o jogador entenda. */
export function traduzirErro(erro) {
  const texto = String(erro?.message ?? erro ?? '').toLowerCase();
  if (texto.includes('already registered') || texto.includes('already been registered')) {
    return 'Esse usuário já existe. Tente entrar ou escolha outro nome.';
  }
  if (texto.includes('invalid login')) return 'Usuário ou senha incorretos.';
  if (texto.includes('email not confirmed')) {
    return 'Conta criada, mas a confirmação por e-mail está ligada no servidor. Peça para desligá-la.';
  }
  if (texto.includes('rate limit') || texto.includes('too many')) {
    return 'Muitas tentativas seguidas. Espere um pouco e tente de novo.';
  }
  if (texto.includes('fetch') || texto.includes('network')) {
    return 'Sem conexão com o servidor. Confira sua internet.';
  }
  return 'Não foi possível concluir. Tente de novo em instantes.';
}

/** Lê o nome de usuário guardado na conta (ou o começo do e-mail interno). */
export function usuarioDaSessao(sessao) {
  const dono = sessao?.user;
  if (!dono) return null;
  return dono.user_metadata?.usuario ?? dono.email?.split('@')[0] ?? null;
}

// ===== 2. CONTA =====

export async function cadastrar(usuario, senha) {
  const invalido = validarCredenciais(usuario, senha);
  if (invalido) throw new Error(invalido);
  const nome = normalizarUsuario(usuario);
  const { data, error } = await supabase.auth.signUp({
    email: usuarioParaEmail(nome),
    password: senha,
    options: { data: { usuario: nome } },
  });
  if (error) throw new Error(traduzirErro(error));
  // Com "Confirm email" ligado o Supabase cria a conta mas não devolve sessão.
  if (!data.session) throw new Error(traduzirErro({ message: 'email not confirmed' }));
  return usuarioDaSessao(data.session);
}

export async function entrar(usuario, senha) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: usuarioParaEmail(usuario),
    password: senha,
  });
  if (error) throw new Error(traduzirErro(error));
  return usuarioDaSessao(data.session);
}

export async function sair() {
  await supabase.auth.signOut();
}

/** Usuário logado agora (ou null). */
export async function usuarioAtual() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return usuarioDaSessao(data.session);
}

/** Chama "aoMudar(usuario | null)" quando alguém entra ou sai. Devolve a função de parar. */
export function aoMudarUsuario(aoMudar) {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((_evento, sessao) => aoMudar(usuarioDaSessao(sessao)));
  return () => data.subscription.unsubscribe();
}

// ===== 3. PARTIDAS NA NUVEM =====

/**
 * Envia um resultado (forma de logica/partida.js → montarResultado) para o servidor.
 * Devolve 'enviada', 'sem-login' (convidado: nada a fazer) ou lança erro (falha de rede etc.).
 */
export async function enviarPartida(resultado) {
  if (!supabase) return 'sem-login';
  const { data } = await supabase.auth.getSession();
  if (!data.session) return 'sem-login';

  const { error } = await supabase.from('partidas').insert({
    id_local: resultado.id,
    jogador: resultado.jogador,
    dificuldade: resultado.dificuldade,
    venceu: resultado.venceu,
    acertos: resultado.acertos,
    tempo_usado: resultado.tempoUsado,
    tempo_descontado: resultado.tempoDescontado ?? 0,
    jogada_em: resultado.data,
    elementos: resultado.elementos ?? [],
    erros: resultado.erros ?? [],
  });
  // 23505 = a partida já estava lá (reenvio): conta como enviada.
  if (error && error.code !== '23505') throw new Error(error.message);
  return 'enviada';
}

/** Todas as partidas do jogador logado, da mais recente para a mais antiga. */
export async function listarPartidas() {
  const { data, error } = await supabase
    .from('partidas')
    .select('*')
    .order('jogada_em', { ascending: false });
  if (error) throw new Error(traduzirErro(error));
  return data.map((p) => ({
    id: p.id_local,
    jogador: p.jogador,
    acertos: p.acertos,
    tempoUsado: p.tempo_usado,
    dificuldade: p.dificuldade,
    venceu: p.venceu,
    data: p.jogada_em,
    elementos: p.elementos ?? [],
    erros: p.erros ?? [],
    tempoDescontado: p.tempo_descontado ?? 0,
  }));
}

// ===== 4. CONQUISTAS NA NUVEM =====

/** Envia { idDaConquista: dataIso } para o servidor. Repetidas são ignoradas. 'sem-login' para convidado. */
export async function enviarConquistas(mapa) {
  if (!supabase) return 'sem-login';
  const { data } = await supabase.auth.getSession();
  if (!data.session) return 'sem-login';
  const linhas = Object.entries(mapa).map(([id, quando]) => ({ conquista_id: id, desbloqueada_em: quando }));
  if (linhas.length === 0) return 'enviada';
  const { error } = await supabase
    .from('conquistas')
    .upsert(linhas, { onConflict: 'user_id,conquista_id', ignoreDuplicates: true });
  if (error) throw new Error(error.message);
  return 'enviada';
}

/** Conquistas do jogador logado, no mesmo formato do localStorage: { idDaConquista: dataIso }. */
export async function listarConquistas() {
  const { data, error } = await supabase.from('conquistas').select('conquista_id, desbloqueada_em');
  if (error) throw new Error(traduzirErro(error));
  return Object.fromEntries(data.map((c) => [c.conquista_id, c.desbloqueada_em]));
}

// ===== 5. RANKING PÚBLICO =====

/** Top 10 de cada dificuldade de TODOS os jogadores. Não precisa de login. */
export async function listarRankingPublico() {
  if (!supabase) return [];
  const { data, error } = await supabase.from('ranking_publico').select('*');
  if (error) throw new Error(traduzirErro(error));
  return data.map((p) => ({
    id: p.id_local,
    jogador: p.jogador,
    acertos: p.acertos,
    tempoUsado: p.tempo_usado,
    dificuldade: p.dificuldade,
    venceu: p.venceu,
    data: p.jogada_em,
  }));
}
