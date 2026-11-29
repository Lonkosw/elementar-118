/**
 * TELA · Entrar ou criar conta (janela sobre o menu).
 *
 * Usuário e senha. Quem não entra continua jogando como convidado, só que o histórico
 * e o relatório geral ficam disponíveis apenas para quem tem conta.
 *
 * Props: aoConcluir(usuario), aoFechar
 */
import { useState } from 'react';
import Modal from '../componentes/Modal.jsx';
import Botao from '../componentes/Botao.jsx';
import { IconeEnter } from '../componentes/Icones.jsx';
import { cadastrar, entrar, validarCredenciais } from '../servidor/api.js';
import './Conta.css';

export default function Conta({ aoConcluir, aoFechar }) {
  const [modo, setModo] = useState('entrar'); // 'entrar' | 'criar'
  const [usuario, setUsuario] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  const criando = modo === 'criar';

  function trocarModo(novo) {
    setModo(novo);
    setErro('');
  }

  async function enviar(evento) {
    evento.preventDefault();
    if (enviando) return;
    // Ao entrar só confere se há algo digitado; as regras de formato valem ao criar a conta.
    const invalido = criando ? validarCredenciais(usuario, senha) : (!usuario.trim() || !senha ? 'Digite usuário e senha.' : null);
    if (invalido) {
      setErro(invalido);
      return;
    }
    setErro('');
    setEnviando(true);
    try {
      const nome = criando ? await cadastrar(usuario, senha) : await entrar(usuario, senha);
      aoConcluir(nome);
    } catch (falha) {
      setErro(falha.message);
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={criando ? 'Criar conta' : 'Entrar'} aoFechar={aoFechar}>
      <form className="conta-form" onSubmit={enviar} noValidate>
        <div className="segmento conta-modos" role="tablist" aria-label="Entrar ou criar conta">
          <button type="button" role="tab" aria-selected={!criando} className={!criando ? 'sel' : ''} onClick={() => trocarModo('entrar')}>
            Entrar
          </button>
          <button type="button" role="tab" aria-selected={criando} className={criando ? 'sel' : ''} onClick={() => trocarModo('criar')}>
            Criar conta
          </button>
        </div>

        <label htmlFor="conta-usuario">Usuário</label>
        <input
          id="conta-usuario"
          value={usuario}
          onChange={(e) => setUsuario(e.target.value)}
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={20}
          autoFocus
        />

        <label htmlFor="conta-senha">Senha</label>
        <input
          id="conta-senha"
          type="password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          autoComplete={criando ? 'new-password' : 'current-password'}
        />

        {criando && <p className="conta-dica">Usuário de 3 a 20 caracteres (letras sem acento, números, ponto, hífen ou sublinhado). Senha com pelo menos 6.</p>}
        {erro && <p className="conta-erro" role="alert">{erro}</p>}

        <div className="modal-acoes">
          <Botao variante="fantasma" onClick={aoFechar}>Agora não</Botao>
          <Botao type="submit" variante="primario" icone={IconeEnter} disabled={enviando}>
            {enviando ? 'Aguarde...' : criando ? 'Criar conta' : 'Entrar'}
          </Botao>
        </div>
      </form>
    </Modal>
  );
}
