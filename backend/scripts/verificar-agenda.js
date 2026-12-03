// Explicit opt-in smoke check: creates isolated fixtures and removes only those fixtures.
import "dotenv/config"
import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import request from "supertest"
import jwt from "jsonwebtoken"
import prisma from "../src/prisma/cliente.js"
import app from "../src/app.js"

if (process.env.VERIFICAR_AGENDA !== "1") throw new Error("Execute com VERIFICAR_AGENDA=1 para testar no banco local.")
const ids = []
let perfil
const sufixo = randomUUID()
const auth = id => `Bearer ${jwt.sign({ id, tipo: "paciente" }, process.env.JWT_SECRET)}`
try {
  await prisma.agendamento.count()
  for (const tipo of ["psicologo", "paciente", "paciente"]) {
    const usuario = await prisma.usuario.create({ data: { nome: "Teste temporario de agenda", email: `${ids.length}-${sufixo}@example.invalid`, senha: "conta-sem-login", tipo } })
    ids.push(usuario.id)
  }
  perfil = await prisma.psicologo.create({ data: { usuarioId: ids[0], especialidade: "Teste", experiencia: 1 } })
  for (const id of ids.slice(1)) await prisma.casoPsicologico.create({ data: {
    pacienteUsuarioId: id, psicologoId: perfil.id, titulo: "Teste temporario", descricao: "Teste automatizado de agenda", urgencia: "Media", status: "aceito"
  } })
  const dia = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)
  const body = { psicologoId: perfil.id, dia, horario: "09:00" }
  const respostas = await Promise.all(ids.slice(1).map(id => request(app).post("/auth/consultas").set("Authorization", auth(id)).send(body)))
  assert.deepEqual(respostas.map(r => r.status).sort(), [201, 409])
  const indice = respostas.findIndex(r => r.status === 201)
  const consulta = respostas[indice].body
  const dono = ids[indice + 1]
  const outro = ids[indice === 0 ? 2 : 1]
  const calendario = await request(app).get(`/auth/consultas/${consulta.id}/calendario`).set("Authorization", auth(dono))
  assert.equal(calendario.status, 200)
  assert.ok(calendario.text.includes("TRIGGER:-PT30M"))
  assert.equal((await request(app).get(`/auth/consultas/${consulta.id}/calendario`).set("Authorization", auth(outro))).status, 403)
  const lista = await request(app).get("/auth/consultas").set("Authorization", auth(dono))
  assert.equal(lista.body.length, 1)
  assert.equal((await request(app).put(`/auth/consultas/${consulta.id}/cancelar`).set("Authorization", auth(dono))).status, 200)
  assert.equal((await request(app).post("/auth/consultas").set("Authorization", auth(outro)).send(body)).status, 201)
  console.log("MySQL: reserva concorrente, isolamento, calendario, cancelamento e nova reserva verificados.")
} finally {
  if (perfil) {
    await prisma.agendamento.deleteMany({ where: { psicologoId: perfil.id } })
    await prisma.casoPsicologico.deleteMany({ where: { psicologoId: perfil.id } })
    await prisma.psicologo.delete({ where: { id: perfil.id } })
  }
  await prisma.usuario.deleteMany({ where: { id: { in: ids } } })
  await prisma.$disconnect()
}
