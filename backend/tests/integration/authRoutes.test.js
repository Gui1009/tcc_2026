import { describe, expect, it } from "vitest"
import request from "supertest"
import app from "../../src/app.js"

describe("rotas de autenticacao", () => {
  it("retorna erro ao tentar cadastrar sem preencher campos", async () => {
    const response = await request(app)
      .post("/auth/cadastro")
      .send({})

    expect(response.status).toBe(400)
    expect(response.body.mensagem).toBe("Preencha todos os campos.")
  })

  it("retorna erro ao tentar logar sem email e senha", async () => {
    const response = await request(app)
      .post("/auth/login")
      .send({})

    expect(response.status).toBe(400)
    expect(response.body.mensagem).toBe("Informe e-mail e senha.")
  })
})

describe("rotas protegidas", () => {
  it("bloqueia listagem de usuarios sem token", async () => {
    const response = await request(app).get("/auth/usuarios")

    expect(response.status).toBe(401)
    expect(response.body.mensagem).toBe("Token nao informado.")
  })

  it("bloqueia listagem de chats sem token", async () => {
    const response = await request(app).get("/auth/chats")

    expect(response.status).toBe(401)
    expect(response.body.mensagem).toBe("Token nao informado.")
  })
})
