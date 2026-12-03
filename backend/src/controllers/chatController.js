import prisma from "../prisma/cliente.js"
import { broadcastConversa } from "../websocket/chatSocket.js"
import { ChatError, enviarMensagemNaConversa, existeAcompanhamentoAceito, exigirConversa, paginaMensagens, participantesConversa, autorMensagem } from "../services/chatService.js"

function erro(res, error) {
  return res.status(error instanceof ChatError ? error.statusCode : 500).json({ mensagem: error instanceof ChatError ? error.message : "Nao foi possivel acessar a conversa. Tente novamente." })
}
function exigirTipo(usuario) {
  if (!["paciente", "candidato", "psicologo"].includes(usuario.tipo)) throw new ChatError(403, "As mensagens sao privadas entre paciente e psicologo.")
}
export async function obterOuCriarConversaComPsicologo(req, res) {
  try {
    if (!["paciente", "candidato"].includes(req.usuario.tipo)) throw new ChatError(403, "Apenas pacientes podem iniciar uma conversa por aqui.")
    const psicologoId = Number(req.params.psicologoId)
    if (!Number.isSafeInteger(psicologoId) || psicologoId < 1) throw new ChatError(400, "Psicologo invalido.")
    if (!await existeAcompanhamentoAceito({ pacienteUsuarioId: req.usuario.id, psicologoId })) throw new ChatError(403, "O psicologo precisa aceitar seu caso antes de conversar.")
    const conversa = await prisma.conversaChat.upsert({
      where: { pacienteUsuarioId_psicologoId: { pacienteUsuarioId: req.usuario.id, psicologoId } },
      create: { pacienteUsuarioId: req.usuario.id, psicologoId }, update: {}, include: participantesConversa
    })
    return res.json({ ...conversa, ...await paginaMensagens(conversa.id) })
  } catch (error) { return erro(res, error) }
}
export async function buscarConversa(req, res) {
  try {
    const conversa = await exigirConversa(req.usuario, Number(req.params.id))
    return res.json({ ...conversa, ...await paginaMensagens(conversa.id) })
  } catch (error) { return erro(res, error) }
}
export async function buscarMensagens(req, res) {
  try {
    const conversa = await exigirConversa(req.usuario, Number(req.params.id))
    return res.json(await paginaMensagens(conversa.id, {
      antesId: req.query.antesId === undefined ? undefined : Number(req.query.antesId),
      aposId: req.query.aposId === undefined ? undefined : Number(req.query.aposId)
    }))
  } catch (error) { return erro(res, error) }
}
export async function marcarLidas(req, res) {
  try {
    const conversa = await exigirConversa(req.usuario, Number(req.params.id))
    const ateId = Number(req.body?.ateId)
    if (!Number.isSafeInteger(ateId) || ateId < 1) throw new ChatError(400, "Mensagem invalida.")
    const alvo = await prisma.mensagemChat.findFirst({ where: { id: ateId, conversaId: conversa.id } })
    if (!alvo) throw new ChatError(400, "Mensagem nao pertence a conversa.")
    await prisma.mensagemChat.updateMany({ where: { conversaId: conversa.id, id: { lte: ateId }, autorUsuarioId: { not: req.usuario.id }, lidaEm: null }, data: { lidaEm: new Date(), pushEnviado: true } })
    return res.sendStatus(204)
  } catch (error) { return erro(res, error) }
}
export async function listarConversas(req, res) {
  try {
    exigirTipo(req.usuario)
    const paciente = ["paciente", "candidato"].includes(req.usuario.tipo)
    // Filter membership and accepted care in SQL; no message content goes to administrators.
    const where = {
      ...(paciente ? { pacienteUsuarioId: req.usuario.id } : { psicologo: { usuarioId: req.usuario.id } })
    }
    const casos = await prisma.casoPsicologico.findMany({ where: { status: "aceito", ...(paciente ? { pacienteUsuarioId: req.usuario.id } : { psicologo: { usuarioId: req.usuario.id } }) }, select: { pacienteUsuarioId: true, psicologoId: true } })
    where.OR = casos.map(c => ({ pacienteUsuarioId: c.pacienteUsuarioId, psicologoId: c.psicologoId }))
    if (!casos.length) return res.json([])
    const conversas = await prisma.conversaChat.findMany({ where, orderBy: { atualizadoEm: "desc" }, include: {
      ...participantesConversa,
      mensagens: { orderBy: { id: "desc" }, take: 1, include: autorMensagem },
      _count: { select: { mensagens: { where: { autorUsuarioId: { not: req.usuario.id }, lidaEm: null } } } }
    } })
    return res.json(conversas.map(({ _count, ...c }) => ({ ...c, naoLidas: _count.mensagens })))
  } catch (error) { return erro(res, error) }
}
export async function enviarMensagem(req, res) {
  try {
    const resultado = await enviarMensagemNaConversa({ conversaId: Number(req.params.id), texto: req.body?.texto, clientId: req.body?.clientId, usuario: req.usuario })
    if (resultado.nova) broadcastConversa(resultado.conversa).catch(() => {})
    return res.status(resultado.nova ? 201 : 200).json({ mensagem: resultado.mensagem })
  } catch (error) { return erro(res, error) }
}
