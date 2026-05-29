import { useCallback, useEffect, useState } from "react"
import { Link, Navigate, useParams } from "react-router-dom"
import { ArrowLeft, MessageCircle, Send, User } from "lucide-react"
import api from "../services/api"

function formatarHora(data) {
  return new Date(data).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit"
  })
}

export default function Chat() {
  const usuario = JSON.parse(localStorage.getItem("usuario"))
  const { psicologoId, conversaId } = useParams()
  const [conversa, setConversa] = useState(null)
  const [texto, setTexto] = useState("")
  const [erro, setErro] = useState("")
  const [erroMensagem, setErroMensagem] = useState("")

  const carregarConversa = useCallback(async () => {
    try {
      const rota = conversaId
        ? `/auth/chats/conversa/${conversaId}`
        : `/auth/chats/psicologo/${psicologoId}`
      const response = await api.get(rota)
      setConversa(response.data)
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao carregar conversa.")
    }
  }, [conversaId, psicologoId])

  useEffect(() => {
    if (["paciente", "candidato", "psicologo", "admin"].includes(usuario?.tipo)) {
      const primeiraCarga = setTimeout(carregarConversa, 0)
      const timer = setInterval(carregarConversa, 4000)

      return () => {
        clearTimeout(primeiraCarga)
        clearInterval(timer)
      }
    }

    return undefined
  }, [carregarConversa, usuario?.tipo])

  if (!usuario || !["paciente", "candidato", "psicologo", "admin"].includes(usuario.tipo)) {
    return <Navigate to="/login" />
  }

  if (erro) {
    return <Navigate to={usuario.tipo === "psicologo" ? "/psicologo/mensagens" : "/psicologos"} />
  }

  if (!conversa) {
    return null
  }

  const outroNome = ["paciente", "candidato"].includes(usuario.tipo)
    ? conversa.psicologo.usuario.nome
    : conversa.pacienteUsuario.nome
  const sairPara = ["psicologo", "admin"].includes(usuario.tipo)
    ? "/psicologo/mensagens"
    : `/psicologos/${conversa.psicologo.id}`

  async function enviarMensagem(e) {
    e.preventDefault()
    setErroMensagem("")

    if (!texto.trim()) {
      setErroMensagem("Digite uma mensagem antes de enviar.")
      return
    }

    try {
      const response = await api.post(`/auth/chats/conversa/${conversa.id}/mensagens`, {
        texto
      })
      setConversa(response.data.conversa)
      setTexto("")
      await carregarConversa()
    } catch (error) {
      setErroMensagem(error.response?.data?.mensagem || "Erro ao enviar mensagem.")
    }
  }

  return (
    <main className="min-h-screen bg-white flex flex-col">
      <header className="min-h-28 bg-indigo-600 text-white flex items-center justify-between gap-4 px-6 py-6 sm:px-10">
        <div>
          <h1 className="text-3xl font-bold">Bate-papo</h1>
          <p className="font-bold">{outroNome}</p>
        </div>
        <div className="flex items-center gap-4">
          <Link
            to={sairPara}
            className="border border-white text-white px-4 py-2 rounded-lg font-bold flex items-center justify-center gap-2 transition-all duration-200 hover:bg-white hover:text-indigo-600 active:scale-95"
          >
            <ArrowLeft size={18} />
            Sair
          </Link>
          <MessageCircle size={56} />
        </div>
      </header>

      <section className="flex-1 bg-indigo-50/40 p-4 sm:p-8 flex flex-col gap-4 overflow-y-auto">
        {conversa.mensagens.length === 0 && (
          <div className="mx-auto mt-10 max-w-md text-center text-gray-500">
            <MessageCircle className="mx-auto mb-3 text-indigo-600" size={42} />
            <p className="font-bold text-indigo-600">Nenhuma mensagem ainda</p>
            <p className="mt-2">Envie a primeira mensagem para iniciar a conversa.</p>
          </div>
        )}

        {conversa.mensagens.map((mensagem) => {
          const enviadaPorMim = mensagem.autorUsuarioId === usuario.id

          return (
            <div
              key={mensagem.id}
              className={`max-w-full sm:max-w-xl rounded-2xl px-5 py-3 shadow-sm ${
                enviadaPorMim
                  ? "bg-indigo-600 text-white self-end rounded-br-sm"
                  : "bg-white border border-indigo-100 text-gray-700 self-start rounded-bl-sm"
              }`}
            >
              <div className="flex items-center gap-2 font-bold mb-1">
                <User size={18} />
                {mensagem.autorUsuario.nome}
              </div>
              <p className="leading-relaxed">{mensagem.texto}</p>
              <p className={`text-xs mt-2 ${enviadaPorMim ? "text-indigo-100" : "text-gray-400"}`}>
                {formatarHora(mensagem.criadoEm)}
              </p>
            </div>
          )
        })}
      </section>

      <form onSubmit={enviarMensagem} className="p-4 sm:p-6 border-t border-indigo-100 bg-white flex flex-col sm:flex-row gap-4">
        {erroMensagem && (
          <p className="text-red-600 font-bold sm:self-center">{erroMensagem}</p>
        )}
        <input
          placeholder="Digite sua mensagem"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          className="flex-1 border border-indigo-200 rounded-lg px-4 py-3 outline-none focus:border-indigo-500"
        />
        <button
          type="submit"
          className="bg-indigo-600 text-white px-6 py-3 rounded-lg font-bold flex items-center justify-center gap-2 transition-all duration-200 hover:bg-indigo-700 active:scale-95"
        >
          <Send size={20} />
          Enviar
        </button>
      </form>
    </main>
  )
}
