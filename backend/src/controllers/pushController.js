import { createHash } from "node:crypto"
import prisma from "../prisma/cliente.js"
import { inscricaoValida, pushConfigurado } from "../services/pushService.js"

export function configuracaoPush(req, res) {
  return res.json({ publicKey: pushConfigurado() ? process.env.VAPID_PUBLIC_KEY : null })
}
export async function salvarInscricao(req, res) {
  if (!pushConfigurado()) return res.status(503).json({ mensagem: "As notificacoes ainda nao foram configuradas no servidor." })
  if (!inscricaoValida(req.body)) return res.status(400).json({ mensagem: "Inscricao de notificacao invalida ou navegador nao suportado." })
  try {
    const { endpoint, keys } = req.body
    const endpointHash = createHash("sha256").update(endpoint).digest("hex")
    const data = { endpoint, endpointHash, p256dh: keys.p256dh, auth: keys.auth, usuarioId: req.usuario.id }
    await prisma.inscricaoPush.upsert({ where: { endpointHash }, create: data, update: data })
    return res.status(201).json({ mensagem: "Notificacoes ativadas neste aparelho." })
  } catch { return res.status(500).json({ mensagem: "Nao foi possivel ativar as notificacoes." }) }
}
export async function removerInscricao(req, res) {
  if (typeof req.body.endpoint !== "string") return res.status(400).json({ mensagem: "Inscricao invalida." })
  try {
    await prisma.inscricaoPush.deleteMany({ where: { usuarioId: req.usuario.id, endpointHash: createHash("sha256").update(req.body.endpoint).digest("hex") } })
    return res.sendStatus(204)
  } catch { return res.status(500).json({ mensagem: "Nao foi possivel desativar as notificacoes." }) }
}
