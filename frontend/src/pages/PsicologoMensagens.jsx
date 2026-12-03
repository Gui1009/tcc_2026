import { useCallback, useEffect, useState } from "react"
import { Link, Navigate } from "react-router-dom"
import { MessageCircle } from "lucide-react"
import api from "../services/api"
import UserAvatar from "../components/UserAvatar"
import { ativarNotificacoes } from "../services/notificacoes"

export default function PsicologoMensagens() {
  const usuario = JSON.parse(localStorage.getItem("usuario") || "null")
  const [conversas, setConversas] = useState([])
  const [busca, setBusca] = useState("")
  const [erro, setErro] = useState("")
  const [aviso, setAviso] = useState("")
  const [carregando, setCarregando] = useState(true)
  const permitido = ["psicologo", "paciente", "candidato"].includes(usuario?.tipo)
  const profissional = usuario?.tipo === "psicologo"
  const carregar = useCallback(async () => {
    try { const { data } = await api.get("/auth/chats", { timeout: 10000 }); setConversas(data); setErro("") }
    catch (error) { setErro(error.response?.data?.mensagem || "Não foi possível carregar suas conversas."); if ([401,403].includes(error.response?.status)) setConversas([]) }
    finally { setCarregando(false) }
  }, [])
  useEffect(() => {
    if (!permitido) return
    const inicial = setTimeout(carregar, 0)
    const timer = setInterval(() => { if (document.visibilityState === "visible") carregar() }, 8000)
    window.addEventListener("focus", carregar)
    return () => { clearTimeout(inicial); clearInterval(timer); window.removeEventListener("focus", carregar) }
  }, [carregar, permitido])
  if (!usuario) return <Navigate to="/login" />
  if (!permitido) return <Navigate to="/admin" />
  const outro = conversa => profissional ? conversa.pacienteUsuario : conversa.psicologo.usuario
  const filtradas = conversas.filter(c => outro(c).nome.toLowerCase().includes(busca.toLowerCase()))
  return <main className="min-h-screen bg-slate-50">
    <header className="bg-indigo-600 text-white p-6 sm:px-10 flex justify-between gap-4 items-center"><div><h1 className="text-3xl font-bold">Conversas</h1><p>Suas mensagens com {profissional ? "pacientes" : "psicólogos"}</p></div><Link className="border rounded-lg p-3" to={profissional ? "/psicologo" : "/paciente"}>Voltar ao painel</Link></header>
    <section className="max-w-5xl mx-auto p-6">
      <div className="flex flex-wrap gap-3 mb-6"><input aria-label="Buscar conversa" placeholder="Buscar por nome" className="rounded-lg border p-3 flex-1" value={busca} onChange={e => setBusca(e.target.value)} /><button className="rounded-lg border border-indigo-200 text-indigo-700 p-3" onClick={async () => { try { await ativarNotificacoes(); setAviso("Notificações ativadas neste aparelho.") } catch (error) { setAviso(error.response?.data?.mensagem || error.message) } }}>Ativar avisos no celular</button></div>
      {aviso && <p role="status" className="mb-4 text-indigo-700">{aviso}</p>}
      {erro && <p role="alert" className="mb-4 text-red-700">{erro}</p>}
      {carregando && <p role="status">Carregando conversas…</p>}
      {!carregando && !filtradas.length && <div className="text-center p-10 text-slate-500"><MessageCircle className="mx-auto mb-3" /><p>Nenhuma conversa encontrada.</p>{!profissional && <Link className="text-indigo-700 underline" to="/paciente">Abrir um acompanhamento para conversar</Link>}</div>}
      <div className="grid md:grid-cols-2 gap-4">{filtradas.map(c => <Link key={c.id} to={`/chat/conversa/${c.id}`} className="bg-white border border-indigo-100 rounded-xl p-5 hover:border-indigo-400">
        <div className="flex items-center gap-3"><UserAvatar usuario={outro(c)} size={44} /><h2 className="font-bold text-indigo-700 flex-1">{outro(c).nome}</h2>{c.naoLidas > 0 && <span aria-label={`${c.naoLidas} mensagens não lidas`} className="bg-indigo-600 text-white rounded-full px-3 py-1 text-sm">{c.naoLidas}</span>}</div>
        <p className="mt-3 text-slate-600 line-clamp-2 whitespace-pre-wrap break-words">{c.mensagens[0]?.texto || "Conversa iniciada. Envie uma mensagem."}</p>
        <p className="mt-2 text-xs text-slate-500">{new Date(c.atualizadoEm).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</p>
      </Link>)}</div>
    </section>
  </main>
}
