import { desativarNotificacoes } from "../services/notificacoes"
import { useCallback, useEffect, useState } from "react"
import { Calendar, CheckCircle, Clock, FileText, LogOut, MessageCircle, Search } from "lucide-react"
import { Link, Navigate, useNavigate } from "react-router-dom"
import api from "../services/api"
import UserAvatar from "../components/UserAvatar"
import UserAvatarLink from "../components/UserAvatarLink"

export default function PacienteHome() {
  const navigate = useNavigate()
  const usuario = JSON.parse(localStorage.getItem("usuario"))
  const [psicologos, setPsicologos] = useState([])
  const [casos, setCasos] = useState([])
  const [conversas, setConversas] = useState([])
  const [erro, setErro] = useState("")
  const acompanhamentos = casos.filter((caso) => caso.status === "aceito")
  const casosPendentes = casos.filter((caso) => caso.status === "pendente")
  const acompanhamentosVisiveis = acompanhamentos.slice(0, 2)
  const casosPendentesVisiveis = casosPendentes.slice(0, 2)
  const primeiroAcompanhamento = acompanhamentos[0]

  const carregarDadosPaciente = useCallback(async () => {
    try {
      const [psicologosResponse, casosResponse, conversasResponse] = await Promise.all([
        api.get("/auth/psicologos"),
        api.get("/auth/paciente/casos"),
        api.get("/auth/chats").catch(error => { if (error.response?.status === 403) return { data: [] }; throw error })
      ])

      setPsicologos(psicologosResponse.data.slice(0, 2))
      setCasos(casosResponse.data)
      setConversas(conversasResponse.data)
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao carregar dados do paciente.")
    }
  }, [])

  useEffect(() => {
    if (["paciente", "candidato", "admin"].includes(usuario?.tipo)) {
      const primeiraCarga = setTimeout(carregarDadosPaciente, 0)
      const timer = setInterval(carregarDadosPaciente, 10000)

      return () => {
        clearTimeout(primeiraCarga)
        clearInterval(timer)
      }
    }

    return undefined
  }, [carregarDadosPaciente, usuario?.tipo])

  if (!usuario || !["paciente", "candidato", "admin"].includes(usuario.tipo)) {
    return <Navigate to="/login" />
  }

  async function sair() {
    await desativarNotificacoes().catch(() => {})
    localStorage.removeItem("token")
    localStorage.removeItem("usuario")
    navigate("/login")
  }

  return (
    <div className="min-h-screen xl:h-screen xl:overflow-hidden bg-white flex flex-col">
      <header className="min-h-32 xl:min-h-28 bg-indigo-600 flex items-center justify-between gap-4 px-6 py-5 sm:px-12 text-white shrink-0">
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

      <main className="p-6 sm:p-8 xl:p-8 flex flex-col xl:flex-row gap-8 xl:gap-10 flex-1 xl:min-h-0 xl:overflow-hidden">
        <section className="flex-1 xl:min-h-0 flex flex-col">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 mb-6 shrink-0">
            <div>
              <h2 className="text-3xl font-bold text-indigo-600">
                Bem-vindo, {usuario?.nome || "Paciente"}
              </h2>
              <p className="text-gray-500 mt-2">Acompanhe seus casos e encontre profissionais.</p>
            </div>

            <div className="w-full lg:w-[360px] border border-indigo-300 rounded-xl px-5 py-3 flex items-center justify-between">
              <input
                placeholder="Pesquisar"
                className="outline-none text-indigo-600 w-full"
              />
              <Search className="text-indigo-600" />
            </div>
          </div>

          {erro && <p className="text-red-600 font-bold mb-6">{erro}</p>}

          <div className="mb-6 shrink-0">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
              <h3 className="text-2xl font-bold text-indigo-600">
                Meus acompanhamentos
              </h3>
              <Link to="/psicologos" className="text-indigo-600 font-bold inline-flex items-center">
                Buscar psicologo
              </Link>
            </div>

            {acompanhamentos.length === 0 && casosPendentes.length === 0 && (
              <div className="border border-indigo-100 rounded-xl p-5 text-gray-600">
                <p className="font-bold text-indigo-600">Voce ainda nao tem acompanhamento ativo.</p>
                <p className="mt-2">Escolha um psicologo e envie seu caso para iniciar o processo.</p>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {[...acompanhamentosVisiveis, ...casosPendentesVisiveis].slice(0, 2).map((caso) => (
                caso.status === "aceito" ? (
                <article key={caso.id} className="border border-indigo-200 rounded-xl p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-green-600 flex items-center gap-2">
                        <CheckCircle size={16} />
                        Acompanhamento ativo
                      </p>
                      <h4 className="text-xl font-bold text-indigo-600 mt-2">
                        {caso.psicologo.usuario.nome}
                      </h4>
                      <p className="text-gray-500 mt-1">{caso.psicologo.especialidade}</p>
                    </div>
                    <UserAvatar usuario={caso.psicologo.usuario} size={42} />
                  </div>

                  <p className="text-gray-600 mt-3 line-clamp-1">{caso.titulo}</p>

                  <div className="flex flex-col sm:flex-row gap-3 mt-4">
                    <Link
                      to={`/chat/${caso.psicologo.id}`}
                      className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-bold flex items-center justify-center gap-2"
                    >
                      <MessageCircle size={18} />
                      Chat
                      {conversas.find(c => c.psicologoId === caso.psicologo.id)?.naoLidas > 0 && <span className="rounded-full bg-white text-indigo-700 px-2">{conversas.find(c => c.psicologoId === caso.psicologo.id).naoLidas}</span>}
                    </Link>
                    <Link
                      to={`/agenda/${caso.psicologo.id}`}
                      className="border border-indigo-300 text-indigo-600 px-4 py-2 rounded-lg font-bold flex items-center justify-center gap-2"
                    >
                      <Calendar size={18} />
                      Agenda
                    </Link>
                  </div>
                </article>
                ) : (
                <article key={caso.id} className="border border-yellow-200 bg-yellow-50 rounded-xl p-4">
                  <p className="text-sm font-bold text-yellow-700 flex items-center gap-2">
                    <Clock size={16} />
                    Aguardando aceite
                  </p>
                  <h4 className="text-xl font-bold text-indigo-600 mt-2">
                    {caso.psicologo.usuario.nome}
                  </h4>
                  <p className="text-gray-600 mt-3 line-clamp-2">{caso.titulo}</p>
                </article>
                )
              ))}
            </div>
          </div>

          <section className="flex-1 xl:min-h-0 flex flex-col">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4 shrink-0">
              <h3 className="text-2xl font-bold text-indigo-600">
                Psicologos recomendados
              </h3>
              <Link to="/psicologos" className="text-indigo-600 font-bold inline-flex items-center">
                Ver todos
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 xl:min-h-0">
              {psicologos.map((psicologo) => (
                <div
                  key={psicologo.id}
                  className="w-full min-h-0 border border-indigo-200 rounded-xl flex flex-col items-center justify-center text-center px-5 py-5"
                >
                  <UserAvatar usuario={{ ...psicologo.usuario, fotoUrl: psicologo.fotoUrl }} size={56} className="mb-3" />
                  <h4 className="text-lg font-bold text-indigo-600 line-clamp-1">{psicologo.usuario.nome}</h4>
                  <p className="text-gray-500 mt-2 line-clamp-1">{psicologo.especialidade}</p>
                  <Link
                    to={`/psicologos/${psicologo.id}`}
                    className="bg-indigo-600 text-white px-8 py-2 rounded-lg mt-4 flex items-center justify-center"
                  >
                    Ver Perfil
                  </Link>
                </div>
              ))}

              {psicologos.length === 0 && (
                <div className="md:col-span-2 border border-indigo-100 rounded-xl p-5 text-gray-600">
                  <p className="font-bold text-indigo-600">Nenhum psicologo recomendado agora.</p>
                  <p className="mt-2">Atualize a pagina ou tente novamente mais tarde.</p>
                </div>
              )}
            </div>
          </section>
        </section>

        <aside className="w-fit max-w-full self-start bg-indigo-600 text-white rounded-2xl p-6 sm:p-8 shrink-0">
          <h2 className="text-3xl font-bold mb-8">Menu</h2>

          <div className="flex flex-col">
            <Link
              to={primeiroAcompanhamento ? `/agenda/${primeiroAcompanhamento.psicologo.id}` : "/agenda"}
              className="border-t border-indigo-300 py-6 flex items-center gap-4"
            >
              <Calendar /> Agenda
            </Link>

            <Link
              to="/mensagens"
              className="border-t border-indigo-300 py-6 flex items-center gap-4"
            >
              <MessageCircle /> Bate-papo
              {conversas.some(c => c.naoLidas > 0) && <span className="rounded-full bg-white text-indigo-700 px-2">{conversas.reduce((total, c) => total + c.naoLidas, 0)}</span>}
            </Link>

            <Link
              to="/psicologos"
              className="border-t border-indigo-300 py-6 flex items-center gap-4"
            >
              <FileText /> Descrever caso
            </Link>
          </div>
        </aside>
      </main>
    </div>
  )
}
