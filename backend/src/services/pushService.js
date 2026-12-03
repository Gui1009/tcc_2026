import webpush from "web-push"
import prisma from "../prisma/cliente.js"
import { existeAcompanhamentoAceito } from "./chatService.js"

export function pushConfigurado() {
  return Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT)
}

// Never accept arbitrary HTTP destinations from a subscription supplied by a client.
export function inscricaoValida(subscription) {
  try {
    const url = new URL(subscription.endpoint)
    const hosts = ["fcm.googleapis.com", "updates.push.services.mozilla.com", "web.push.apple.com"]
    const permitido = hosts.some(host => url.hostname === host || url.hostname.endsWith(`.${host}`))
    return permitido && url.protocol === "https:" && !url.port && !url.username && !url.password &&
      subscription.endpoint.length < 4096 && /^[A-Za-z0-9_-]{87}$/.test(subscription.keys?.p256dh || "") &&
      /^[A-Za-z0-9_-]{22}$/.test(subscription.keys?.auth || "")
  } catch { return false }
}

export async function enviarPush(usuarioId, payload) {
  const inscricoes = await prisma.inscricaoPush.findMany({ where: { usuarioId } })
  if (!inscricoes.length) return
  webpush.setVapidDetails(process.env.VAPID_SUBJECT, process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY)
  let falhou = false
  for (const inscricao of inscricoes) {
    try {
      await webpush.sendNotification({ endpoint: inscricao.endpoint, keys: { p256dh: inscricao.p256dh, auth: inscricao.auth } }, JSON.stringify(payload), { TTL: 300, timeout: 10000 })
    } catch (error) {
      if ([404, 410].includes(error.statusCode)) {
        await prisma.inscricaoPush.deleteMany({ where: { id: inscricao.id } })
      } else { falhou = true }
    }
  }
  if (falhou) throw new Error("Falha temporaria no envio push")
}

let executando = false
export async function processarLembretes(agora = new Date()) {
  if (executando || !pushConfigurado()) return
  executando = true
  try {
    const consultas = await prisma.agendamento.findMany({ where: {
      status: "agendado", data: { gt: agora },
      OR: [{ confirmacaoEnviada: false }, { lembreteEnviado: false, data: { lte: new Date(agora.getTime() + 1800000) } }]
    }, take: 100, orderBy: { data: "asc" } })
    for (const consulta of consultas) {
      // Recheck cancellation immediately before delivery.
      const atual = await prisma.agendamento.findUnique({ where: { id: consulta.id } })
      if (atual?.status !== "agendado") continue
      const lembrete = consulta.data.getTime() - agora.getTime() <= 1800000
      try {
        await enviarPush(consulta.pacienteUsuarioId, {
          title: lembrete ? "Lembrete de consulta" : "Consulta agendada",
          body: lembrete ? "Sua consulta começa em até 30 minutos. Confira sua agenda." : "Seu agendamento foi confirmado. Confira sua agenda.",
          tag: `consulta-${consulta.id}-${lembrete ? "lembrete" : "confirmacao"}`, url: "/agenda"
        })
        await prisma.agendamento.update({ where: { id: consulta.id }, data: {
          confirmacaoEnviada: true, ...(lembrete ? { lembreteEnviado: true } : {})
        } })
      } catch { console.error("Nao foi possivel enviar o aviso da consulta", consulta.id) }
    }
  } finally { executando = false }
}

export function iniciarLembretes() {
  const executar = () => Promise.all([
    processarLembretes().catch(() => console.error("Agenda: falha ao processar lembretes.")),
    processarAvisosChat().catch(() => console.error("Chat: falha ao processar avisos."))
  ])
  executar()
  const timer = setInterval(executar, 15000)
  timer.unref()
  return timer
}

let processandoChat = false
export async function processarAvisosChat(agora = new Date()) {
  if (processandoChat || !pushConfigurado()) return
  processandoChat = true
  try {
    const mensagens = await prisma.mensagemChat.findMany({
      where: { pushEnviado: false, lidaEm: null, criadoEm: { gte: new Date(agora.getTime() - 86400000) } },
      orderBy: { id: "asc" }, take: 100,
      include: { conversa: { include: { psicologo: { select: { usuarioId: true } } } } }
    })
    for (const mensagem of mensagens) {
      try {
        const atual = await prisma.mensagemChat.findUnique({ where: { id: mensagem.id } })
        if (!atual || atual.lidaEm || atual.pushEnviado) continue
        const conversa = mensagem.conversa
        if (await existeAcompanhamentoAceito(conversa)) {
          const destinatario = mensagem.autorUsuarioId === conversa.pacienteUsuarioId ? conversa.psicologo.usuarioId : conversa.pacienteUsuarioId
          await enviarPush(destinatario, { title: "Nova mensagem", body: "Você recebeu uma nova mensagem. Abra o chat para ler.", tag: `chat-${conversa.id}`, url: `/chat/conversa/${conversa.id}` })
        }
        await prisma.mensagemChat.update({ where: { id: mensagem.id }, data: { pushEnviado: true } })
      } catch { /* Retry on the next worker tick; never expose message content in logs. */ }
    }
  } finally { processandoChat = false }
}
