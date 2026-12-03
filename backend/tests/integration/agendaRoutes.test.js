import { beforeEach, describe, expect, it, vi } from "vitest"
import request from "supertest"
import jwt from "jsonwebtoken"

vi.mock("../../src/prisma/cliente.js", () => ({ default: {
  $transaction: vi.fn(),
  $queryRaw: vi.fn(),
  agenda: { findUnique: vi.fn() },
  casoPsicologico: { findFirst: vi.fn() },
  agendamento: { create: vi.fn(), findMany: vi.fn(), findUnique: vi.fn(), update: vi.fn() }
} }))
const prisma = (await import("../../src/prisma/cliente.js")).default
const app = (await import("../../src/app.js")).default
const paciente = { id: 1, tipo: "paciente" }
const token = (usuario = paciente) => `Bearer ${jwt.sign(usuario, process.env.JWT_SECRET)}`
const amanha = () => new Date(Date.now() + 86400000).toISOString().slice(0, 10)

describe("agenda protegida", () => {
  beforeEach(() => {
    vi.resetAllMocks(); process.env.JWT_SECRET = "segredo-apenas-para-testes"
    prisma.$transaction.mockImplementation(fn => fn(prisma))
    prisma.agenda.findUnique.mockResolvedValue(null)
  })
  it("exige autenticacao", async () => {
    expect((await request(app).get("/auth/consultas")).status).toBe(401)
  })
  it("bloqueia reserva sem acompanhamento aceito", async () => {
    prisma.casoPsicologico.findFirst.mockResolvedValue(null)
    const response = await request(app).post("/auth/consultas").set("Authorization", token()).send({ psicologoId: 2, dia: amanha(), horario: "09:00" })
    expect(response.status).toBe(403)
    expect(prisma.agendamento.create).not.toHaveBeenCalled()
  })
  it("salva reserva ligada ao usuario autenticado e protege ambos os horarios", async () => {
    prisma.casoPsicologico.findFirst.mockResolvedValue({ id: 3 })
    prisma.agendamento.create.mockResolvedValue({ id: 10 })
    const response = await request(app).post("/auth/consultas").set("Authorization", token()).send({ pacienteUsuarioId: 999, psicologoId: 2, dia: amanha(), horario: "09:00" })
    expect(response.status).toBe(201)
    expect(prisma.agendamento.create.mock.calls[0][0].data).toMatchObject({ pacienteUsuarioId: 1, slotPaciente: expect.stringMatching(/^1:/), slotPsicologo: expect.stringMatching(/^2:/) })
  })
  it("retorna conflito quando outra reserva vence a concorrencia", async () => {
    prisma.casoPsicologico.findFirst.mockResolvedValue({ id: 3 })
    prisma.agendamento.create.mockRejectedValue({ code: "P2002" })
    expect((await request(app).post("/auth/consultas").set("Authorization", token()).send({ psicologoId: 2, dia: amanha(), horario: "09:00" })).status).toBe(409)
  })
  it("nao permite baixar ou cancelar a consulta de outro paciente", async () => {
    prisma.agendamento.findUnique.mockResolvedValue({ id: 7, pacienteUsuarioId: 99, psicologo: { usuarioId: 20 } })
    expect((await request(app).get("/auth/consultas/7/calendario").set("Authorization", token())).status).toBe(403)
    expect((await request(app).put("/auth/consultas/7/cancelar").set("Authorization", token())).status).toBe(403)
    expect(prisma.agendamento.update).not.toHaveBeenCalled()
  })
  it("libera os horarios ao cancelar consulta futura", async () => {
    prisma.agendamento.findUnique.mockResolvedValue({ id: 7, pacienteUsuarioId: 1, psicologo: { usuarioId: 20 }, data: new Date(Date.now() + 86400000) })
    prisma.agendamento.update.mockResolvedValue({})
    expect((await request(app).put("/auth/consultas/7/cancelar").set("Authorization", token())).status).toBe(200)
    expect(prisma.agendamento.update).toHaveBeenCalledWith({ where: { id: 7 }, data: { status: "cancelado", slotPaciente: null, slotPsicologo: null } })
  })
  it("limita as consultas ao perfil profissional autenticado", async () => {
    prisma.agendamento.findMany.mockResolvedValue([])
    await request(app).get("/auth/consultas").set("Authorization", token({ id: 20, tipo: "psicologo" }))
    expect(prisma.agendamento.findMany.mock.calls[0][0].where).toEqual({ psicologo: { usuarioId: 20 } })
  })
})
