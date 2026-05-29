import { useCallback, useEffect, useState } from "react"
import { Calendar, CheckCircle, Clock, FileText, LogOut, MessageCircle, Search, User } from "lucide-react"
import { Link, Navigate, useNavigate } from "react-router-dom"
import api from "../services/api"

export default function PacienteHome() {
  const navigate = useNavigate()
  const usuario = JSON.parse(localStorage.getItem("usuario"))
  const [psicologos, setPsicologos] = useState([])
  const [casos, setCasos] = useState([])
  const [erro, setErro] = useState("")
  const acompanhamentos = casos.filter((caso) => caso.status === "aceito")
  const casosPendentes = casos.filter((caso) => caso.status === "pendente")
  const primeiroAcompanhamento = acompanhamentos[0]

  const carregarDadosPaciente = useCallback(async () => {
    try {
      const [psicologosResponse, casosResponse] = await Promise.all([
        api.get("/auth/psicologos"),
        api.get("/auth/paciente/casos")
      ])

      setPsicologos(psicologosResponse.data.slice(0, 2))
      setCasos(casosResponse.data)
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

  function sair() {
    localStorage.removeItem("token")
    localStorage.removeItem("usuario")
    navigate("/login")
  }

  return (
    <div className="min-h-screen bg-white">
      <header className="min-h-36 bg-indigo-600 flex items-center justify-between gap-4 px-6 py-6 sm:px-12 text-white">
        <h1 className="text-3xl sm:text-4xl font-bold">Nome Empresa</h1>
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
          <User size={70} />
        </div>
      </header>

      <main className="p-6 sm:p-12 flex flex-col xl:flex-row gap-8 xl:gap-12">
        <section className="flex-1">
          <div className="w-full max-w-[420px] border border-indigo-300 rounded-xl px-5 py-3 flex items-center justify-between mb-10 sm:mb-16">
            <input
              placeholder="Pesquisar"
              className="outline-none text-indigo-600 w-full"
            />
            <Search className="text-indigo-600" />
          </div>

          <h2 className="text-3xl font-bold text-indigo-600 mb-10">
            Bem-vindo, {usuario?.nome || "Paciente"}
          </h2>

          {erro && <p className="text-red-600 font-bold mb-6">{erro}</p>}

          <div className="mb-10">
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
              {acompanhamentos.map((caso) => (
                <article key={caso.id} className="border border-indigo-200 rounded-xl p-5">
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
                    <User className="text-indigo-600" size={42} />
                  </div>

                  <p className="text-gray-600 mt-4 line-clamp-2">{caso.titulo}</p>

                  <div className="flex flex-col sm:flex-row gap-3 mt-5">
                    <Link
                      to={`/chat/${caso.psicologo.id}`}
                      className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-bold flex items-center justify-center gap-2"
                    >
                      <MessageCircle size={18} />
                      Chat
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
              ))}

              {casosPendentes.map((caso) => (
                <article key={caso.id} className="border border-yellow-200 bg-yellow-50 rounded-xl p-5">
                  <p className="text-sm font-bold text-yellow-700 flex items-center gap-2">
                    <Clock size={16} />
                    Aguardando aceite
                  </p>
                  <h4 className="text-xl font-bold text-indigo-600 mt-2">
                    {caso.psicologo.usuario.nome}
                  </h4>
                  <p className="text-gray-600 mt-3">{caso.titulo}</p>
                </article>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
            <h3 className="text-2xl font-bold text-indigo-600">
              Psicologos recomendados
            </h3>
            <Link to="/psicologos" className="text-indigo-600 font-bold inline-flex items-center">
              Ver todos
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-10">
            {psicologos.map((psicologo) => (
              <div
                key={psicologo.id}
                className="w-full min-h-80 border border-indigo-200 rounded-xl flex flex-col items-center justify-center text-center px-5 py-8"
              >
                <User size={80} className="text-indigo-600 mb-4" />
                <h4 className="text-xl font-bold text-indigo-600">{psicologo.usuario.nome}</h4>
                <p className="text-gray-500 mt-3">{psicologo.especialidade}</p>
                <Link
                  to={`/psicologos/${psicologo.id}`}
                  className="bg-indigo-600 text-white px-8 py-2 rounded-lg mt-6 flex items-center justify-center"
                >
                  Ver Perfil
                </Link>
              </div>
            ))}
          </div>
        </section>

        <aside className="w-full xl:w-80 bg-indigo-600 text-white rounded-2xl p-6 sm:p-8">
          <h2 className="text-3xl font-bold mb-8">Menu</h2>

          <Link
            to={primeiroAcompanhamento ? `/agenda/${primeiroAcompanhamento.psicologo.id}` : "/psicologos"}
            className="border-t border-indigo-300 py-6 flex items-center gap-4"
          >
            <Calendar /> Agenda
          </Link>

          <Link
            to={primeiroAcompanhamento ? `/chat/${primeiroAcompanhamento.psicologo.id}` : "/psicologos"}
            className="border-t border-indigo-300 py-6 flex items-center gap-4"
          >
            <MessageCircle /> Bate-papo
          </Link>

          <Link
            to="/psicologos"
            className="border-t border-indigo-300 py-6 flex items-center gap-4"
          >
            <FileText /> Descrever caso
          </Link>
        </aside>
      </main>
    </div>
  )
}
