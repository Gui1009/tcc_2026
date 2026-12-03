import { useCallback, useEffect, useState } from "react"
import { Link, Navigate } from "react-router-dom"
import { Check, RefreshCw, Search, Shield, Trash2, X } from "lucide-react"
import api from "../services/api"
import EmptyState from "../components/EmptyState"

export default function AdminSolicitacoes() {
  const usuario = JSON.parse(localStorage.getItem("usuario"))
  const tipoUsuario = usuario?.tipo
  const [solicitacoes, setSolicitacoes] = useState([])
  const [busca, setBusca] = useState("")
  const [mensagem, setMensagem] = useState("")
  const [erro, setErro] = useState("")
  const [acaoCarregando, setAcaoCarregando] = useState(null)
  const solicitacoesFiltradas = solicitacoes.filter((solicitacao) => {
    const termo = busca.toLowerCase()

    return (
      solicitacao.usuario.nome.toLowerCase().includes(termo) ||
      solicitacao.usuario.email.toLowerCase().includes(termo) ||
      solicitacao.crp.toLowerCase().includes(termo)
    )
  })

  const carregarSolicitacoes = useCallback(async () => {
    setErro("")

    try {
      const response = await api.get("/auth/solicitacoes-psicologo")
      setSolicitacoes(response.data)
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao carregar solicitacoes.")
    }
  }, [])

  useEffect(() => {
    if (tipoUsuario !== "admin") {
      return undefined
    }

    const primeiraCarga = setTimeout(carregarSolicitacoes, 0)
    const atualizacao = setInterval(carregarSolicitacoes, 10000)

    return () => {
      clearTimeout(primeiraCarga)
      clearInterval(atualizacao)
    }
  }, [carregarSolicitacoes, tipoUsuario])

  if (!usuario || tipoUsuario !== "admin") {
    return <Navigate to="/login" />
  }

  async function aprovarSolicitacao(id) {
    setErro("")
    setMensagem("")
    setAcaoCarregando(`aprovar-${id}`)

    try {
      await api.put(`/auth/solicitacoes-psicologo/${id}/aprovar`)
      setMensagem("Solicitacao aprovada.")
      await carregarSolicitacoes()
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao aprovar solicitacao.")
    } finally {
      setAcaoCarregando(null)
    }
  }

  async function recusarSolicitacao(id) {
    setErro("")
    setMensagem("")
    setAcaoCarregando(`recusar-${id}`)

    try {
      await api.put(`/auth/solicitacoes-psicologo/${id}/recusar`)
      setMensagem("Solicitacao recusada.")
      await carregarSolicitacoes()
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao recusar solicitacao.")
    } finally {
      setAcaoCarregando(null)
    }
  }

  async function excluirSolicitacao(id) {
    const confirmar = window.confirm("Deseja excluir esta solicitacao?")

    if (!confirmar) {
      return
    }

    setErro("")
    setMensagem("")
    setAcaoCarregando(`excluir-${id}`)

    try {
      await api.delete(`/auth/solicitacoes-psicologo/${id}`)
      setMensagem("Solicitacao excluida.")
      await carregarSolicitacoes()
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao excluir solicitacao.")
    } finally {
      setAcaoCarregando(null)
    }
  }

  return (
    <main className="min-h-screen bg-white">
      <header className="min-h-28 bg-indigo-600 text-white flex items-center justify-between gap-4 px-6 py-6 sm:px-10">
        <div>
          <h1 className="text-3xl font-bold">Solicitacoes</h1>
          <p className="font-bold">Analise de cadastros profissionais</p>
        </div>
        <Shield size={56} />
      </header>

      <section className="p-6 sm:p-10">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-8">
          <div className="border border-indigo-200 rounded-lg px-4 py-3 flex items-center gap-3 max-w-xl w-full">
            <Search size={20} className="text-indigo-600" />
            <input
              placeholder="Pesquisar por nome, email ou CRP"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="outline-none w-full text-indigo-600"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 w-full lg:w-auto">
            <button
              type="button"
              onClick={carregarSolicitacoes}
              className="border border-indigo-300 text-indigo-600 px-5 py-3 rounded-lg font-bold flex items-center justify-center gap-2"
            >
              <RefreshCw size={18} />
              Atualizar
            </button>
            <Link
              to="/admin"
              className="bg-indigo-600 text-white px-5 py-3 rounded-lg font-bold flex items-center justify-center"
            >
              Sair
            </Link>
          </div>
        </div>

        {erro && <p className="text-red-600 font-bold mb-4">{erro}</p>}
        {mensagem && <p className="text-green-600 font-bold mb-4">{mensagem}</p>}
        {solicitacoesFiltradas.length === 0 && (
          <EmptyState
            icon={Shield}
            titulo="Nenhuma solicitacao encontrada"
            texto="Quando houver novos cadastros profissionais, eles aparecerao aqui."
          />
        )}

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 mt-5">
          {solicitacoesFiltradas.map((solicitacao) => (
            <article
              key={solicitacao.id}
              className="border border-indigo-100 rounded-lg p-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-indigo-600">
                    {solicitacao.usuario.nome}
                  </h2>
                  <p className="text-gray-500">{solicitacao.usuario.email}</p>
                </div>
                <span className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-lg font-bold">
                  {solicitacao.status}
                </span>
              </div>

              <div className="mt-4 text-gray-600">
                <p><strong>Especialidade:</strong> {solicitacao.especialidade}</p>
                <p><strong>Experiencia:</strong> {solicitacao.experiencia} anos</p>
                <p><strong>CRP:</strong> {solicitacao.crp}</p>
                <p className="mt-2">{solicitacao.biografia}</p>
              </div>

              <div className="flex flex-wrap gap-3 mt-5">
                {solicitacao.status === "pendente" && (
                  <>
                    <button
                      type="button"
                      onClick={() => aprovarSolicitacao(solicitacao.id)}
                      disabled={acaoCarregando === `aprovar-${solicitacao.id}`}
                      className="bg-green-600 text-white px-4 py-2 rounded-lg font-bold flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      <Check size={18} />
                      {acaoCarregando === `aprovar-${solicitacao.id}` ? "Aprovando..." : "Aprovar"}
                    </button>
                    <button
                      type="button"
                      onClick={() => recusarSolicitacao(solicitacao.id)}
                      disabled={acaoCarregando === `recusar-${solicitacao.id}`}
                      className="bg-red-600 text-white px-4 py-2 rounded-lg font-bold flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      <X size={18} />
                      {acaoCarregando === `recusar-${solicitacao.id}` ? "Recusando..." : "Recusar"}
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => excluirSolicitacao(solicitacao.id)}
                  disabled={acaoCarregando === `excluir-${solicitacao.id}`}
                  className="border border-red-300 text-red-600 px-4 py-2 rounded-lg font-bold flex items-center justify-center gap-2 cursor-pointer transition-all duration-200 hover:bg-red-600 hover:text-white hover:border-red-600 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <Trash2 size={18} />
                  {acaoCarregando === `excluir-${solicitacao.id}` ? "Excluindo..." : "Excluir"}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}
