import { useCallback, useEffect, useState } from "react"
import { Link, Navigate } from "react-router-dom"
import { ArrowLeft, MessageCircle, Search } from "lucide-react"
import api from "../services/api"

function ultimaMensagem(conversa) {
  return conversa.mensagens[conversa.mensagens.length - 1]
}

function formatarData(data) {
  return new Date(data).toLocaleDateString("pt-BR")
}

export default function PsicologoMensagens() {
  const usuario = JSON.parse(localStorage.getItem("usuario"))
  const [conversas, setConversas] = useState([])
  const [busca, setBusca] = useState("")
  const [erro, setErro] = useState("")

  const carregarConversas = useCallback(async () => {
    try {
      const response = await api.get("/auth/chats")
      setConversas(response.data)
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao carregar mensagens.")
    }
  }, [])

  useEffect(() => {
    if (["psicologo", "admin"].includes(usuario?.tipo)) {
      const primeiraCarga = setTimeout(carregarConversas, 0)
      const timer = setInterval(carregarConversas, 8000)

      return () => {
        clearTimeout(primeiraCarga)
        clearInterval(timer)
      }
    }

    return undefined
  }, [carregarConversas, usuario?.tipo])

  if (!usuario || !["psicologo", "admin"].includes(usuario.tipo)) {
    return <Navigate to="/login" />
  }

  const conversasFiltradas = conversas.filter((conversa) =>
    conversa.pacienteUsuario.nome.toLowerCase().includes(busca.toLowerCase())
  )

  return (
    <main className="min-h-screen bg-white">
      <header className="min-h-28 bg-indigo-600 text-white flex items-center justify-between gap-4 px-6 py-6 sm:px-10">
        <div>
          <h1 className="text-3xl font-bold">Mensagens</h1>
          <p className="font-bold">{usuario.nome}</p>
        </div>
        <div className="flex items-center gap-4">
          <Link
            to={usuario.tipo === "admin" ? "/admin" : "/psicologo"}
            className="border border-white text-white px-4 py-2 rounded-lg font-bold flex items-center justify-center gap-2 transition-all duration-200 hover:bg-white hover:text-indigo-600 active:scale-95"
          >
            <ArrowLeft size={18} />
            Sair
          </Link>
          <MessageCircle size={56} />
        </div>
      </header>

      <section className="p-6 sm:p-10">
        <label className="border border-indigo-200 rounded-lg px-4 py-3 flex items-center gap-3 max-w-xl mb-8">
          <Search size={20} className="text-indigo-600" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar paciente"
            className="outline-none w-full text-indigo-600"
          />
        </label>

        {erro && <p className="text-red-600 font-bold mb-4">{erro}</p>}
        {conversasFiltradas.length === 0 && (
          <p className="text-gray-600 font-bold">Nenhuma conversa encontrada.</p>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {conversasFiltradas.map((conversa) => {
            const mensagem = ultimaMensagem(conversa)

            return (
              <Link
                key={conversa.id}
                to={`/chat/conversa/${conversa.id}`}
                className="border border-indigo-100 rounded-lg p-5 transition-all duration-200 hover:border-indigo-400 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold text-indigo-600">
                      {conversa.pacienteUsuario.nome}
                    </h2>
                    <p className="text-gray-500 mt-1">{conversa.pacienteUsuario.email}</p>
                  </div>
                  <span className="text-sm font-bold text-gray-400">
                    {formatarData(conversa.atualizadoEm)}
                  </span>
                </div>
                <p className="text-gray-600 mt-4">
                  {mensagem ? mensagem.texto : "Conversa iniciada, sem mensagens ainda."}
                </p>
              </Link>
            )
          })}
        </div>
      </section>
    </main>
  )
}
