import { beforeEach, describe, expect, it, vi } from "vitest"
import request from "supertest"
import jwt from "jsonwebtoken"
vi.mock("../../src/prisma/cliente.js", () => ({ default: {
  agendamento: { findUnique: vi.fn(), updateMany: vi.fn(), findMany: vi.fn() },
  casoPsicologico: { count: vi.fn() }
} }))
const prisma = (await import("../../src/prisma/cliente.js")).default
const app = (await import("../../src/app.js")).default
const auth = (tipo = "psicologo", id = 20) => `Bearer ${jwt.sign({id,tipo},process.env.JWT_SECRET)}`
const dados = {status:"realizado",statusAnterior:"agendado"}
const registrar = (body = dados, tipo = "psicologo", id = 20) => request(app).put("/auth/consultas/7/resultado").set("Authorization",auth(tipo,id)).send(body)
describe("resultados e indicadores protegidos", () => {
  beforeEach(() => {
    vi.resetAllMocks(); process.env.JWT_SECRET="segredo-teste-resultados"
    prisma.agendamento.findUnique.mockResolvedValue({id:7, status:"agendado", pacienteUsuarioId:1, psicologo:{usuarioId:20}, data:new Date(Date.now()-7200000)})
    prisma.agendamento.updateMany.mockResolvedValue({count:1})
    prisma.agendamento.findMany.mockResolvedValue([])
    prisma.casoPsicologico.count.mockResolvedValue(2)
  })
  it.each(["paciente","admin"])("nao permite que %s registre resultado", async tipo => {
    expect((await registrar(dados,tipo,1)).status).toBe(403)
    expect(prisma.agendamento.updateMany).not.toHaveBeenCalled()
  })
  it("nega resultado por outro profissional", async () => { expect((await registrar(dados,"psicologo",99)).status).toBe(403) })
  it("impede registro antes de terminar a consulta", async () => {
    prisma.agendamento.findUnique.mockResolvedValue({id:7,status:"agendado",psicologo:{usuarioId:20},data:new Date()})
    expect((await registrar()).status).toBe(400)
  })
  it("impede resultado para consulta cancelada", async () => {
    prisma.agendamento.findUnique.mockResolvedValue({id:7,status:"cancelado",psicologo:{usuarioId:20},data:new Date(Date.now()-7200000)})
    expect((await registrar()).status).toBe(409)
  })
  it("grava resultado com controle de concorrencia", async () => {
    expect((await registrar()).status).toBe(200)
    expect(prisma.agendamento.updateMany).toHaveBeenCalledWith({where:{id:7,status:"agendado",psicologo:{usuarioId:20}},data:{status:"realizado"}})
  })
  it("permite corrigir uma falta sem sobrescrever outra alteracao simultanea", async () => {
    expect((await registrar({status:"realizado",statusAnterior:"falta"})).status).toBe(200)
    prisma.agendamento.updateMany.mockResolvedValue({count:0})
    expect((await registrar()).status).toBe(409)
  })
  it("rejeita estado desconhecido", async () => { expect((await registrar({status:"atendido",statusAnterior:"agendado"})).status).toBe(400) })
  it("nao fornece indicadores a pacientes", async () => {
    expect((await request(app).get("/auth/indicadores?inicio=2026-10-01&fim=2026-10-02").set("Authorization",auth("paciente",1))).status).toBe(403)
  })
  it("limita dados ao psicologo e retorna apenas totais", async () => {
    const r = await request(app).get("/auth/indicadores?inicio=2026-10-01&fim=2026-10-02").set("Authorization",auth())
    expect(r.status).toBe(200)
    expect(r.body).toMatchObject({total:0,comparecimento:null,casosPendentes:2})
    expect(prisma.agendamento.findMany.mock.calls[0][0]).toMatchObject({where:{psicologo:{usuarioId:20}},select:{data:true,status:true}})
    expect(prisma.casoPsicologico.count).toHaveBeenCalledWith({where:{psicologo:{usuarioId:20},status:"pendente"}})
  })
  it("permite visao agregada da plataforma ao administrador", async () => {
    const r = await request(app).get("/auth/indicadores?inicio=2026-10-01&fim=2026-10-02").set("Authorization",auth("admin"))
    expect(r.body.escopo).toBe("plataforma")
    expect(prisma.agendamento.findMany.mock.calls[0][0].where.psicologo).toBeUndefined()
  })
  it("rejeita datas invalidas antes de consultar o banco", async () => {
    expect((await request(app).get("/auth/indicadores?inicio=2026-02-30&fim=2026-03-01").set("Authorization",auth())).status).toBe(400)
    expect(prisma.agendamento.findMany).not.toHaveBeenCalled()
  })
})
