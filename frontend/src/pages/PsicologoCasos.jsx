import { useCallback, useEffect, useState } from "react"
import { Link, Navigate } from "react-router-dom"
import { ArrowLeft, Check, ClipboardList, X } from "lucide-react"
import api from "../services/api"

export default function PsicologoCasos() {
  const usuario = JSON.parse(localStorage.getItem("usuario"))
  const [casos, setCasos] = useState([])
  const [erro, setErro] = useState("")
  const [acaoCarregando, setAcaoCarregando] = useState(null)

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
        {casos.length === 0 && (
          <p className="text-gray-600 font-bold">Nenhum caso recebido por enquanto.</p>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {casos.map((caso) => (
          <article key={caso.id} className="border border-indigo-100 rounded-lg p-5">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-indigo-600">{caso.titulo}</h2>
                <p className="text-gray-500 font-bold mt-1">{caso.pacienteUsuario.nome}</p>
              </div>
              <span className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-lg font-bold w-fit">
                {caso.status}
              </span>
            </div>

            <p className="text-gray-600 mt-4">{caso.descricao}</p>
            <p className="text-gray-600 mt-3">
              <strong>Avaliacao:</strong> {caso.urgencia}
            </p>

            <div className="flex flex-col sm:flex-row gap-3 mt-5">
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
            </div>
          </article>
        ))}
        </div>
      </section>
    </main>
  )
}
