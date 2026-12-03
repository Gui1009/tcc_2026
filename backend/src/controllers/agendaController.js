import prisma from "../prisma/cliente.js"
import { HORARIOS, FUSO, dataConsulta, calendarioConsulta, lerGrade, horariosDoDia, validarGrade } from "../services/agendaService.js"

const detalhes = {
  pacienteUsuario: { select: { id: true, nome: true } },
  psicologo: { select: { id: true, usuarioId: true, usuario: { select: { nome: true } } } }
}
const falha = (res, error) => res.status(error.code === "P2002" ? 409 : error.status || 500).json({
  mensagem: error.code === "P2002" ? "Este horario ja foi reservado. Escolha outro." : error.status ? error.message : "Nao foi possivel acessar a agenda. Tente novamente."
})
function exigir(condicao, status, mensagem) {
  if (!condicao) throw Object.assign(new Error(mensagem), { status })
}
async function acompanhamento(usuario, psicologoId) {
  exigir(["paciente", "candidato"].includes(usuario.tipo), 403, "Apenas pacientes podem agendar.")
  exigir(Number.isSafeInteger(psicologoId) && psicologoId > 0, 400, "Psicologo invalido.")
  const caso = await prisma.casoPsicologico.findFirst({ where: {
    pacienteUsuarioId: usuario.id, psicologoId, status: "aceito",
    psicologo: { visivel: true, usuario: { tipo: "psicologo" } }
  } })
  exigir(caso, 403, "O psicologo precisa aceitar seu caso antes do agendamento.")
}

export async function disponibilidade(req, res) {
  try {
    const psicologoId = Number(req.params.id)
    await acompanhamento(req.usuario, psicologoId)
    const dia = req.query.dia
    exigir(/^\d{4}-\d{2}-\d{2}$/.test(dia || ""), 400, "Data invalida.")
    const inicio = new Date(`${dia}T00:00:00-04:00`)
    exigir(Number.isFinite(inicio.getTime()), 400, "Data invalida.")
    const reservas = await prisma.agendamento.findMany({ where: {
      status: "agendado", data: { gte: inicio, lt: new Date(inicio.getTime() + 86400000) },
      OR: [{ psicologoId }, { pacienteUsuarioId: req.usuario.id }]
    }, select: { data: true } })
    const grade = lerGrade(await prisma.agenda.findUnique({ where: { psicologoId } }))
    const horarios = horariosDoDia(grade, dia).filter(horario => {
      try {
        const data = dataConsulta(dia, horario)
        return !reservas.some(r => r.data.getTime() === data.getTime())
      } catch { return false }
    })
    return res.json({ horarios, fuso: FUSO })
  } catch (error) { return falha(res, error) }
}

export async function agendar(req, res) {
  try {
    const psicologoId = Number(req.body.psicologoId)
    await acompanhamento(req.usuario, psicologoId)
    const data = dataConsulta(req.body.dia, req.body.horario)
    const consulta = await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM Psicologo WHERE id = ${psicologoId} FOR UPDATE`
      const grade = lerGrade(await tx.agenda.findUnique({ where: { psicologoId } }))
      exigir(horariosDoDia(grade, req.body.dia).includes(req.body.horario), 409, "Este horario nao esta disponivel na agenda do profissional.")
      return tx.agendamento.create({ data: {
        data, psicologoId, pacienteUsuarioId: req.usuario.id,
        slotPsicologo: `${psicologoId}:${data.toISOString()}`,
        slotPaciente: `${req.usuario.id}:${data.toISOString()}`
      }, include: detalhes })
    })
    return res.status(201).json(consulta)
  } catch (error) { return falha(res, error) }
}

export async function minhasConsultas(req, res) {
  try {
    const where = req.usuario.tipo === "psicologo" ? { psicologo: { usuarioId: req.usuario.id } }
      : req.usuario.tipo === "admin" ? {} : { pacienteUsuarioId: req.usuario.id }
    return res.json(await prisma.agendamento.findMany({ where, include: detalhes, orderBy: { data: "asc" } }))
  } catch (error) { return falha(res, error) }
}

async function consultaPermitida(req) {
  const id = Number(req.params.id)
  exigir(Number.isSafeInteger(id) && id > 0, 400, "Consulta invalida.")
  const consulta = await prisma.agendamento.findUnique({ where: { id }, include: detalhes })
  exigir(consulta, 404, "Consulta nao encontrada.")
  exigir(req.usuario.tipo === "admin" || consulta.pacienteUsuarioId === req.usuario.id || consulta.psicologo.usuarioId === req.usuario.id, 403, "Acesso negado a esta consulta.")
  return consulta
}

export async function cancelarConsulta(req, res) {
  try {
    const consulta = await consultaPermitida(req)
    exigir(consulta.data > new Date(), 400, "Nao e possivel cancelar uma consulta passada.")
    await prisma.agendamento.update({ where: { id: consulta.id }, data: { status: "cancelado", slotPaciente: null, slotPsicologo: null } })
    return res.json({ mensagem: "Consulta cancelada. Remova tambem o evento do calendario do telefone, se foi adicionado." })
  } catch (error) { return falha(res, error) }
}

export async function exportarCalendario(req, res) {
  try {
    const consulta = await consultaPermitida(req)
    exigir(consulta.status === "agendado", 400, "Esta consulta foi cancelada.")
    return res.type("text/calendar").attachment(`consulta-${consulta.id}.ics`).send(calendarioConsulta(consulta))
  } catch (error) { return falha(res, error) }
}

export async function registrarResultado(req, res) {
  try {
    exigir(req.usuario.tipo === "psicologo", 403, "Somente o psicologo responsavel pode registrar o atendimento.")
    const consulta = await consultaPermitida(req)
    exigir(consulta.psicologo.usuarioId === req.usuario.id, 403, "Acesso negado.")
    const { status, statusAnterior } = req.body || {}
    exigir(["realizado", "falta"].includes(status), 400, "Escolha realizada ou falta.")
    exigir(["agendado", "realizado", "falta"].includes(statusAnterior), 400, "Informe o estado anterior da consulta.")
    exigir(consulta.data.getTime() + 3600000 <= Date.now(), 400, "Registre o resultado apos o horario de termino da consulta.")
    exigir(consulta.status !== "cancelado", 409, "Uma consulta cancelada nao pode receber resultado.")
    const resultado = await prisma.agendamento.updateMany({
      where: { id: consulta.id, status: statusAnterior, psicologo: { usuarioId: req.usuario.id } },
      data: { status }
    })
    exigir(resultado.count === 1, 409, "Esta consulta foi alterada. Atualize a agenda antes de tentar novamente.")
    return res.json({ mensagem: status === "realizado" ? "Atendimento registrado como realizado." : "Falta registrada.", status })
  } catch (error) { return falha(res, error) }
}

async function meuPerfil(req) {
  exigir(req.usuario.tipo === "psicologo", 403, "Apenas psicologos podem configurar sua agenda.")
  const perfil = await prisma.psicologo.findUnique({ where: { usuarioId: req.usuario.id }, select: { id: true } })
  exigir(perfil, 404, "Perfil profissional nao encontrado.")
  return perfil
}
export async function obterGrade(req, res) {
  try {
    const perfil = await meuPerfil(req)
    const agenda = await prisma.agenda.findUnique({ where: { psicologoId: perfil.id } })
    return res.json({ dias: lerGrade(agenda), horarios: HORARIOS, fuso: FUSO })
  } catch (error) { return falha(res, error) }
}
export async function salvarGrade(req, res) {
  try {
    const perfil = await meuPerfil(req)
    const dias = validarGrade(req.body?.dias)
    await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM Psicologo WHERE id = ${perfil.id} FOR UPDATE`
      const disponibilidade = JSON.stringify(dias)
      await tx.agenda.upsert({ where: { psicologoId: perfil.id }, create: { psicologoId: perfil.id, disponibilidade }, update: { disponibilidade } })
    })
    return res.json({ dias, mensagem: "Disponibilidade salva. Consultas ja agendadas foram mantidas." })
  } catch (error) { return falha(res, error) }
}
