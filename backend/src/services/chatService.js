import prisma from "../prisma/cliente.js"
import { textoValido } from "../utils/validacao.js"

export class ChatError extends Error {
  constructor(statusCode, mensagem) { super(mensagem); this.statusCode = statusCode; this.mensagem = mensagem }
}
export const participantesConversa = {
  pacienteUsuario: { select: { id: true, nome: true, email: true, fotoUrl: true } },
  psicologo: { select: { id: true, usuarioId: true, usuario: { select: { id: true, nome: true, fotoUrl: true } } } }
}
export const autorMensagem = { autorUsuario: { select: { id: true, nome: true, fotoUrl: true } } }
export const includeConversa = { ...participantesConversa }
export const TAMANHO_PAGINA = 50

export async function existeAcompanhamentoAceito({ pacienteUsuarioId, psicologoId }) {
  return Boolean(await prisma.casoPsicologico.findFirst({ where: { pacienteUsuarioId, psicologoId, status: "aceito" }, select: { id: true } }))
}
export async function usuarioPodeAcessarConversa(usuario, conversa) {
  if (!["paciente", "candidato", "psicologo"].includes(usuario.tipo)) return false
  let participante = conversa.pacienteUsuarioId === usuario.id && ["paciente", "candidato"].includes(usuario.tipo)
  if (usuario.tipo === "psicologo") {
    const perfil = await prisma.psicologo.findUnique({ where: { usuarioId: usuario.id }, select: { id: true } })
    participante = perfil?.id === conversa.psicologoId
  }
  return participante && await existeAcompanhamentoAceito(conversa)
}
export async function exigirConversa(usuario, id) {
  if (!Number.isSafeInteger(id) || id <= 0) throw new ChatError(400, "Conversa invalida.")
  const conversa = await prisma.conversaChat.findUnique({ where: { id }, include: participantesConversa })
  if (!conversa || !await usuarioPodeAcessarConversa(usuario, conversa)) throw new ChatError(403, "Conversa indisponivel para este usuario ou acompanhamento encerrado.")
  return conversa
}
export async function paginaMensagens(conversaId, { antesId, aposId } = {}) {
  if ((antesId && aposId) || [antesId, aposId].some(v => v !== undefined && (!Number.isSafeInteger(v) || v < 1))) throw new ChatError(400, "Pagina de mensagens invalida.")
  const registros = await prisma.mensagemChat.findMany({
    where: { conversaId, ...(antesId ? { id: { lt: antesId } } : aposId ? { id: { gt: aposId } } : {}) },
    orderBy: { id: aposId ? "asc" : "desc" }, take: TAMANHO_PAGINA + 1, include: autorMensagem
  })
  const mensagens = registros.slice(0, TAMANHO_PAGINA)
  if (!aposId) mensagens.reverse()
  return { mensagens, temMais: registros.length > TAMANHO_PAGINA }
}
export async function enviarMensagemNaConversa({ conversaId, texto, clientId, usuario }) {
  // Authorization always precedes idempotent replay: a revoked participant cannot retrieve old content.
  const conversa = await exigirConversa(usuario, conversaId)
  if (!textoValido(texto, { min: 1, max: 2000 })) throw new ChatError(400, "Escreva uma mensagem de 1 a 2000 caracteres.")
  if (typeof clientId !== "string" || !/^[a-zA-Z0-9_-]{16,64}$/.test(clientId)) throw new ChatError(400, "Identificador de envio invalido.")
  const where = { conversaId_autorUsuarioId_clientId: { conversaId, autorUsuarioId: usuario.id, clientId } }
  const repetir = mensagem => {
    if (mensagem.texto !== texto.trim()) throw new ChatError(409, "Este envio ja foi utilizado para outra mensagem.")
    return { mensagem, conversa, nova: false }
  }
  const existente = await prisma.mensagemChat.findUnique({ where, include: autorMensagem })
  if (existente) return repetir(existente)
  try {
    const mensagem = await prisma.$transaction(async tx => {
      // Serialize writes in one conversation before allocating message IDs, so cursors follow commit order.
      await tx.conversaChat.update({ where: { id: conversaId }, data: { atualizadoEm: new Date() } })
      const criada = await tx.mensagemChat.create({ data: { texto: texto.trim(), conversaId, autorUsuarioId: usuario.id, clientId, pushEnviado: false }, include: autorMensagem })
      return criada
    })
    return { mensagem, conversa, nova: true }
  } catch (error) {
    if (error.code !== "P2002") throw error
    const confirmada = await prisma.mensagemChat.findUnique({ where, include: autorMensagem })
    if (!confirmada) throw error
    return repetir(confirmada)
  }
}
