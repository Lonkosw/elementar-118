// UC05 · Validar resposta (HU05).
import { describe, it, expect } from 'vitest';
import {
  normalizar, validarResposta, acharElemento, quandoEnviar, distancia, limiteDeErros,
} from '../src/logica/validarResposta.js';
import { ELEMENTOS } from '../src/dados/elementos.js';

describe('UC05 · normalizar (HU05)', () => {
  it('HU05: ignora acentos, maiúsculas e espaços', () => {
    expect(normalizar('  Hélio ')).toBe('helio');
    expect(normalizar('HÉLIO')).toBe('helio');
    expect(normalizar('h e l i o')).toBe('helio');
  });
});

describe('UC05 · validarResposta (HU05)', () => {
  it('HU05: "helio" sem acento acerta Hélio', () => {
    const r = validarResposta('helio', []);
    expect(r.tipo).toBe('acertou');
    expect(r.elemento.simbolo).toBe('He');
  });

  it('HU05: aceita sinônimos (Azoto, Volfrâmio)', () => {
    expect(validarResposta('Azoto', []).elemento.simbolo).toBe('N');
    expect(validarResposta('volframio', []).elemento.simbolo).toBe('W');
    expect(validarResposta('Wolfrâmio', []).elemento.simbolo).toBe('W');
  });

  it('HU05: resposta já digitada é "repetido"', () => {
    const r = validarResposta('Ouro', [79]);
    expect(r.tipo).toBe('repetido');
    expect(r.elemento.simbolo).toBe('Au');
  });

  it('HU05: um sinônimo de elemento já digitado também é "repetido"', () => {
    expect(validarResposta('azoto', [7]).tipo).toBe('repetido');
  });

  it('HU05: nome que não existe é "inexistente"', () => {
    expect(validarResposta('Vibranium', []).tipo).toBe('inexistente');
    expect(validarResposta('', []).tipo).toBe('inexistente');
  });

  it('HU05: todos os 118 nomes oficiais são reconhecidos, com e sem acento', () => {
    for (const e of ELEMENTOS) {
      expect(validarResposta(e.nome, []).elemento.numero).toBe(e.numero);
      expect(validarResposta(e.nome.toUpperCase(), []).elemento.numero).toBe(e.numero);
      expect(validarResposta(normalizar(e.nome), []).elemento.numero).toBe(e.numero);
    }
  });
});

describe('UC05 · erro de digitação (HU05)', () => {
  it('HU05: a distância conta letra trocada, a mais, a menos e letras vizinhas trocadas de lugar', () => {
    expect(distancia('ouro', 'ouro')).toBe(0);
    expect(distancia('hidrojenio', 'hidrogenio')).toBe(1); // trocada
    expect(distancia('potasio', 'potassio')).toBe(1);      // a menos
    expect(distancia('oxigeinio', 'oxigenio')).toBe(1);    // a mais
    expect(distancia('oxigeino', 'oxigenio')).toBe(1);     // duas letras trocadas de lugar
  });

  it('HU05: nomes curtos não aceitam erro, os médios aceitam 1 letra e só os muito longos 2', () => {
    expect([3, 4, 5, 9, 10, 11, 12, 14].map(limiteDeErros)).toEqual([0, 0, 1, 1, 1, 1, 2, 2]);
  });

  it('HU05: aceita o elemento escrito com um pequeno erro e avisa que foi aproximado', () => {
    expect(acharElemento('Hidrojenio')).toMatchObject({ aproximado: true, elemento: { nome: 'Hidrogênio' } });
    expect(acharElemento('Potasio')).toMatchObject({ aproximado: true, elemento: { nome: 'Potássio' } });
    expect(acharElemento('oxigeino').elemento.nome).toBe('Oxigênio');
    expect(validarResposta('Hidrojenio', [])).toMatchObject({ tipo: 'acertou', aproximado: true });
    expect(validarResposta('Hidrogenio', []).aproximado).toBe(false); // sem acento não é "erro"
  });

  it('HU05: o que não é elemento continua errado, mesmo parecido (fuligem, nitrato, carbonato, cloreto)', () => {
    for (const palavra of ['fuligem', 'nitrato', 'carbonato', 'cloreto', 'sulfato', 'oxido', 'ferrugem', 'xyz']) {
      expect(validarResposta(palavra, []).tipo).toBe('inexistente');
    }
  });

  it('HU05: nome de 4 letras com erro não vira elemento (Boro e Ouro exigem a grafia certa)', () => {
    for (const palavra of ['Bor', 'Ouroo', 'Ourp']) {
      expect(validarResposta(palavra, []).tipo).toBe('inexistente');
    }
  });

  it('HU05: se o erro serve para dois elementos diferentes, não adivinha', () => {
    // "Cezio" fica a 1 letra de Césio e de... só Césio; já "Sodio"/"Rodio" são nomes exatos.
    expect(acharElemento('Rodio').elemento.nome).toBe('Ródio');
    expect(acharElemento('Sodio').elemento.nome).toBe('Sódio');
    // "Xodio" está a 1 letra de Sódio e de Ródio: ambíguo
    expect(acharElemento('Xodio')).toBeNull();
  });

  it('HU05: erro de digitação num elemento que já está na tabela é "repetido"', () => {
    expect(validarResposta('Hidrojenio', [1])).toMatchObject({ tipo: 'repetido', aproximado: true });
  });
});

describe('UC05 · envio automático sem apertar Enter (HU05)', () => {
  it('HU05: nome certo e completo envia na hora, com ou sem acento', () => {
    expect(quandoEnviar('Ouro')).toBe('agora');
    expect(quandoEnviar('hidrogenio')).toBe('agora');
    expect(quandoEnviar('  HÉLIO ')).toBe('agora');
    expect(quandoEnviar('Azoto')).toBe('agora'); // sinônimo
  });

  it('HU05: nome com erro de digitação espera o jogador parar de digitar', () => {
    expect(quandoEnviar('Hidrojenio')).toBe('depois');
    expect(quandoEnviar('Potasio')).toBe('depois');
  });

  it('HU05: no meio da palavra não envia (o jogador ainda está digitando)', () => {
    for (const parcial of ['Hidrogeni', 'Alumin', 'Magnesi', 'Hid', 'O']) {
      expect(quandoEnviar(parcial)).toBeNull();
    }
  });

  it('HU05: o que não é elemento nunca envia sozinho (só com Enter, e aí desconta o tempo)', () => {
    for (const palavra of ['Fuligem', 'Nitrato', 'abc', '']) expect(quandoEnviar(palavra)).toBeNull();
  });

  it('HU05: nenhum nome de elemento é começo de outro, então enviar na hora nunca corta uma palavra', () => {
    const nomes = ELEMENTOS.flatMap((e) => [e.nome, ...e.sinonimos]).map(normalizar);
    for (const nome of nomes) {
      expect(nomes.filter((outro) => outro !== nome && outro.startsWith(nome))).toEqual([]);
    }
  });
});

describe('Elemento 117 · Tenesso', () => {
  it('HU05: o nome em português é Tenesso, sem sinônimos', () => {
    expect(ELEMENTOS[116].nome).toBe('Tenesso');
    expect(ELEMENTOS[116].sinonimos).toEqual([]);
    expect(validarResposta('Tenesso', []).tipo).toBe('acertou');
    expect(validarResposta('tenesso', []).elemento.numero).toBe(117);
  });

  it('HU05: o nome em inglês (Tennessine) e as grafias antigas (Tenessino, Tennessino) não valem', () => {
    for (const palavra of ['Tennessine', 'tennessine', 'Tenessine', 'Tenessino', 'Tennessino']) {
      expect(validarResposta(palavra, []).tipo).toBe('inexistente');
    }
  });

  it('HU05: Tenesso é enviado sozinho, sem Enter', () => {
    expect(quandoEnviar('Tenesso')).toBe('agora');
    expect(quandoEnviar('Tennessine')).toBeNull();
  });
});

