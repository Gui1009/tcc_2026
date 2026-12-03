import { desativarNotificacoes } from "../services/notificacoes"
import { useCallback, useEffect, useState } from "react"
import { Calendar, CheckCircle, ClipboardList, Clock, FileArchive, FileText, LogOut, MessageCircle, UserPen } from "lucide-react"
import { Link, Navigate, useNavigate } from "react-router-dom"
import api from "../services/api"
import UserAvatar from "../components/UserAvatar"
import UserAvatarLink from "../components/UserAvatarLink"

function ultimaMensagem(conversa) {
  return conversa.mensagens[conversa.mensagens.length - 1]
}

export default function PsicologoHome() {
  const navigate = useNavigate()
  const usuario = JSON.parse(localStorage.getItem("usuario"))
  const [casos, setCasos] = useState([])
  const [conversas, setConversas] = useState([])
  const [perfil, setPerfil] = useState(null)
  const [erro, setErro] = useState("")
  const casosPendentes = casos.filter((caso) => caso.status === "pendente")
  const acompanhamentos = casos.filter((caso) => caso.status === "aceito")
  const conversasRecentes = conversas.slice(0, 3)

  const carregarPainel = useCallback(async () => {
    try {
      const [casosResponse, conversasResponse, perfilResponse] = await Promise.all([
        api.get("/auth/psicologo/casos"),
        api.get("/auth/chats").catch(error => { if (error.response?.status === 403) return { data: [] }; throw error }),
        api.get("/auth/psicologo/perfil")
      ])

      setCasos(casosResponse.data)
      setConversas(conversasResponse.data)
      setPerfil(perfilResponse.data)
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao carregar painel do psicologo.")
    }
  }, [])

  useEffect(() => {
    if (["psicologo", "admin"].includes(usuario?.tipo)) {
      const primeiraCarga = setTimeout(carregarPainel, 0)
      const atualizacao = setInterval(carregarPainel, 12000)

      return () => {
        clearTimeout(primeiraCarga)
        clearInterval(atualizacao)
      }
    }

    return undefined
  }, [carregarPainel, usuario?.tipo])

  if (!usuario || !["psicologo", "admin"].includes(usuario.tipo)) {
    return <Navigate to="/login" />
  }

  async function sair() {
    await desativarNotificacoes().catch(() => {})
    localStorage.removeItem("token")
    localStorage.removeItem("usuario")
    navigate("/login")
  }

  return (
    <div className="min-h-screen bg-white">
      <header className="min-h-36 bg-indigo-600 flex items-center justify-between gap-4 px-6 py-6 sm:px-12 text-white">
        <h1 className="text-3xl sm:text-4xl font-bold">Consultório</h1>
        <div className="flex flex-wrap items-center justify-end gap-4 sm:gap-6">
          {usuario.tipo === "admin" && (
            <Link to="/admin" className="font-bold border border-white rounded-lg px-4 py-2 flex items-center justify-center">
              Sair
            </Link>
          )}
          <button
            type="button"
            onClick={sair}
            className="font-bold border border-white rounded-lg px-4 py-2 flex items-center justify-center gap-2 transition-all duration-200 hover:bg-white hover:text-indigo-600 active:scale-95"
          >
            <LogOut size={18} />
            Log out
          </button>
          <UserAvatarLink usuario={usuario} />
        </div>
      </header>

      <main className="p-6 sm:p-12 flex flex-col xl:flex-row gap-8 xl:gap-12">
        <section className="flex-1">
          <h2 className="text-3xl font-bold text-indigo-600 mb-10">
            Bem-vindo, {usuario.nome}
          </h2>

          {erro && <p className="text-red-600 font-bold mb-6">{erro}</p>}

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="border border-indigo-100 rounded-lg p-4">
              <p className="text-sm font-bold text-gray-500">Casos pendentes</p>
              <p className="text-3xl font-bold text-indigo-600 mt-2">{casosPendentes.length}</p>
            </div>
            <div className="border border-indigo-100 rounded-lg p-4">
              <p className="text-sm font-bold text-gray-500">Acompanhamentos</p>
              <p className="text-3xl font-bold text-indigo-600 mt-2">{acompanhamentos.length}</p>
            </div>
            <div className="border border-indigo-100 rounded-lg p-4">
              <p className="text-sm font-bold text-gray-500">Conversas</p>
              <p className="text-3xl font-bold text-indigo-600 mt-2">{conversas.length}</p>
            </div>
            <div className="border border-indigo-100 rounded-lg p-4">
              <p className="text-sm font-bold text-gray-500">Postagens</p>
              <p className="text-3xl font-bold text-indigo-600 mt-2">{perfil?.postagens?.length || 0}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">
            <section className="border border-indigo-100 rounded-lg p-5">
              <div className="flex items-center justify-between gap-3 mb-4">
                <h3 className="text-2xl font-bold text-indigo-600">Casos para analisar</h3>
                <Link to="/psicologo/casos" className="text-indigo-600 font-bold">
                  Ver todos
                </Link>
              </div>

              {casosPendentes.length === 0 && (
                <p className="text-gray-600 font-bold">Nenhum caso pendente agora.</p>
              )}

              <div className="flex flex-col gap-3">
                {casosPendentes.slice(0, 3).map((caso) => (
                  <article key={caso.id} className="border-t border-indigo-100 pt-3">
                    <div className="flex items-center gap-3">
                      <UserAvatar usuario={caso.pacienteUsuario} size={42} />
                      <div>
                        <p className="text-sm font-bold text-yellow-700 flex items-center gap-2">
                          <Clock size={16} />
                          Aguardando avaliacao
                        </p>
                        <h4 className="font-bold text-indigo-600 mt-1">{caso.titulo}</h4>
                        <p className="text-gray-500">{caso.pacienteUsuario.nome}</p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section className="border border-indigo-100 rounded-lg p-5">
              <div className="flex items-center justify-between gap-3 mb-4">
                <h3 className="text-2xl font-bold text-indigo-600">Mensagens recentes</h3>
                <Link to="/psicologo/mensagens" className="text-indigo-600 font-bold">
                  Abrir
                </Link>
              </div>

              {conversasRecentes.length === 0 && (
                <p className="text-gray-600 font-bold">Nenhuma conversa ativa ainda.</p>
              )}

              <div className="flex flex-col gap-3">
                {conversasRecentes.map((conversa) => {
                  const mensagem = ultimaMensagem(conversa)

                  return (
                    <Link key={conversa.id} to={`/chat/conversa/${conversa.id}`} className="border-t border-indigo-100 pt-3 flex items-center gap-3">
                      <UserAvatar usuario={conversa.pacienteUsuario} size={42} />
                      <div>
                        <h4 className="font-bold text-indigo-600">{conversa.pacienteUsuario.nome} {conversa.naoLidas > 0 && <span className="rounded-full bg-indigo-600 text-white px-2">{conversa.naoLidas}</span>}</h4>
                        <p className="text-gray-600 line-clamp-1">
                          {mensagem ? mensagem.texto : "Conversa iniciada, sem mensagens ainda."}
                        </p>
                      </div>
                    </Link>
                  )
                })}
              </div>
            </section>
          </div>

          <section className="border border-indigo-100 rounded-lg p-5">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-green-600 flex items-center gap-2">
                  <CheckCircle size={16} />
                  Perfil profissional
                </p>
                <h3 className="text-2xl font-bold text-indigo-600 mt-2">
                  {perfil?.especialidade || "Complete seus dados profissionais"}
                </h3>
                <p className="text-gray-600 mt-2">
                  Mantenha biografia, foto e postagens atualizadas para melhorar a apresentacao aos pacientes.
                </p>
              </div>
              <Link
                to="/psicologo/perfil"
                className="bg-indigo-600 text-white px-5 py-3 rounded-lg font-bold flex items-center justify-center gap-2"
              >
                <UserPen size={18} />
                Meu perfil
              </Link>
            </div>
          </section>
        </section>

        <aside className="w-fit max-w-full self-start bg-indigo-600 text-white rounded-2xl p-6 sm:p-8">
          <h2 className="text-3xl font-bold mb-8">Menu</h2>
          <Link to="/indicadores" className="border-t border-indigo-300 py-6 flex items-center gap-4"><ClipboardList /> Indicadores</Link>

          <Link
            to="/psicologo/perfil"
            className="border-t border-indigo-300 py-6 flex items-center gap-4"
          >
            <UserPen /> Meu perfil
          </Link>

          <Link to="/agenda" className="border-t border-indigo-300 py-6 flex items-center gap-4">
            <Calendar /> Agenda
          </Link>

          <Link
            to="/psicologo/mensagens"
            className="border-t border-indigo-300 py-6 flex items-center gap-4"
          >
            <MessageCircle /> Mensagens
            {conversas.some(c => c.naoLidas > 0) && <span className="rounded-full bg-white text-indigo-700 px-2">{conversas.reduce((total, c) => total + c.naoLidas, 0)}</span>}
          </Link>

          <Link
            to="/psicologo/casos"
            className="border-t border-indigo-300 py-6 flex items-center gap-4"
          >
            <ClipboardList /> Casos recebidos
          </Link>

          <Link
            to="/psicologo/relatorios"
            className="border-t border-indigo-300 py-6 flex items-center gap-4"
          >
            <FileText /> Gerar relatorios
          </Link>

          <Link
            to="/psicologo/meus-relatorios"
            className="border-t border-indigo-300 py-6 flex items-center gap-4"
          >
            <FileArchive /> Meus relatorios
          </Link>
        </aside>
      </main>
    </div>
  )
}
