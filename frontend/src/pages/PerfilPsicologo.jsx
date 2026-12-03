import { useCallback, useEffect, useState } from "react"
import { Link, Navigate, useParams } from "react-router-dom"
import { ArrowLeft, Calendar, FileText, MessageCircle, Trash2 } from "lucide-react"
import api from "../services/api"
import LoadingState from "../components/LoadingState"
import UserAvatar from "../components/UserAvatar"
import UserAvatarLink from "../components/UserAvatarLink"

function urlArquivo(caminho) {
  if (!caminho) return ""
  return `http://localhost:3000${caminho}`
}

export default function PerfilPsicologo() {
  const usuario = JSON.parse(localStorage.getItem("usuario"))
  const { id } = useParams()
  const [psicologo, setPsicologo] = useState(null)
  const [erro, setErro] = useState("")
  const [acaoCarregando, setAcaoCarregando] = useState(null)

  const carregarPerfil = useCallback(async () => {
    try {
      const response = await api.get(`/auth/psicologos/${id}`)
      setPsicologo(response.data)
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao carregar perfil.")
    }
  }, [id])

  useEffect(() => {
    if (["paciente", "candidato", "admin"].includes(usuario?.tipo)) {
      const primeiraCarga = setTimeout(carregarPerfil, 0)
      const atualizacao = setInterval(carregarPerfil, 12000)

      return () => {
        clearTimeout(primeiraCarga)
        clearInterval(atualizacao)
      }
    }

    return undefined
  }, [carregarPerfil, usuario?.tipo])

  if (!usuario || !["paciente", "candidato", "admin"].includes(usuario.tipo)) {
    return <Navigate to="/login" />
  }

  if (erro) {
    return <Navigate to="/psicologos" />
  }

  if (!psicologo) {
    return <LoadingState texto="Carregando perfil..." />
  }

  async function excluirPostagem(postagemId) {
    const confirmar = window.confirm("Deseja excluir esta postagem?")

    if (!confirmar) {
      return
    }

    setAcaoCarregando(`excluir-postagem-${postagemId}`)

    try {
      await api.delete(`/auth/psicologo/postagens/${postagemId}`)
      await carregarPerfil()
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao excluir postagem.")
    } finally {
      setAcaoCarregando(null)
    }
  }

  return (
    <main className="min-h-screen bg-white">
      <header className="min-h-28 bg-indigo-600 text-white flex items-center justify-between gap-4 px-6 py-6 sm:px-10">
        <h1 className="text-3xl font-bold">Perfil</h1>
        <div className="flex items-center gap-4">
          <Link
            to={usuario.tipo === "admin" ? "/admin" : "/paciente"}
            className="border border-white text-white px-4 py-2 rounded-lg font-bold flex items-center justify-center gap-2 transition-all duration-200 hover:bg-white hover:text-indigo-600 active:scale-95"
          >
            <ArrowLeft size={18} />
            Sair
          </Link>
          <UserAvatarLink usuario={usuario} size={56} />
        </div>
      </header>

      <section className="p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-10">
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-6 mb-8">
            <UserAvatar usuario={{ ...psicologo.usuario, fotoUrl: psicologo.fotoUrl }} size={112} className="shrink-0" />
            <div>
              <h2 className="text-3xl sm:text-4xl font-bold text-indigo-600">{psicologo.usuario.nome}</h2>
              <p className="font-bold text-gray-600 mt-2">{psicologo.especialidade}</p>
              <p className="text-gray-500 mt-1">{psicologo.crp}</p>
            </div>
          </div>

          <p className="text-gray-600 text-lg mb-8">{psicologo.biografia}</p>

          <h3 className="text-2xl font-bold text-indigo-600 mb-4">Postagens</h3>
          <div className="flex flex-col gap-4">
            {psicologo.postagens.map((post) => (
              <article key={post.id} className="border border-indigo-100 rounded-xl p-5">
                <div className="flex items-start justify-between gap-4">
                  <h4 className="text-xl font-bold text-indigo-600">{post.titulo}</h4>
                  {usuario.tipo === "admin" && (
                    <button
                      type="button"
                      onClick={() => excluirPostagem(post.id)}
                      disabled={acaoCarregando === `excluir-postagem-${post.id}`}
                      className="bg-red-600 text-white p-2 rounded-lg disabled:opacity-60 disabled:cursor-not-allowed"
                      title="Excluir postagem"
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </div>
                <p className="text-gray-600 mt-2">{post.conteudo}</p>
                {post.arquivoUrl && post.arquivoTipo?.startsWith("image/") && (
                <img src={urlArquivo(post.arquivoUrl)} alt={post.titulo} className="mt-4 max-h-96 max-w-full rounded-lg" />
                )}
                {post.arquivoUrl && post.arquivoTipo?.startsWith("video/") && (
                  <video src={urlArquivo(post.arquivoUrl)} controls className="mt-4 max-h-96 max-w-full rounded-lg" />
                )}
              </article>
            ))}
          </div>
        </div>

        <aside className="w-fit max-w-full self-start bg-indigo-600 text-white rounded-2xl p-6 sm:p-8">
          <h3 className="text-3xl font-bold mb-8">Menu</h3>

          <Link
            to={`/descricao-caso/${psicologo.id}`}
            className="border-t border-indigo-300 py-6 flex items-center gap-4"
          >
            <FileText />
            Descrever caso
          </Link>
          <Link
            to={`/chat/${psicologo.id}`}
            className="border-t border-indigo-300 py-6 flex items-center gap-4"
          >
            <MessageCircle />
            Bate-papo
          </Link>
          <Link
            to={`/agenda/${psicologo.id}`}
            className="border-t border-indigo-300 py-6 flex items-center gap-4"
          >
            <Calendar />
            Agenda
          </Link>
        </aside>
      </section>
    </main>
  )
}
