import "dotenv/config"
import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import http from "node:http"
import { once } from "node:events"
import request from "supertest"
import jwt from "jsonwebtoken"
import { WebSocket } from "ws"
import prisma from "../src/prisma/cliente.js"
import app from "../src/app.js"
import { initChatWebSocket } from "../src/websocket/chatSocket.js"
import { gradePadrao } from "../src/services/agendaService.js"

if (process.env.VERIFICAR_CHAT !== "1") throw new Error("Execute com VERIFICAR_CHAT=1 para testar no banco local.")
const ids = []
const sockets = []
let perfil
let conversa
const sufixo = randomUUID()
const server = http.createServer(app)
const wss = initChatWebSocket(server)
const token = (id, tipo, duracao = "1h") => jwt.sign({ id, tipo }, process.env.JWT_SECRET, { expiresIn: duracao })
const auth = (id, tipo = "paciente") => `Bearer ${token(id, tipo)}`
function aguardar(ws, tipo) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { ws.off("message", handler); reject(new Error(`Timeout: ${tipo}`)) }, 5000)
    function handler(raw) { const data = JSON.parse(raw); if (data.tipo === tipo) { clearTimeout(timer); ws.off("message", handler); resolve(data) } }
    ws.on("message", handler)
  })
}
async function conectar(id, tipo, assinar = true) {
  const ws = new WebSocket(`ws://127.0.0.1:${server.address().port}/ws`)
  sockets.push(ws)
  await once(ws, "open")
  const autenticado = aguardar(ws, "autenticado")
  ws.send(JSON.stringify({ tipo: "autenticar", token: token(id, tipo) }))
  await autenticado
  if (assinar) {
    const conectado = aguardar(ws, "conectado")
    ws.send(JSON.stringify({ tipo: "assinar", conversaId: conversa.id }))
    await conectado
  }
  return ws
}
try {
  await prisma.mensagemChat.count({ where: { clientId: "preflight" } })
  server.listen(0, "127.0.0.1")
  await once(server, "listening")
  for (const tipo of ["psicologo", "paciente", "paciente", "admin"]) {
    const u = await prisma.usuario.create({ data: { nome: "Teste temporario chat", email: `${ids.length}-${sufixo}@example.invalid`, senha: "conta-sem-login", tipo } })
    ids.push(u.id)
  }
  perfil = await prisma.psicologo.create({ data: { usuarioId: ids[0], especialidade: "Teste", experiencia: 1 } })
  await prisma.casoPsicologico.create({ data: { pacienteUsuarioId: ids[1], psicologoId: perfil.id, titulo: "Teste", descricao: "Teste de integracao", urgencia: "Media", status: "aceito" } })
  const aberta = await request(app).get(`/auth/chats/psicologo/${perfil.id}`).set("Authorization", auth(ids[1]))
  assert.equal(aberta.status, 200)
  conversa = aberta.body
  for (const [id, tipo] of [[ids[2], "paciente"], [ids[3], "admin"]]) {
    for (const path of [`/auth/chats/conversa/${conversa.id}`, `/auth/chats/conversa/${conversa.id}/mensagens`]) assert.equal((await request(app).get(path).set("Authorization", auth(id, tipo))).status, 403)
    assert.equal((await request(app).post(`/auth/chats/conversa/${conversa.id}/mensagens`).set("Authorization", auth(id, tipo)).send({ texto: "Nao permitido", clientId: randomUUID() })).status, 403)
  }
  assert.equal((await request(app).get('/auth/chats').set('Authorization', auth(ids[3], 'admin'))).status, 403)
  const ws = await conectar(ids[0], "psicologo")
  const aviso = aguardar(ws, "mensagem_nova")
  const body = { texto: "Primeira mensagem\nSegunda linha", clientId: randomUUID() }
  const enviar = dados => request(app).post(`/auth/chats/conversa/${conversa.id}/mensagens`).set("Authorization", auth(ids[1])).send(dados)
  const respostas = await Promise.all([enviar(body), enviar(body)])
  assert.deepEqual(respostas.map(r => r.status).sort(), [200,201])
  assert.equal(respostas[0].body.mensagem.id, respostas[1].body.mensagem.id)
  assert.equal(await prisma.mensagemChat.count({ where: { conversaId: conversa.id } }), 1)
  const evento = await aviso
  assert.deepEqual(Object.keys(evento).sort(), ["conversaId", "tipo"])
  assert.equal((await enviar({ ...body, texto: "Alterado" })).status, 409)
  const lista = await request(app).get("/auth/chats").set("Authorization", auth(ids[0], "psicologo"))
  assert.equal(lista.body[0].naoLidas, 1)
  assert.equal(lista.body[0].mensagens.length, 1)
  const idMensagem = respostas[0].body.mensagem.id
  assert.equal((await request(app).put(`/auth/chats/conversa/${conversa.id}/lidas`).set("Authorization", auth(ids[0], "psicologo")).send({ ateId: idMensagem })).status, 204)
  assert.equal((await request(app).get("/auth/chats").set("Authorization", auth(ids[0], "psicologo"))).body[0].naoLidas, 0)
  const fechou = once(ws, "close"); ws.close(); await fechou
  await prisma.mensagemChat.createMany({ data: Array.from({ length: 60 }, (_, i) => ({ conversaId: conversa.id, autorUsuarioId: ids[1], texto: `Historico ${i}` })) })
  const ultimaPagina = await request(app).get(`/auth/chats/conversa/${conversa.id}`).set("Authorization", auth(ids[1]))
  assert.equal(ultimaPagina.body.mensagens.length, 50)
  assert.equal(ultimaPagina.body.temMais, true)
  const anteriores = await request(app).get(`/auth/chats/conversa/${conversa.id}/mensagens?antesId=${ultimaPagina.body.mensagens[0].id}`).set("Authorization", auth(ids[1]))
  assert.equal(anteriores.body.mensagens.length, 11)
  const perdidas = await request(app).get(`/auth/chats/conversa/${conversa.id}/mensagens?aposId=${idMensagem}`).set("Authorization", auth(ids[0], "psicologo"))
  assert.equal(perdidas.body.mensagens.length, 50)
  assert.equal(perdidas.body.temMais, true)
  const wsNovo = await conectar(ids[0], "psicologo")
  const novoAviso = aguardar(wsNovo, "mensagem_nova")
  assert.equal((await enviar({ texto: "Depois da reconexao", clientId: randomUUID() })).status, 201)
  await novoAviso
  const invasor = await conectar(ids[2], "paciente", false)
  const negado = once(invasor, "close")
  invasor.send(JSON.stringify({ tipo: "assinar", conversaId: conversa.id }))
  assert.equal((await negado)[0], 4001)
  const dia = new Date(Date.now() + 2 * 86400000).toISOString().slice(0,10)
  const diaSemana = new Date(`${dia}T12:00:00Z`).getUTCDay()
  const grade = gradePadrao(); grade[diaSemana] = ["14:00"]
  assert.equal((await request(app).put('/auth/psicologo/agenda').set('Authorization',auth(ids[1])).send({dias:grade})).status,403)
  assert.equal((await request(app).put('/auth/psicologo/agenda').set('Authorization',auth(ids[0],'psicologo')).send({dias:grade})).status,200)
  const agendar = horario => request(app).post('/auth/consultas').set('Authorization',auth(ids[1])).send({psicologoId:perfil.id,dia,horario})
  assert.equal((await agendar('09:00')).status,409)
  assert.equal((await agendar('14:00')).status,201)
  grade[diaSemana] = []
  await request(app).put('/auth/psicologo/agenda').set('Authorization',auth(ids[0],'psicologo')).send({dias:grade})
  assert.equal(await prisma.agendamento.count({where:{psicologoId:perfil.id,status:'agendado'}}),1)
  assert.deepEqual((await request(app).get(`/auth/agenda/psicologos/${perfil.id}?dia=${dia}`).set('Authorization',auth(ids[1]))).body.horarios,[])
  await prisma.casoPsicologico.updateMany({where:{psicologoId:perfil.id},data:{status:'arquivado'}})
  assert.equal((await enviar(body)).status,403)
  console.log('MySQL + HTTP + WebSocket: privacidade, envio concorrente sem duplicacao, nao lidas, paginacao, reconexao, revogacao e disponibilidade semanal passaram.')
} finally {
  for (const ws of sockets) ws.terminate()
  wss.close()
  await new Promise(resolve => server.close(resolve))
  if (conversa) { await prisma.mensagemChat.deleteMany({where:{conversaId:conversa.id}}); await prisma.conversaChat.delete({where:{id:conversa.id}}) }
  if (perfil) {
    await prisma.agendamento.deleteMany({where:{psicologoId:perfil.id}})
    await prisma.agenda.deleteMany({where:{psicologoId:perfil.id}})
    await prisma.casoPsicologico.deleteMany({where:{psicologoId:perfil.id}})
    await prisma.psicologo.delete({where:{id:perfil.id}})
  }
  await prisma.usuario.deleteMany({where:{id:{in:ids}}})
  await prisma.$disconnect()
}
