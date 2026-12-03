import { useCallback, useEffect, useState } from "react"
import { Link, Navigate } from "react-router-dom"
import { ArrowLeft, Download, Edit3, FileArchive, Save, Search, Trash2, X } from "lucide-react"
import api from "../services/api"
import EmptyState from "../components/EmptyState"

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
  const [mensagem, setMensagem] = useState("")
  const [acaoCarregando, setAcaoCarregando] = useState(null)
  const [relatorioEditando, setRelatorioEditando] = useState(null)
  const [formEdicao, setFormEdicao] = useState({
    paciente: "",
    titulo: "",
    prioridade: "Media",
    conteudo: ""
  })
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

  function abrirEdicao(relatorio) {
    setErro("")
    setMensagem("")
    setRelatorioEditando(relatorio)
    setFormEdicao({
      paciente: relatorio.paciente,
      titulo: relatorio.titulo,
      prioridade: relatorio.prioridade,
      conteudo: relatorio.conteudo
    })
  }

  function fecharEdicao() {
    setRelatorioEditando(null)
    setFormEdicao({
      paciente: "",
      titulo: "",
      prioridade: "Media",
      conteudo: ""
    })
  }

  async function salvarEdicao(e) {
    e.preventDefault()
    setErro("")
    setMensagem("")

    if (!formEdicao.paciente.trim() || !formEdicao.titulo.trim() || !formEdicao.conteudo.trim()) {
      setErro("Preencha paciente, titulo e conteudo.")
      return
    }

    try {
      setAcaoCarregando(`editar-${relatorioEditando.id}`)
      await api.put(`/auth/psicologo/relatorios/${relatorioEditando.id}`, {
        paciente: formEdicao.paciente,
        titulo: formEdicao.titulo,
        conteudo: formEdicao.conteudo,
        prioridade: formEdicao.prioridade
      })
      setMensagem("Relatorio atualizado com sucesso.")
      fecharEdicao()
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
        {mensagem && <p className="text-green-600 font-bold mb-4">{mensagem}</p>}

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
          <EmptyState
            icon={FileArchive}
            titulo="Nenhum relatorio encontrado"
            texto="Os relatorios salvos aparecem aqui para baixar, editar ou apagar."
          />
        )}

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 mt-5">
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
                  onClick={() => abrirEdicao(relatorio)}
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

      {relatorioEditando && (
        <div className="fixed inset-0 bg-black/40 p-4 flex items-center justify-center">
          <form onSubmit={salvarEdicao} className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl font-bold text-indigo-600">Editar relatorio</h2>
                <p className="text-gray-600">Atualize as informacoes salvas na plataforma.</p>
              </div>
              <button
                type="button"
                onClick={fecharEdicao}
                className="border border-indigo-200 text-indigo-600 p-2 rounded-lg"
                title="Fechar"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <label>
                <p className="text-sm font-bold text-indigo-600 mb-2">Paciente</p>
                <input
                  value={formEdicao.paciente}
                  onChange={(e) => setFormEdicao((form) => ({ ...form, paciente: e.target.value }))}
                  className="w-full border border-indigo-200 rounded-lg px-4 py-3 outline-none"
                />
              </label>

              <label>
                <p className="text-sm font-bold text-indigo-600 mb-2">Titulo</p>
                <input
                  value={formEdicao.titulo}
                  onChange={(e) => setFormEdicao((form) => ({ ...form, titulo: e.target.value }))}
                  className="w-full border border-indigo-200 rounded-lg px-4 py-3 outline-none"
                />
              </label>

              <label>
                <p className="text-sm font-bold text-indigo-600 mb-2">Prioridade</p>
                <select
                  value={formEdicao.prioridade}
                  onChange={(e) => setFormEdicao((form) => ({ ...form, prioridade: e.target.value }))}
                  className="w-full border border-indigo-200 rounded-lg px-4 py-3 outline-none"
                >
                  <option value="Baixa">Baixa</option>
                  <option value="Media">Media</option>
                  <option value="Alta">Alta</option>
                  <option value="Urgente">Urgente</option>
                </select>
              </label>

              <label>
                <p className="text-sm font-bold text-indigo-600 mb-2">Conteudo</p>
                <textarea
                  rows={8}
                  value={formEdicao.conteudo}
                  onChange={(e) => setFormEdicao((form) => ({ ...form, conteudo: e.target.value }))}
                  className="w-full border border-indigo-200 rounded-lg px-4 py-3 outline-none resize-none"
                />
              </label>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mt-6">
              <button
                type="submit"
                disabled={acaoCarregando === `editar-${relatorioEditando.id}`}
                className="bg-indigo-600 text-white px-6 py-3 rounded-lg font-bold flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <Save size={18} />
                {acaoCarregando === `editar-${relatorioEditando.id}` ? "Salvando..." : "Salvar alteracoes"}
              </button>
              <button
                type="button"
                onClick={fecharEdicao}
                className="border border-indigo-300 text-indigo-600 px-6 py-3 rounded-lg font-bold flex items-center justify-center"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  )
}
