import { beforeEach, describe, expect, it, vi } from "vitest"
vi.mock("web-push", () => ({ default: { setVapidDetails: vi.fn(), sendNotification: vi.fn() } }))
vi.mock("../../src/prisma/cliente.js", () => ({ default: {
  mensagemChat: { findMany: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
  casoPsicologico: { findFirst: vi.fn() },
  agendamento: { findMany: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
  inscricaoPush: { findMany: vi.fn(), deleteMany: vi.fn() }
} }))
const prisma = (await import("../../src/prisma/cliente.js")).default
const webpush = (await import("web-push")).default
const { inscricaoValida, processarLembretes, processarAvisosChat } = await import("../../src/services/pushService.js")
const agora = new Date("2026-10-26T12:40:00Z")
describe("notificacoes de consultas", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    process.env.VAPID_PUBLIC_KEY = "teste"
    process.env.VAPID_PRIVATE_KEY = "teste"
    process.env.VAPID_SUBJECT = "https://localhost"
    prisma.inscricaoPush.findMany.mockResolvedValue([{ id: 1, endpoint: "https://fcm.googleapis.com/teste", p256dh: "chave", auth: "auth" }])
    prisma.agendamento.findUnique.mockResolvedValue({ status: "agendado" })
    prisma.agendamento.update.mockResolvedValue({})
    webpush.sendNotification.mockResolvedValue({})
  })
  it("rejeita destinos arbitrarios e chaves invalidas", () => {
    const keys = { p256dh: "a".repeat(87), auth: "a".repeat(22) }
    expect(inscricaoValida({ endpoint: "https://fcm.googleapis.com/send/test", keys })).toBe(true)
    for (const endpoint of ["http://localhost/", "https://127.0.0.1/", "https://fcm.googleapis.com.evil.test/", "https://fcm.googleapis.com:8080/"]) {
      expect(inscricaoValida({ endpoint, keys })).toBe(false)
    }
  })
  it("envia lembrete atrasado dentro da janela e persiste envio", async () => {
    prisma.agendamento.findMany.mockResolvedValue([{ id: 9, pacienteUsuarioId: 1, data: new Date("2026-10-26T13:00:00Z") }])
    await processarLembretes(agora)
    expect(JSON.parse(webpush.sendNotification.mock.calls[0][1]).title).toBe("Lembrete de consulta")
    expect(prisma.agendamento.update).toHaveBeenCalledWith({ where: { id: 9 }, data: { confirmacaoEnviada: true, lembreteEnviado: true } })
  })
  it("nao envia consulta cancelada durante o processamento", async () => {
    prisma.agendamento.findMany.mockResolvedValue([{ id: 9 }])
    prisma.agendamento.findUnique.mockResolvedValue({ status: "cancelado" })
    await processarLembretes(agora)
    expect(webpush.sendNotification).not.toHaveBeenCalled()
  })
  it("remove inscricoes expiradas", async () => {
    prisma.agendamento.findMany.mockResolvedValue([{ id: 9, pacienteUsuarioId: 1, data: new Date("2026-10-26T13:00:00Z") }])
    webpush.sendNotification.mockRejectedValue({ statusCode: 410 })
    await processarLembretes(agora)
    expect(prisma.inscricaoPush.deleteMany).toHaveBeenCalledWith({ where: { id: 1 } })
  })
  it("mantem lembrete pendente quando o provedor falha", async () => {
    prisma.agendamento.findMany.mockResolvedValue([{ id: 9, pacienteUsuarioId: 1, data: new Date("2026-10-26T13:00:00Z") }])
    webpush.sendNotification.mockRejectedValue({ statusCode: 503 })
    await processarLembretes(agora)
    expect(prisma.agendamento.update).not.toHaveBeenCalled()
  })
  it("envia aviso generico apenas ao destinatario sem expor o texto", async () => {
    prisma.mensagemChat.findMany.mockResolvedValue([{ id: 10, autorUsuarioId: 1, texto: "conteudo privado", conversa: { id: 3, pacienteUsuarioId: 1, psicologoId: 8, psicologo: { usuarioId: 2 } } }])
    prisma.mensagemChat.findUnique.mockResolvedValue({ lidaEm: null, pushEnviado: false })
    prisma.casoPsicologico.findFirst.mockResolvedValue({ id: 5 })
    await processarAvisosChat(agora)
    expect(prisma.inscricaoPush.findMany).toHaveBeenCalledWith({ where: { usuarioId: 2 } })
    const payload = webpush.sendNotification.mock.calls[0][1]
    expect(payload).not.toContain("conteudo privado")
    expect(JSON.parse(payload).url).toBe("/chat/conversa/3")
    expect(prisma.mensagemChat.update).toHaveBeenCalledWith({ where: { id: 10 }, data: { pushEnviado: true } })
  })
  it("nao notifica mensagem lida enquanto o worker aguardava", async () => {
    prisma.mensagemChat.findMany.mockResolvedValue([{ id: 10 }])
    prisma.mensagemChat.findUnique.mockResolvedValue({ lidaEm: agora, pushEnviado: true })
    await processarAvisosChat(agora)
    expect(webpush.sendNotification).not.toHaveBeenCalled()
  })
})
