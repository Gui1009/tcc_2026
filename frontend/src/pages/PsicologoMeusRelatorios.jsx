import { useCallback, useEffect, useState } from "react"
import { Link, Navigate } from "react-router-dom"
import { ArrowLeft, Download, Edit3, FileArchive, Search, Trash2 } from "lucide-react"
import api from "../services/api"

function formatarData(data) {
  return new Date(data).toLocaleDateString("pt-BR")
}

export default function PsicologoMeusRelatorios() {
  const usuario = JSON.parse(localStorage.getItem("usuario"))
  const [relatorios, setRelatorios] = useState([])
  const [buscaNome, setBuscaNome] = useState("")
  const [buscaData, setBuscaData] = useState("")
  const [buscaPrioridade, setBuscaPrioridade] = useState("")
  const [erro, setErro] = useState("")
  const [acaoCarregando, setAcaoCarregando] = useState(null)
  const relatoriosFiltrados = relatorios.filter((relatorio) => {
    const nomeConfere = relatorio.paciente
      .toLowerCase()
      .includes(buscaNome.toLowerCase())
    const dataConfere = formatarData(relatorio.criadoEm).includes(buscaData)
    const prioridadeConfere = !buscaPrioridade || relatorio.prioridade === buscaPrioridade

    return nomeConfere && dataConfere && prioridadeConfere
  })

  const carregarRelatorios = useCallback(async () => {
    try {
      const response = await api.get("/auth/psicologo/relatorios")
      setRelatorios(response.data)
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao carregar relatorios.")
    }
  }, [])

  useEffect(() => {
    if (["psicologo", "admin"].includes(usuario?.tipo)) {
      const primeiraCarga = setTimeout(carregarRelatorios, 0)
      const atualizacao = setInterval(carregarRelatorios, 15000)

      return () => {
        clearTimeout(primeiraCarga)
        clearInterval(atualizacao)
      }
    }

    return undefined
  }, [carregarRelatorios, usuario?.tipo])

  if (!usuario || !["psicologo", "admin"].includes(usuario.tipo)) {
    return <Navigate to="/login" />
  }

  function baixarRelatorio(relatorio) {
    const conteudoArquivo = [
      "Relatorio psicologico",
      `Titulo: ${relatorio.titulo}`,
      `Paciente: ${relatorio.paciente}`,
      `Profissional: ${usuario.nome}`,
      `Data: ${formatarData(relatorio.criadoEm)}`,
      `Prioridade: ${relatorio.prioridade}`,
      "",
      relatorio.conteudo
    ].join("\n")
    const arquivo = new Blob([conteudoArquivo], { type: "text/plain;charset=utf-8" })
    const url = URL.createObjectURL(arquivo)
    const link = document.createElement("a")

    link.href = url
    link.download = `${relatorio.titulo.toLowerCase().replaceAll(" ", "-")}.txt`
    link.click()
    URL.revokeObjectURL(url)
  }

  async function apagarRelatorio(id) {
    const confirmar = window.confirm("Deseja apagar este relatorio?")

    if (!confirmar) {
      return
    }

    try {
      setAcaoCarregando(`apagar-${id}`)
      await api.delete(`/auth/psicologo/relatorios/${id}`)
      await carregarRelatorios()
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao apagar relatorio.")
    } finally {
      setAcaoCarregando(null)
    }
  }

  async function editarRelatorio(relatorioEditado) {
    const paciente = window.prompt("Nome do paciente", relatorioEditado.paciente)
    const titulo = window.prompt("Titulo do relatorio", relatorioEditado.titulo)
    const prioridade = window.prompt("Prioridade: Baixa, Media, Alta ou Urgente", relatorioEditado.prioridade)
    const conteudo = window.prompt("Conteudo do relatorio", relatorioEditado.conteudo)
    const prioridadesPermitidas = ["Baixa", "Media", "Alta", "Urgente"]

    if (!paciente || !titulo || !prioridade || !conteudo) {
      return
    }

    if (!prioridadesPermitidas.includes(prioridade)) {
      setErro("Prioridade invalida. Use Baixa, Media, Alta ou Urgente.")
      return
    }

    try {
      setAcaoCarregando(`editar-${relatorioEditado.id}`)
      await api.put(`/auth/psicologo/relatorios/${relatorioEditado.id}`, {
        paciente,
        titulo,
        conteudo,
        prioridade
      })
      await carregarRelatorios()
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao editar relatorio.")
    } finally {
      setAcaoCarregando(null)
    }
  }

  return (
    <main className="min-h-screen bg-white">
      <header className="min-h-28 bg-indigo-600 text-white flex items-center justify-between gap-4 px-6 py-6 sm:px-10">
        <div>
          <h1 className="text-3xl font-bold">Meus relatorios</h1>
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
          <FileArchive size={56} />
        </div>
      </header>

      <section className="p-6 sm:p-10">
        {erro && <p className="text-red-600 font-bold mb-4">{erro}</p>}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
          <label className="border border-indigo-200 rounded-lg px-4 py-3 flex items-center gap-3">
            <Search size={20} className="text-indigo-600" />
            <input
              value={buscaNome}
              onChange={(e) => setBuscaNome(e.target.value)}
              placeholder="Buscar por nome do paciente"
              className="outline-none w-full text-indigo-600"
            />
          </label>

          <label className="border border-indigo-200 rounded-lg px-4 py-3 flex items-center gap-3">
            <Search size={20} className="text-indigo-600" />
            <input
              value={buscaData}
              onChange={(e) => setBuscaData(e.target.value)}
              placeholder="Buscar por data. Ex: 20/05/2026"
              className="outline-none w-full text-indigo-600"
            />
          </label>

          <label className="border border-indigo-200 rounded-lg px-4 py-3 flex items-center gap-3">
            <Search size={20} className="text-indigo-600" />
            <select
              value={buscaPrioridade}
              onChange={(e) => setBuscaPrioridade(e.target.value)}
              className="outline-none w-full text-indigo-600"
            >
              <option value="">Todas as prioridades</option>
              <option value="Baixa">Baixa</option>
              <option value="Media">Media</option>
              <option value="Alta">Alta</option>
              <option value="Urgente">Urgente</option>
            </select>
          </label>
        </div>

        {relatoriosFiltrados.length === 0 && (
          <p className="text-gray-600 font-bold">Nenhum relatorio encontrado.</p>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {relatoriosFiltrados.map((relatorio) => (
            <article key={relatorio.id} className="border border-indigo-100 rounded-lg p-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <p className="text-sm font-bold text-gray-500">{formatarData(relatorio.criadoEm)}</p>
                <span className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-lg font-bold w-fit">
                  {relatorio.prioridade}
                </span>
              </div>
              <h2 className="text-xl font-bold text-indigo-600 mt-2">{relatorio.titulo}</h2>
              <p className="text-gray-600 mt-2">
                <strong>Paciente:</strong> {relatorio.paciente}
              </p>
              <p className="text-gray-600 mt-4 line-clamp-3">{relatorio.conteudo}</p>

              <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 mt-5">
                <button
                  type="button"
                  onClick={() => baixarRelatorio(relatorio)}
                  className="border border-indigo-300 text-indigo-600 px-4 py-2 rounded-lg font-bold flex items-center justify-center gap-2 transition-colors hover:bg-indigo-600 hover:text-white"
                >
                  <Download size={18} />
                  Baixar
                </button>
                <button
                  type="button"
                  onClick={() => editarRelatorio(relatorio)}
                  disabled={acaoCarregando === `editar-${relatorio.id}`}
                  className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-bold flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <Edit3 size={18} />
                  {acaoCarregando === `editar-${relatorio.id}` ? "Editando..." : "Editar"}
                </button>
                <button
                  type="button"
                  onClick={() => apagarRelatorio(relatorio.id)}
                  disabled={acaoCarregando === `apagar-${relatorio.id}`}
                  className="bg-red-600 text-white px-4 py-2 rounded-lg font-bold flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <Trash2 size={18} />
                  {acaoCarregando === `apagar-${relatorio.id}` ? "Apagando..." : "Apagar"}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}
