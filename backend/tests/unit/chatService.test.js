import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("../../src/prisma/cliente.js", () => ({
  default: {
    casoPsicologico: {
      findFirst: vi.fn()
    },
    conversaChat: {
      findUnique: vi.fn(),
      update: vi.fn()
    },
    mensagemChat: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn()
    },
    $transaction: vi.fn(),
    psicologo: {
      findUnique: vi.fn()
    }
  }
}))

const prisma = (await import("../../src/prisma/cliente.js")).default
const {
  ChatError,
  enviarMensagemNaConversa,
  usuarioPodeAcessarConversa
} = await import("../../src/services/chatService.js")

describe("regras de conversa", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    prisma.$transaction.mockImplementation(fn => fn(prisma))
  })

  it("bloqueia paciente quando o caso ainda nao foi aceito", async () => {
    prisma.casoPsicologico.findFirst.mockResolvedValue(null)

    const permitido = await usuarioPodeAcessarConversa(
      { id: 1, tipo: "paciente" },
      { pacienteUsuarioId: 1, psicologoId: 2 }
    )

    expect(permitido).toBe(false)
  })

  it("permite paciente quando existe acompanhamento aceito", async () => {
    prisma.casoPsicologico.findFirst.mockResolvedValue({ id: 10 })

    const permitido = await usuarioPodeAcessarConversa(
      { id: 1, tipo: "paciente" },
      { pacienteUsuarioId: 1, psicologoId: 2 }
    )

    expect(permitido).toBe(true)
  })

  it("nao envia mensagem em conversa sem permissao", async () => {
    prisma.conversaChat.findUnique.mockResolvedValue({
      id: 5,
      pacienteUsuarioId: 1,
      psicologoId: 2
    })
    prisma.casoPsicologico.findFirst.mockResolvedValue(null)

    await expect(enviarMensagemNaConversa({
      conversaId: 5,
      texto: "Oi",
      usuario: { id: 1, tipo: "paciente" }
    })).rejects.toBeInstanceOf(ChatError)
    expect(prisma.mensagemChat.create).not.toHaveBeenCalled()
  })

  it("nega administrador mesmo quando conhece o id da conversa", async () => {
    expect(await usuarioPodeAcessarConversa({ id: 1, tipo: "admin" }, { pacienteUsuarioId: 1, psicologoId: 2 })).toBe(false)
    expect(prisma.casoPsicologico.findFirst).not.toHaveBeenCalled()
  })
  it("reenvio retorna a mesma mensagem sem gravar novamente", async () => {
    prisma.conversaChat.findUnique.mockResolvedValue({ id: 5, pacienteUsuarioId: 1, psicologoId: 2 })
    prisma.casoPsicologico.findFirst.mockResolvedValue({ id: 9 })
    prisma.mensagemChat.findUnique.mockResolvedValue({ id: 11, texto: "Ola" })
    const resultado = await enviarMensagemNaConversa({ conversaId: 5, texto: "Ola", clientId: "idempotencia-123456", usuario: { id: 1, tipo: "paciente" } })
    expect(resultado.mensagem.id).toBe(11)
    expect(resultado.nova).toBe(false)
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })
  it("nao reutiliza identificador para outro conteudo", async () => {
    prisma.conversaChat.findUnique.mockResolvedValue({ id: 5, pacienteUsuarioId: 1, psicologoId: 2 })
    prisma.casoPsicologico.findFirst.mockResolvedValue({ id: 9 })
    prisma.mensagemChat.findUnique.mockResolvedValue({ id: 11, texto: "Original" })
    await expect(enviarMensagemNaConversa({ conversaId: 5, texto: "Diferente", clientId: "idempotencia-123456", usuario: { id: 1, tipo: "paciente" } })).rejects.toMatchObject({ statusCode: 409 })
  })
  it("nega replay de mensagem depois do encerramento do acompanhamento", async () => {
    prisma.conversaChat.findUnique.mockResolvedValue({ id: 5, pacienteUsuarioId: 1, psicologoId: 2 })
    prisma.casoPsicologico.findFirst.mockResolvedValue(null)
    await expect(enviarMensagemNaConversa({ conversaId: 5, texto: "Ola", clientId: "idempotencia-123456", usuario: { id: 1, tipo: "paciente" } })).rejects.toMatchObject({ statusCode: 403 })
    expect(prisma.mensagemChat.findUnique).not.toHaveBeenCalled()
  })
})
