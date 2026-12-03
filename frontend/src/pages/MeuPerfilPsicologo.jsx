import { useCallback, useEffect, useState } from "react"
import { Link, Navigate } from "react-router-dom"
import { ArrowLeft, Save, Send, Trash2 } from "lucide-react"
import api from "../services/api"
import UserAvatar from "../components/UserAvatar"
import UserAvatarLink from "../components/UserAvatarLink"

function urlArquivo(caminho) {
  if (!caminho) return ""
  return `http://localhost:3000${caminho}`
}

export default function MeuPerfilPsicologo() {
  const usuario = JSON.parse(localStorage.getItem("usuario"))
  const [especialidade, setEspecialidade] = useState("")
  const [experiencia, setExperiencia] = useState("")
  const [crp, setCrp] = useState("")
  const [biografia, setBiografia] = useState("")
  const [foto, setFoto] = useState(null)
  const [fotoAtual, setFotoAtual] = useState("")
  const [postagens, setPostagens] = useState([])
  const [tituloPostagem, setTituloPostagem] = useState("")
  const [conteudoPostagem, setConteudoPostagem] = useState("")
  const [arquivoPostagem, setArquivoPostagem] = useState(null)
  const [mensagem, setMensagem] = useState("")
  const [erro, setErro] = useState("")
  const [acaoCarregando, setAcaoCarregando] = useState(null)

  const carregarPerfil = useCallback(async () => {
    try {
      const response = await api.get("/auth/psicologo/perfil")
      setEspecialidade(response.data.especialidade || "")
      setExperiencia(String(response.data.experiencia || ""))
      setCrp(response.data.crp || "")
      setBiografia(response.data.biografia || "")
      setFotoAtual(response.data.fotoUrl || "")
      setPostagens(response.data.postagens || [])
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao carregar perfil.")
    }
  }, [])

  useEffect(() => {
    if (["psicologo", "admin"].includes(usuario?.tipo)) {
      const primeiraCarga = setTimeout(carregarPerfil, 0)
      const atualizacao = setInterval(carregarPerfil, 15000)

      return () => {
        clearTimeout(primeiraCarga)
        clearInterval(atualizacao)
      }
    }

    return undefined
  }, [carregarPerfil, usuario?.tipo])

  if (!usuario || !["psicologo", "admin"].includes(usuario.tipo)) {
    return <Navigate to="/login" />
  }

  async function salvarPerfil(e) {
    e.preventDefault()
    setErro("")
    setMensagem("")

    if (!especialidade.trim() || !experiencia || !biografia.trim()) {
      setErro("Preencha todos os campos do perfil.")
      return
    }

    if (Number(experiencia) < 0) {
      setErro("Informe uma experiencia valida.")
      return
    }

    try {
      setAcaoCarregando("salvar-perfil")
      const formData = new FormData()
      formData.append("especialidade", especialidade)
      formData.append("experiencia", experiencia)
      formData.append("biografia", biografia)

      if (foto) {
        formData.append("foto", foto)
      }

      const response = await api.put("/auth/psicologo/perfil", formData)
      const usuarioAtualizado = response.data.perfil.usuario

      if (usuarioAtualizado) {
        localStorage.setItem("usuario", JSON.stringify(usuarioAtualizado))
      }

      setMensagem("Perfil atualizado com sucesso.")
      setFoto(null)
      await carregarPerfil()
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao salvar perfil.")
    } finally {
      setAcaoCarregando(null)
    }
  }

  async function publicarPostagem(e) {
    e.preventDefault()
    setErro("")
    setMensagem("")

    if (!tituloPostagem.trim() || !conteudoPostagem.trim()) {
      setErro("Informe titulo e conteudo da postagem.")
      return
    }

    try {
      setAcaoCarregando("publicar-postagem")
      const formData = new FormData()
      formData.append("titulo", tituloPostagem)
      formData.append("conteudo", conteudoPostagem)

      if (arquivoPostagem) {
        formData.append("arquivo", arquivoPostagem)
      }

      await api.post("/auth/psicologo/postagens", formData)
      setTituloPostagem("")
      setConteudoPostagem("")
      setArquivoPostagem(null)
      setMensagem("Postagem publicada.")
      await carregarPerfil()
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Erro ao publicar postagem.")
    } finally {
      setAcaoCarregando(null)
    }
  }

  async function excluirPostagem(id) {
    const confirmar = window.confirm("Deseja excluir esta postagem?")

    if (!confirmar) {
      return
    }

    setErro("")
    setMensagem("")
    setAcaoCarregando(`excluir-postagem-${id}`)

    try {
      await api.delete(`/auth/psicologo/postagens/${id}`)
      setMensagem("Postagem excluida.")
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
        <div>
          <h1 className="text-3xl font-bold">Meu perfil profissional</h1>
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
          <UserAvatarLink usuario={usuario} size={56} />
        </div>
      </header>

      <section className="p-6 sm:p-10 max-w-3xl">
        <form onSubmit={salvarPerfil} className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="md:col-span-2 flex flex-col sm:flex-row sm:items-center gap-5">
            <UserAvatar usuario={{ ...usuario, fotoUrl: fotoAtual || usuario.fotoUrl }} size={112} className="shrink-0" />
            <div>
              <p className="text-sm font-bold text-indigo-600 mb-2">Foto do perfil</p>
              <label className="border border-indigo-200 rounded-lg px-4 py-3 cursor-pointer text-indigo-600 font-bold text-center inline-flex">
                Escolher foto
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setFoto(e.target.files[0])}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <label>
            <p className="text-sm font-bold text-indigo-600 mb-2">Especialidade</p>
            <input
              placeholder="Ex: Terapia cognitivo-comportamental"
              value={especialidade}
              onChange={(e) => setEspecialidade(e.target.value)}
              className="w-full border border-indigo-200 rounded-lg px-4 py-3 outline-none"
            />
          </label>

          <label>
            <p className="text-sm font-bold text-indigo-600 mb-2">Anos de experiencia</p>
            <input
              type="number"
              min="0"
              placeholder="Ex: 5"
              value={experiencia}
              onChange={(e) => setExperiencia(e.target.value)}
              className="w-full border border-indigo-200 rounded-lg px-4 py-3 outline-none"
            />
          </label>

          <label className="md:col-span-2">
            <p className="text-sm font-bold text-indigo-600 mb-2">CRP</p>
            <input
              placeholder="Ex: CRP 18/00000"
              value={crp}
              disabled
              className="w-full border border-indigo-200 rounded-lg px-4 py-3 outline-none bg-gray-100 text-gray-500 cursor-not-allowed"
            />
            <p className="text-sm text-gray-500 mt-2">
              O CRP e validado no cadastro profissional e nao pode ser alterado pelo perfil.
            </p>
          </label>

          <label className="md:col-span-2">
            <p className="text-sm font-bold text-indigo-600 mb-2">Biografia profissional</p>
            <textarea
              placeholder="Conte um pouco sobre sua formacao, abordagem e experiencia."
              rows={8}
              value={biografia}
              onChange={(e) => setBiografia(e.target.value)}
              className="w-full border border-indigo-200 rounded-lg px-4 py-3 outline-none resize-none"
            />
          </label>

          {erro && <p className="text-red-600 font-bold md:col-span-2">{erro}</p>}
          {mensagem && <p className="text-green-600 font-bold md:col-span-2">{mensagem}</p>}

          <div className="flex flex-col sm:flex-row gap-4 md:col-span-2">
            <button
              type="submit"
              disabled={acaoCarregando === "salvar-perfil"}
              className="bg-indigo-600 text-white px-8 py-3 rounded-lg font-bold flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Save size={18} />
              {acaoCarregando === "salvar-perfil" ? "Salvando..." : "Salvar perfil"}
            </button>
          </div>
        </form>

        <section className="mt-12">
          <h2 className="text-2xl font-bold text-indigo-600 mb-5">Postagens</h2>

          <form onSubmit={publicarPostagem} className="grid grid-cols-1 gap-4 mb-6">
            <label>
              <p className="text-sm font-bold text-indigo-600 mb-2">Titulo da postagem</p>
              <input
                placeholder="Ex: Cuidando da ansiedade no dia a dia"
                value={tituloPostagem}
                onChange={(e) => setTituloPostagem(e.target.value)}
                className="w-full border border-indigo-200 rounded-lg px-4 py-3 outline-none"
              />
            </label>

            <label>
              <p className="text-sm font-bold text-indigo-600 mb-2">Conteudo da postagem</p>
              <textarea
                placeholder="Escreva o texto que aparecera no seu perfil."
                rows={4}
                value={conteudoPostagem}
                onChange={(e) => setConteudoPostagem(e.target.value)}
                className="w-full border border-indigo-200 rounded-lg px-4 py-3 outline-none resize-none"
              />
            </label>

            <label>
              <p className="text-sm font-bold text-indigo-600 mb-2">Arquivo da postagem</p>
              <input
                type="file"
                accept="image/*,video/*"
                onChange={(e) => setArquivoPostagem(e.target.files[0])}
                className="w-full border border-indigo-200 rounded-lg px-4 py-3 outline-none"
              />
            </label>
            <button
              type="submit"
              disabled={acaoCarregando === "publicar-postagem"}
              className="bg-indigo-600 text-white px-8 py-3 rounded-lg font-bold flex items-center justify-center gap-2 w-full sm:w-fit disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Send size={18} />
              {acaoCarregando === "publicar-postagem" ? "Publicando..." : "Publicar"}
            </button>
          </form>

          <div className="flex flex-col gap-4">
            {postagens.map((postagem) => (
              <article key={postagem.id} className="border border-indigo-100 rounded-xl p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-bold text-indigo-600">{postagem.titulo}</h3>
                    <p className="text-gray-600 mt-2">{postagem.conteudo}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => excluirPostagem(postagem.id)}
                    disabled={acaoCarregando === `excluir-postagem-${postagem.id}`}
                    className="bg-red-600 text-white p-2 rounded-lg disabled:opacity-60 disabled:cursor-not-allowed"
                    title="Excluir postagem"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>

                {postagem.arquivoUrl && postagem.arquivoTipo?.startsWith("image/") && (
                  <img src={urlArquivo(postagem.arquivoUrl)} alt={postagem.titulo} className="mt-4 max-h-80 max-w-full rounded-lg" />
                )}
                {postagem.arquivoUrl && postagem.arquivoTipo?.startsWith("video/") && (
                  <video src={urlArquivo(postagem.arquivoUrl)} controls className="mt-4 max-h-80 max-w-full rounded-lg" />
                )}
              </article>
            ))}
          </div>
        </section>
      </section>
    </main>
  )
}
