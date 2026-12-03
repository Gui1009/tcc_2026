import { useCallback, useEffect, useState } from "react"
import { Link, Navigate } from "react-router-dom"
import { Archive, ArrowLeft, Check, ClipboardList, X } from "lucide-react"
import api from "../services/api"
import EmptyState from "../components/EmptyState"
import UserAvatar from "../components/UserAvatar"

export default function PsicologoCasos() {
  const usuario = JSON.parse(localStorage.getItem("usuario"))
  const [casos, setCasos] = useState([])
  const [aba, setAba] = useState("pendentes")
  const [erro, setErro] = useState("")
  const [acaoCarregando, setAcaoCarregando] = useState(null)
  const casosPendentes = casos.filter((caso) => caso.status === "pendente")
  const casosAtivos = casos.filter((caso) => caso.status === "aceito")
  const casosArquivados = casos.filter((caso) => ["arquivado", "recusado"].includes(caso.status))
  const casosVisiveis = {
    pendentes: casosPendentes,
    ativos: casosAtivos,
    arquivados: casosArquivados
  }[aba]

  const carregarCasos = useCallback(async () => {
    try {
      const response = await api.get("/auth/psicologo/casos")
      setCasos(response.data)
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao carregar casos.")
    }
  }, [])

  useEffect(() => {
    if (["psicologo", "admin"].includes(usuario?.tipo)) {
      const primeiraCarga = setTimeout(carregarCasos, 0)
      const timer = setInterval(carregarCasos, 10000)

      return () => {
        clearTimeout(primeiraCarga)
        clearInterval(timer)
      }
    }

    return undefined
  }, [carregarCasos, usuario?.tipo])

  if (!usuario || !["psicologo", "admin"].includes(usuario.tipo)) {
    return <Navigate to="/login" />
  }

  async function atualizarStatus(id, status) {
    try {
      setAcaoCarregando(`${status}-${id}`)
      await api.put(`/auth/psicologo/casos/${id}/status`, { status })
      await carregarCasos()
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao atualizar caso.")
    } finally {
      setAcaoCarregando(null)
    }
  }

  async function atualizarPrioridade(id, urgencia) {
    try {
      setAcaoCarregando(`prioridade-${id}`)
      await api.put(`/auth/psicologo/casos/${id}/prioridade`, { urgencia })
      await carregarCasos()
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao atualizar prioridade.")
    } finally {
      setAcaoCarregando(null)
    }
  }

  return (
    <main className="min-h-screen bg-white">
      <header className="min-h-28 bg-indigo-600 text-white flex items-center justify-between gap-4 px-6 py-6 sm:px-10">
        <div>
          <h1 className="text-3xl font-bold">Casos recebidos</h1>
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
          <ClipboardList size={56} />
        </div>
      </header>

      <section className="p-6 sm:p-10">
        {erro && <p className="text-red-600 font-bold mb-4">{erro}</p>}
        <div className="flex flex-wrap gap-3 mb-6">
          <button
            type="button"
            onClick={() => setAba("pendentes")}
            className={`px-4 py-2 rounded-lg font-bold border ${aba === "pendentes" ? "bg-indigo-600 text-white border-indigo-600" : "border-indigo-200 text-indigo-600"}`}
          >
            Pendentes ({casosPendentes.length})
          </button>
          <button
            type="button"
            onClick={() => setAba("ativos")}
            className={`px-4 py-2 rounded-lg font-bold border ${aba === "ativos" ? "bg-indigo-600 text-white border-indigo-600" : "border-indigo-200 text-indigo-600"}`}
          >
            Ativos ({casosAtivos.length})
          </button>
          <button
            type="button"
            onClick={() => setAba("arquivados")}
            className={`px-4 py-2 rounded-lg font-bold border ${aba === "arquivados" ? "bg-indigo-600 text-white border-indigo-600" : "border-indigo-200 text-indigo-600"}`}
          >
            Arquivados ({casosArquivados.length})
          </button>
        </div>

        {casosVisiveis.length === 0 && (
          <EmptyState
            icon={ClipboardList}
            titulo={aba === "pendentes" ? "Nenhum caso pendente" : aba === "ativos" ? "Nenhum caso ativo" : "Nenhum caso arquivado"}
            texto={aba === "pendentes" ? "Quando pacientes enviarem casos para voce, eles aparecerao aqui." : aba === "ativos" ? "Casos aceitos aparecem aqui como acompanhamentos ativos." : "Casos recusados ou encerrados ficam guardados aqui."}
          />
        )}

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 mt-5">
        {casosVisiveis.map((caso) => (
          <article key={caso.id} className="border border-indigo-100 rounded-lg p-5">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div className="flex items-center gap-3">
                <UserAvatar usuario={caso.pacienteUsuario} size={48} />
                <div>
                <h2 className="text-xl font-bold text-indigo-600">{caso.titulo}</h2>
                <p className="text-gray-500 font-bold mt-1">{caso.pacienteUsuario.nome}</p>
                </div>
              </div>
              <span className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-lg font-bold w-fit">
                {caso.status}
              </span>
            </div>

            <p className="text-gray-600 mt-4">{caso.descricao}</p>
            <div className="mt-4 border border-indigo-100 rounded-lg p-4">
              <p className="text-sm font-bold text-indigo-600 mb-2">Prioridade de resposta</p>
              {caso.status === "pendente" ? (
                <>
                  <select
                    value={caso.urgencia}
                    onChange={(e) => atualizarPrioridade(caso.id, e.target.value)}
                    disabled={acaoCarregando === `prioridade-${caso.id}`}
                    className="w-full border border-indigo-200 rounded-lg px-4 py-3 outline-none text-indigo-600 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <option value="Baixa">Baixa</option>
                    <option value="Media">Media</option>
                    <option value="Alta">Alta</option>
                    <option value="Urgente">Urgente</option>
                  </select>
                  <p className="text-sm text-gray-500 mt-2">
                    Triagem interna para organizar contato inicial. Nao representa diagnostico.
                  </p>
                </>
              ) : (
                <p className="text-gray-600">{caso.urgencia}</p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mt-5">
              {caso.status === "pendente" && (
                <>
                  <button
                    type="button"
                    onClick={() => atualizarStatus(caso.id, "aceito")}
                    disabled={acaoCarregando === `aceito-${caso.id}`}
                    className="bg-green-600 text-white px-4 py-2 rounded-lg font-bold flex items-center justify-center gap-2 transition-transform active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <Check size={18} />
                    {acaoCarregando === `aceito-${caso.id}` ? "Aceitando..." : "Aceitar"}
                  </button>
                  <button
                    type="button"
                    onClick={() => atualizarStatus(caso.id, "recusado")}
                    disabled={acaoCarregando === `recusado-${caso.id}`}
                    className="border border-red-300 text-red-600 px-4 py-2 rounded-lg font-bold flex items-center justify-center gap-2 transition-all duration-200 hover:bg-red-600 hover:text-white active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <X size={18} />
                    {acaoCarregando === `recusado-${caso.id}` ? "Recusando..." : "Recusar"}
                  </button>
                </>
              )}
              {caso.status === "aceito" && (
                <button
                  type="button"
                  onClick={() => atualizarStatus(caso.id, "arquivado")}
                  disabled={acaoCarregando === `arquivado-${caso.id}`}
                  className="border border-indigo-300 text-indigo-600 px-4 py-2 rounded-lg font-bold flex items-center justify-center gap-2 transition-all duration-200 hover:bg-indigo-600 hover:text-white active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <Archive size={18} />
                  {acaoCarregando === `arquivado-${caso.id}` ? "Arquivando..." : "Arquivar caso"}
                </button>
              )}
            </div>
          </article>
        ))}
        </div>
      </section>
    </main>
  )
}
