import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { Link, Navigate, useParams } from "react-router-dom"
import { ArrowLeft, Send } from "lucide-react"
import api from "../services/api"
import { useChatConnection } from "../hooks/useChatConnection"
import { ativarNotificacoes } from "../services/notificacoes"

const dataDia = data => new Date(data).toLocaleDateString("pt-BR", { dateStyle: "long" })
const hora = data => new Date(data).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })

export default function Chat() {
  const { psicologoId, conversaId } = useParams()
  const usuario = JSON.parse(localStorage.getItem("usuario") || "null")
  if (!usuario) return <Navigate to="/login" />
  if (!["paciente", "candidato", "psicologo"].includes(usuario.tipo)) return <Navigate to="/admin" />
  if (!psicologoId && !conversaId) return <Navigate to="/mensagens" />
  return <Conversa key={`${usuario.id}-${conversaId || `p${psicologoId}`}`} usuario={usuario} conversaId={conversaId} psicologoId={psicologoId} />
}

function Conversa({ usuario, conversaId, psicologoId }) {
  const [conversa, setConversa] = useState(null)
  const [mensagens, setMensagens] = useState([])
  const [texto, setTexto] = useState("")
  const [envio, setEnvio] = useState(null)
  const [erro, setErro] = useState("")
  const [aviso, setAviso] = useState("")
  const [temMais, setTemMais] = useState(false)
  const [historico, setHistorico] = useState(false)
  const [noFim, setNoFim] = useState(true)
  const [bloqueado, setBloqueado] = useState(false)
  const [recarregar, setRecarregar] = useState(0)
  const listaRef = useRef(null)
  const mensagensRef = useRef([])
  const pertoFim = useRef(true)
  const alturaAnterior = useRef(null)
  const atualizando = useRef(false)
  const enviando = useRef(false)
  const vivo = useRef(true)
  const ultimoLido = useRef(0)
  const temMaisNovas = useRef(false)

  const juntar = useCallback(novas => {
    const mapa = new Map(mensagensRef.current.map(m => [m.id, m]))
    novas.forEach(m => mapa.set(m.id, m))
    const todas = [...mapa.values()].sort((a, b) => a.id - b.id)
    mensagensRef.current = todas
    setMensagens(todas)
  }, [])
  useEffect(() => { vivo.current = true; return () => { vivo.current = false } }, [])

  useEffect(() => {
    const controller = new AbortController()
    async function abrir() {
      setErro("")
      try {
        const rota = conversaId ? `/auth/chats/conversa/${conversaId}` : `/auth/chats/psicologo/${psicologoId}`
        const { data } = await api.get(rota, { signal: controller.signal, timeout: 15000 })
        setConversa(data); juntar(data.mensagens); setTemMais(data.temMais)
      } catch (error) {
        if (!controller.signal.aborted) setErro(error.response?.data?.mensagem || "Não foi possível abrir a conversa.")
      }
    }
    abrir()
    return () => controller.abort()
  }, [conversaId, psicologoId, juntar, recarregar])

  const atualizar = useCallback(async () => {
    if (!conversa?.id || atualizando.current || bloqueado) return
    atualizando.current = true
    try {
      // Drain pages in order so reconnecting never loses messages received while offline.
      let mais = true
      while (mais && vivo.current) {
        const ultima = mensagensRef.current.at(-1)?.id
        const { data } = await api.get(`/auth/chats/conversa/${conversa.id}/mensagens`, { params: ultima ? { aposId: ultima } : {}, timeout: 12000 })
        if (!vivo.current) break
        mais = Boolean(ultima && data.temMais)
        temMaisNovas.current = mais
        if (data.mensagens.length) juntar(data.mensagens)
        if (!ultima) setTemMais(data.temMais)
      }
      if (vivo.current) setErro("")
    } catch (error) {
      if (!vivo.current) return
      if ([401, 403].includes(error.response?.status)) {
        setBloqueado(true); setMensagens([]); mensagensRef.current = []
        setErro(error.response?.data?.mensagem || "Acesso à conversa encerrado.")
      } else setErro("Não foi possível atualizar. Tentaremos novamente automaticamente.")
    } finally { atualizando.current = false }
  }, [conversa, juntar, bloqueado])
  const conexao = useChatConnection(bloqueado ? null : conversa?.id, atualizar)

  const marcarLidas = useCallback(async () => {
    if (!conversa?.id || !pertoFim.current || temMaisNovas.current || document.visibilityState !== "visible" || !document.hasFocus()) return
    const ultima = mensagensRef.current.at(-1)?.id
    if (!ultima || ultima <= ultimoLido.current) return
    try {
      await api.put(`/auth/chats/conversa/${conversa.id}/lidas`, { ateId: ultima }, { timeout: 10000 })
      ultimoLido.current = Math.max(ultimoLido.current, ultima)
    } catch { /* Retry when visible or on the next refresh. */ }
  }, [conversa])
  useEffect(() => {
    marcarLidas()
    window.addEventListener("focus", marcarLidas)
    document.addEventListener("visibilitychange", marcarLidas)
    const timer = setInterval(marcarLidas, 10000)
    return () => { clearInterval(timer); window.removeEventListener("focus", marcarLidas); document.removeEventListener("visibilitychange", marcarLidas) }
  }, [marcarLidas, mensagens, noFim])

  useLayoutEffect(() => {
    const lista = listaRef.current
    if (!lista) return
    if (alturaAnterior.current !== null) {
      lista.scrollTop += lista.scrollHeight - alturaAnterior.current
      alturaAnterior.current = null
    } else if (pertoFim.current) lista.scrollTop = lista.scrollHeight
  }, [mensagens])

  async function anteriores() {
    setHistorico(true)
    try {
      const { data } = await api.get(`/auth/chats/conversa/${conversa.id}/mensagens`, { params: { antesId: mensagensRef.current[0]?.id }, timeout: 12000 })
      alturaAnterior.current = listaRef.current?.scrollHeight ?? null
      juntar(data.mensagens); setTemMais(data.temMais)
    } catch { setErro("Não foi possível carregar as mensagens anteriores.") }
    finally { setHistorico(false) }
  }
  async function enviar(event) {
    event?.preventDefault()
    if (enviando.current || bloqueado) return
    const tentativa = envio || { clientId: crypto.randomUUID(), texto: texto.trim() }
    if (!tentativa.texto || tentativa.texto.length > 2000) return
    enviando.current = true
    setEnvio({ ...tentativa, status: "enviando" }); setErro("")
    try {
      await api.post(`/auth/chats/conversa/${conversa.id}/mensagens`, tentativa, { timeout: 15000 })
      if (!vivo.current) return
      setEnvio(null); setTexto("")
      atualizar()
    } catch (error) {
      if (vivo.current) { setEnvio({ ...tentativa, status: "falhou" }); setErro(error.response?.data?.mensagem || "Envio não confirmado. Tente novamente; a mensagem não será duplicada.") }
    } finally { enviando.current = false }
  }
  async function notificacoes() {
    try { await ativarNotificacoes(); setAviso("Notificações ativadas neste aparelho.") }
    catch (error) { setAviso(error.response?.data?.mensagem || error.message) }
  }
  const outro = usuario.tipo === "psicologo" ? conversa?.pacienteUsuario.nome : conversa?.psicologo.usuario.nome
  return <main className="h-dvh flex flex-col bg-slate-50">
    <header className="bg-indigo-600 text-white p-4 sm:px-8 flex items-center justify-between gap-4 shrink-0">
      <div className="flex gap-3 items-center"><Link to="/mensagens" aria-label="Voltar às conversas"><ArrowLeft /></Link><div><h1 className="text-xl font-bold">{outro || "Bate-papo"}</h1><p role="status" className="text-sm text-indigo-100">{conversa ? conexao : "Abrindo conversa…"}</p></div></div>
      <button onClick={notificacoes} className="border border-white/50 rounded-lg p-2 text-sm">Ativar avisos</button>
    </header>
    {aviso && <p role="status" className="p-3 text-sm bg-indigo-50">{aviso}</p>}
    {erro && <div role="alert" className="p-3 bg-red-50 text-red-700">{erro}{!conversa && <button onClick={() => setRecarregar(v => v + 1)} className="underline ml-3">Tentar abrir novamente</button>}<Link to="/login" className="underline ml-3">Entrar novamente</Link></div>}
    <section ref={listaRef} aria-label="Mensagens da conversa" className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-3" onScroll={() => {
      const el = listaRef.current
      pertoFim.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60
      setNoFim(pertoFim.current)
    }}>
      {temMais && <button disabled={historico} onClick={anteriores} className="block mx-auto rounded-lg border p-3 text-indigo-700">{historico ? "Carregando…" : "Carregar mensagens anteriores"}</button>}
      {conversa && !mensagens.length && !bloqueado && <p className="text-center text-slate-500 mt-8">Nenhuma mensagem ainda. Inicie a conversa.</p>}
      {mensagens.map((m, i) => {
        const minha = m.autorUsuarioId === usuario.id
        const novoDia = !i || dataDia(m.criadoEm) !== dataDia(mensagens[i - 1].criadoEm)
        return <div key={m.id}>
          {novoDia && <p className="text-center text-xs text-slate-500 my-5">{dataDia(m.criadoEm)}</p>}
          <article className={`w-fit max-w-[90%] sm:max-w-xl rounded-2xl p-3 ${minha ? "ml-auto bg-indigo-600 text-white" : "bg-white border border-indigo-100 text-slate-800"}`}>
            <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{m.texto}</p>
            <p className={`text-xs mt-2 ${minha ? "text-indigo-100" : "text-slate-500"}`}>{hora(m.criadoEm)}{minha ? " · Enviada" : ""}</p>
          </article>
        </div>
      })}
    </section>
    {!noFim && <button className="bg-indigo-100 text-indigo-800 p-2 text-sm" onClick={() => { pertoFim.current = true; setNoFim(true); listaRef.current.scrollTop = listaRef.current.scrollHeight }}>Ir para as mensagens mais recentes ↓</button>}
    {conversa && !bloqueado && <form onSubmit={enviar} className="shrink-0 border-t bg-white p-3 sm:p-5">
      {envio && <p role="status" className={`text-sm mb-2 ${envio.status === "falhou" ? "text-red-700" : "text-slate-500"}`}>{envio.status === "falhou" ? "Falhou — seu texto está preservado. Toque em Tentar novamente." : "Enviando…"}</p>}
      <div className="flex gap-3 items-end"><textarea aria-label="Sua mensagem" rows={2} maxLength={2000} value={texto} readOnly={Boolean(envio)} onChange={e => setTexto(e.target.value)} placeholder="Escreva sua mensagem…" className="flex-1 min-w-0 resize-none border border-indigo-200 rounded-lg p-3" onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); enviar() } }} />
        <button type="submit" disabled={envio?.status === "enviando" || !texto.trim()} className="bg-indigo-600 text-white rounded-lg p-3 disabled:opacity-50 flex gap-2 items-center"><Send size={18} />{envio?.status === "falhou" ? "Tentar novamente" : "Enviar"}</button></div>
      <p className="mt-1 text-xs text-slate-500">{texto.length}/2000 · Enter envia · Shift+Enter quebra a linha</p>
    </form>}
  </main>
}
