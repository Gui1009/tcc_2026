import { useCallback, useEffect, useState } from "react"
import { Link, Navigate } from "react-router-dom"
import { ArrowLeft, Check, FileText, Printer } from "lucide-react"
import api from "../services/api"

export default function PsicologoRelatorios() {
  const usuario = JSON.parse(localStorage.getItem("usuario"))
  const [paciente, setPaciente] = useState("")
  const [pacientesAtivos, setPacientesAtivos] = useState([])
  const [titulo, setTitulo] = useState("")
  const [prioridade, setPrioridade] = useState("Media")
  const [conteudo, setConteudo] = useState("")
  const [erro, setErro] = useState("")
  const [mensagem, setMensagem] = useState("")
  const [gerando, setGerando] = useState(false)
  const dataAtual = new Date().toLocaleDateString("pt-BR")

  const carregarPacientesAtendidos = useCallback(async () => {
    try {
      setErro("")
      const response = await api.get("/auth/psicologo/pacientes-ativos")
      const pacientes = response.data
        .sort((a, b) => a.nome.localeCompare(b.nome))

      setPacientesAtivos(pacientes)
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao carregar pacientes atendidos.")
    }
  }, [])

  useEffect(() => {
    if (["psicologo", "admin"].includes(usuario?.tipo)) {
      const primeiraCarga = setTimeout(carregarPacientesAtendidos, 0)

      return () => {
        clearTimeout(primeiraCarga)
      }
    }

    return undefined
  }, [carregarPacientesAtendidos, usuario?.tipo])

  if (!usuario || !["psicologo", "admin"].includes(usuario.tipo)) {
    return <Navigate to="/login" />
  }

  async function salvarRelatorio({ imprimir = false } = {}) {
    setErro("")
    setMensagem("")

    if (!paciente.trim() || !titulo.trim() || !conteudo.trim()) {
      setErro("Preencha paciente, titulo e conteudo.")
      return
    }

    try {
      setGerando(true)
      await api.post("/auth/psicologo/relatorios", {
        paciente,
        titulo,
        prioridade,
        conteudo
      })

      if (imprimir) {
        setMensagem("Relatorio salvo. A janela de PDF sera aberta.")
        setTimeout(() => {
          window.print()
        }, 100)
      } else {
        setMensagem("Relatorio salvo na plataforma.")
      }
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao gerar relatorio.")
    } finally {
      setGerando(false)
    }
  }

  async function imprimirRelatorio(e) {
    e.preventDefault()
    await salvarRelatorio({ imprimir: true })
  }

  return (
    <main className="min-h-screen bg-white">
      <header className="min-h-28 bg-indigo-600 text-white flex items-center justify-between gap-4 px-6 py-6 sm:px-10 print:hidden">
        <div>
          <h1 className="text-3xl font-bold">Relatorios</h1>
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
          <FileText size={56} />
        </div>
      </header>

      <section className="p-6 sm:p-10 print:p-0">
        <form onSubmit={imprimirRelatorio} className="max-w-2xl grid grid-cols-1 gap-4 print:hidden">
          <label>
            <p className="text-sm font-bold text-indigo-600 mb-2">Paciente</p>
            <select
              value={paciente}
              onChange={(e) => setPaciente(e.target.value)}
              className="w-full border border-indigo-200 rounded-lg px-4 py-3 outline-none"
            >
              <option value="">Selecione um paciente</option>
              {pacientesAtivos.map((pacienteAtivo) => (
                <option key={pacienteAtivo.id} value={pacienteAtivo.nome}>
                  {pacienteAtivo.nome}
                </option>
              ))}
            </select>
            {pacientesAtivos.length === 0 && (
              <p className="text-sm text-gray-500 mt-2">
                Nenhum paciente ativo encontrado.
              </p>
            )}
          </label>

          <label>
            <p className="text-sm font-bold text-indigo-600 mb-2">Titulo do relatorio</p>
            <input
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ex: Evolucao do acompanhamento"
              className="w-full border border-indigo-200 rounded-lg px-4 py-3 outline-none"
            />
          </label>

          <label>
            <p className="text-sm font-bold text-indigo-600 mb-2">Prioridade</p>
            <select
              value={prioridade}
              onChange={(e) => setPrioridade(e.target.value)}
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
              value={conteudo}
              onChange={(e) => setConteudo(e.target.value)}
              rows={10}
              placeholder="Escreva as observacoes do atendimento."
              className="w-full border border-indigo-200 rounded-lg px-4 py-3 outline-none resize-none"
            />
          </label>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => salvarRelatorio()}
              disabled={gerando}
              className="bg-green-600 text-white px-8 py-3 rounded-lg font-bold flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Check size={18} />
              {gerando ? "Salvando..." : "Feito"}
            </button>
            <button
              type="submit"
              disabled={gerando}
              className="border border-indigo-300 text-indigo-600 px-8 py-3 rounded-lg font-bold flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Printer size={18} />
              {gerando ? "Gerando..." : "Gerar PDF"}
            </button>
          </div>

          {erro && <p className="text-red-600 font-bold">{erro}</p>}
          {mensagem && <p className="text-green-600 font-bold">{mensagem}</p>}
        </form>

        <article className="hidden print:block print:border-0 print:p-0">
          <p className="text-sm font-bold text-gray-500">Relatorio psicologico</p>
          <h2 className="text-2xl font-bold text-indigo-600 mt-2">
            {titulo || "Titulo do relatorio"}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6 text-gray-600">
            <p><strong>Paciente:</strong> {paciente || "Nome do paciente"}</p>
            <p><strong>Data:</strong> {dataAtual}</p>
            <p><strong>Profissional:</strong> {usuario.nome}</p>
            <p><strong>Prioridade:</strong> {prioridade}</p>
          </div>
          <p className="text-gray-700 whitespace-pre-wrap mt-8 leading-relaxed">
            {conteudo || "O conteudo do relatorio aparecera aqui conforme for escrito."}
          </p>
        </article>
      </section>
    </main>
  )
}
