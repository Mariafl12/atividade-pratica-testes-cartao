// ==========================================
// IDENTIFICAÇÃO DO GRUPO
// ==========================================

// Informe o número do grupo:
const grupo = "GRUPO 07";

// Informe os nomes completos dos integrantes:
const integrantes = [
  "Rodrigo Lima Diôgo",
  "Júlio César Batista da Silva",
  "Francisco Robson Paulino Cruz",
  "Maria da Conceição Freitas Lopes",
  "Lucas do Nascimento Souza"
];

console.log(`Executando testes do ${grupo}`);
console.log(`Integrantes: ${integrantes.join(", ")}`);

// ==========================================
// TESTES AUTOMATIZADOS
// ==========================================
// importa a função que vou testar
const { solicitarCartao } = require("../src/solicitaCartao");

// importa a função que vai virar mock
const { consultarInadimplencia } = require("../src/consultaCliente");

// troca a consulta real por um mock
jest.mock("../src/consultaCliente");

// CPF de teste
const CPF = "12345678900";

describe("solicitarCartao", () => {
  // roda antes de cada teste
  beforeEach(() => {
    // limpa as chamadas do mock
    jest.clearAllMocks();
    // por padrão o cliente não é inadimplente
    consultarInadimplencia.mockReturnValue(false);
  });

  // A. validação da idade
  describe("Validação da idade", () => {
    test("lança exceção para idade menor que 18", () => {
      // espera que dê erro com idade 17
      expect(() => solicitarCartao("Ana", 17, CPF, 3000)).toThrow(
        "Idade inválida"
      );
    });

    test("lança exceção para idade não inteira", () => {
      // espera que dê erro com idade 18.5
      expect(() => solicitarCartao("Ana", 18.5, CPF, 3000)).toThrow(
        "Idade inválida"
      );
    });

    test("não consulta inadimplência quando a idade é inválida", () => {
      // dá erro por causa da idade
      expect(() => solicitarCartao("Ana", 17, CPF, 3000)).toThrow();
      // a consulta não pode ter sido chamada
      expect(consultarInadimplencia).not.toHaveBeenCalled();
    });

    test("idade igual a 18 prossegue para a análise", () => {
      const resultado = solicitarCartao("Ana", 18, CPF, 3000);

      // a consulta foi chamada 1 vez, então seguiu a análise
      expect(consultarInadimplencia).toHaveBeenCalledTimes(1);
      // renda 3000 é cartão Padrão
      expect(resultado.modalidade).toBe("Padrão");
    });
  });

  // B. consulta de inadimplência
  describe("Consulta de inadimplência", () => {
    test("nega a solicitação de cliente inadimplente", () => {
      // faz o mock dizer que é inadimplente
      consultarInadimplencia.mockReturnValue(true);

      const resultado = solicitarCartao("Ana", 30, CPF, 3000);

      // confere que foi negado
      expect(resultado.modalidade).toBe("Não aprovado");
      expect(resultado.limite).toBe(0);
      expect(resultado.motivo).toBe("Cliente possui inadimplência");
    });

    test("encaminha o CPF para a função de consulta", () => {
      solicitarCartao("Ana", 30, CPF, 3000);

      // confere se o CPF foi enviado para a consulta
      expect(consultarInadimplencia).toHaveBeenCalledWith(CPF);
    });

    test("inadimplência impede Premium mesmo com renda alta", () => {
      consultarInadimplencia.mockReturnValue(true);

      // renda alta, mas o cliente é inadimplente
      const resultado = solicitarCartao("Ana", 30, CPF, 8000);

      // mesmo assim é negado
      expect(resultado.modalidade).toBe("Não aprovado");
      expect(resultado.limite).toBe(0);
    });
  });

  // C. análise da renda
  describe("Análise da renda", () => {
    test("reprova cliente adimplente com renda abaixo de 1500", () => {
      // 1499.99 é logo abaixo do mínimo
      const resultado = solicitarCartao("Ana", 30, CPF, 1499.99);

      expect(resultado.modalidade).toBe("Não aprovado");
      expect(resultado.limite).toBe(0);
      expect(resultado.motivo).toBe("Renda insuficiente");
    });

    test("aprova Padrão com renda exatamente igual a 1500", () => {
      // 1500 é o mínimo do Padrão
      const resultado = solicitarCartao("Ana", 30, CPF, 1500);

      expect(resultado.modalidade).toBe("Padrão");
      expect(resultado.limite).toBe(1500);
      expect(resultado.motivo).toBe("Solicitação aprovada");
    });

    test("aprova Padrão com renda de 4999,99", () => {
      // 4999.99 é o máximo do Padrão
      const resultado = solicitarCartao("Ana", 30, CPF, 4999.99);

      expect(resultado.modalidade).toBe("Padrão");
      expect(resultado.limite).toBe(1500);
    });

    test("aprova Premium com renda exatamente igual a 5000", () => {
      // 5000 é o mínimo do Premium
      const resultado = solicitarCartao("Ana", 30, CPF, 5000);

      expect(resultado.modalidade).toBe("Premium");
      expect(resultado.limite).toBe(10000);
      expect(resultado.motivo).toBe("Solicitação aprovada");
    });

    test("aprova Premium com renda superior a 5000", () => {
      // 9000 é maior que 5000
      const resultado = solicitarCartao("Ana", 30, CPF, 9000);

      expect(resultado.modalidade).toBe("Premium");
      expect(resultado.limite).toBe(10000);
    });
  });

  // D. retorno da função
  describe("Retorno da função", () => {
    test("retorna objeto com nome, modalidade, limite e motivo", () => {
      const resultado = solicitarCartao("Ana", 30, CPF, 3000);

      // confere se os 4 campos existem
      expect(resultado).toHaveProperty("nome");
      expect(resultado).toHaveProperty("modalidade");
      expect(resultado).toHaveProperty("limite");
      expect(resultado).toHaveProperty("motivo");
    });

    test("remove espaços em branco do início e do fim do nome", () => {
      // nome com espaços sobrando
      const resultado = solicitarCartao("  Ana Silva  ", 30, CPF, 3000);

      // o nome volta sem os espaços
      expect(resultado.nome).toBe("Ana Silva");
    });
  });
});
