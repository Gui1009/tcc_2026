import { describe, expect, it } from "vitest"
import jwt from "jsonwebtoken"
import { autenticar, exigirAdmin } from "../../src/middlewares/authToken.js"

function criarResposta() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code
      return this
    },
    json(payload) {
      this.body = payload
      return this
    }
  }

  return res
}

describe("middleware autenticar", () => {
  it("bloqueia requisicao sem token", () => {
    const req = { headers: {} }
    const res = criarResposta()
    let chamouNext = false

    autenticar(req, res, () => {
      chamouNext = true
    })

    expect(res.statusCode).toBe(401)
    expect(res.body.mensagem).toBe("Token nao informado.")
    expect(chamouNext).toBe(false)
  })

  it("libera requisicao com token valido", () => {
    process.env.JWT_SECRET = "segredo_teste"
    const token = jwt.sign({ id: 1, tipo: "admin" }, process.env.JWT_SECRET)
    const req = {
      headers: {
        authorization: `Bearer ${token}`
      }
    }
    const res = criarResposta()
    let chamouNext = false

    autenticar(req, res, () => {
      chamouNext = true
    })

    expect(req.usuario.id).toBe(1)
    expect(req.usuario.tipo).toBe("admin")
    expect(chamouNext).toBe(true)
  })
})

describe("middleware exigirAdmin", () => {
  it("bloqueia usuario que nao e admin", () => {
    const req = { usuario: { id: 2, tipo: "paciente" } }
    const res = criarResposta()
    let chamouNext = false

    exigirAdmin(req, res, () => {
      chamouNext = true
    })

    expect(res.statusCode).toBe(403)
    expect(res.body.mensagem).toBe("Acesso permitido apenas para administradores.")
    expect(chamouNext).toBe(false)
  })
})
