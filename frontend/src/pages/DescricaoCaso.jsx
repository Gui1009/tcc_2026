import { useEffect, useState } from "react"
import { Link, Navigate, useParams } from "react-router-dom"
import { FileText } from "lucide-react"
import api from "../services/api"
import LoadingState from "../components/LoadingState"
import UserAvatar from "../components/UserAvatar"

export default function DescricaoCaso() {
  const usuario = JSON.parse(localStorage.getItem("usuario"))
  const { psicologoId } = useParams()
  const [psicologo, setPsicologo] = useState(null)
  const [titulo, setTitulo] = useState("")
  const [descricao, setDescricao] = useState("")
  const [mensagem, setMensagem] = useState("")
  const [erro, setErro] = useState("")
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    async function carregarPsicologo() {
      try {
        const response = await api.get(`/auth/psicologos/${psicologoId}`)
        setPsicologo(response.data)
      } catch (error) {
        setErro(error.response?.data?.mensagem || "Psicologo nao encontrado.")
      }
    }

    if (["paciente", "candidato", "admin"].includes(usuario?.tipo)) {
      carregarPsicologo()
    }
  }, [psicologoId, usuario?.tipo])

  if (!usuario || !["paciente", "candidato", "admin"].includes(usuario.tipo)) {
    return <Navigate to="/login" />
  }

  if (erro) {
    return <Navigate to="/psicologos" />
  }

  if (!psicologo) {
    return <LoadingState texto="Carregando psicologo..." />
  }

  async function enviarCaso(e) {
    e.preventDefault()
    setMensagem("")
    setErro("")

    if (!titulo.trim() || !descricao.trim()) {
      setErro("Preencha o titulo e a descricao do caso.")
      return
    }

    try {
      setEnviando(true)
      await api.post("/auth/casos", {
        titulo,
        descricao,
        psicologoId: psicologo.id
      })

      setTitulo("")
      setDescricao("")
      setMensagem("Caso enviado para analise do psicologo.")
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao enviar caso.")
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="min-h-screen bg-white">
      <header className="min-h-28 bg-indigo-600 text-white flex items-center justify-between gap-4 px-6 py-6 sm:px-10">
        <h1 className="text-3xl font-bold">Descrever caso</h1>
        <FileText size={56} />
      </header>

      <section className="p-6 sm:p-10 max-w-3xl">
        <div className="flex items-center gap-4 mb-8 text-indigo-600">
          <UserAvatar usuario={{ ...psicologo.usuario, fotoUrl: psicologo.fotoUrl }} size={42} />
          <h2 className="text-2xl font-bold">{psicologo.usuario.nome}</h2>
        </div>

        <form onSubmit={enviarCaso} className="flex flex-col gap-5">
          <input
            placeholder="Titulo do caso"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            className="border border-indigo-200 rounded-lg px-4 py-3 outline-none"
          />

          <textarea
            placeholder="Conte o que esta acontecendo"
            rows={8}
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            className="border border-indigo-200 rounded-lg px-4 py-3 outline-none resize-none"
          />

          {erro && <p className="text-red-600 font-bold">{erro}</p>}
          {mensagem && <p className="text-green-600 font-bold">{mensagem}</p>}

          <div className="flex flex-col sm:flex-row gap-4">
            <button
              type="submit"
              disabled={enviando}
              className="bg-indigo-600 text-white px-8 py-3 rounded-lg font-bold flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {enviando ? "Enviando..." : "Enviar caso"}
            </button>
            <Link
              to={`/psicologos/${psicologo.id}`}
              className="border border-indigo-300 text-indigo-600 px-8 py-3 rounded-lg font-bold flex items-center justify-center"
            >
              Sair
            </Link>
          </div>
        </form>
      </section>
    </main>
  )
}
