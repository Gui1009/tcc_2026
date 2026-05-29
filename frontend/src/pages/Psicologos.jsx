import { useCallback, useEffect, useState } from "react"
import { Link, Navigate } from "react-router-dom"
import { ArrowLeft, Search, User } from "lucide-react"
import api from "../services/api"

function urlArquivo(caminho) {
  if (!caminho) return ""
  return `http://localhost:3000${caminho}`
}

export default function Psicologos() {
  const usuario = JSON.parse(localStorage.getItem("usuario"))
  const [psicologos, setPsicologos] = useState([])
  const [busca, setBusca] = useState("")

  const carregarPsicologos = useCallback(async () => {
    const response = await api.get("/auth/psicologos")
    setPsicologos(response.data)
  }, [])

  useEffect(() => {
    if (["paciente", "candidato", "admin"].includes(usuario?.tipo)) {
      const primeiraCarga = setTimeout(carregarPsicologos, 0)
      const atualizacao = setInterval(carregarPsicologos, 12000)

      return () => {
        clearTimeout(primeiraCarga)
        clearInterval(atualizacao)
      }
    }

    return undefined
  }, [carregarPsicologos, usuario?.tipo])

  if (!usuario || !["paciente", "candidato", "admin"].includes(usuario.tipo)) {
    return <Navigate to="/login" />
  }

  const psicologosFiltrados = psicologos.filter((psicologo) => {
    const termo = busca.toLowerCase()

    return (
      psicologo.usuario.nome.toLowerCase().includes(termo) ||
      psicologo.especialidade.toLowerCase().includes(termo)
    )
  })

  return (
    <main className="min-h-screen bg-white">
      <header className="min-h-28 bg-indigo-600 text-white flex items-center justify-between gap-4 px-6 py-6 sm:px-10">
        <h1 className="text-3xl font-bold">Psicologos</h1>
        <div className="flex items-center gap-4">
          <Link
            to={usuario.tipo === "admin" ? "/admin" : "/paciente"}
            className="border border-white text-white px-4 py-2 rounded-lg font-bold flex items-center justify-center gap-2 transition-all duration-200 hover:bg-white hover:text-indigo-600 active:scale-95"
          >
            <ArrowLeft size={18} />
            Sair
          </Link>
          <User size={56} />
        </div>
      </header>

      <section className="p-6 sm:p-10">
        <div className="max-w-xl border border-indigo-300 rounded-xl px-5 py-3 flex items-center justify-between mb-10">
          <input
            placeholder="Pesquisar por nome ou especialidade"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="outline-none text-indigo-600 w-full"
          />
          <Search className="text-indigo-600" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {psicologosFiltrados.map((psicologo) => (
            <article
              key={psicologo.id}
              className="border border-indigo-200 rounded-xl p-6"
            >
              <div className="w-20 h-20 rounded-full border border-indigo-100 overflow-hidden flex items-center justify-center mb-4">
                {psicologo.fotoUrl ? (
                  <img src={urlArquivo(psicologo.fotoUrl)} alt={psicologo.usuario.nome} className="w-full h-full object-cover" />
                ) : (
                  <User size={48} className="text-indigo-600" />
                )}
              </div>
              <h2 className="text-2xl font-bold text-indigo-600">{psicologo.usuario.nome}</h2>
              <p className="font-bold text-gray-600 mt-2">{psicologo.especialidade}</p>
              <p className="text-gray-500 mt-2">{psicologo.biografia}</p>

              <Link
                to={`/psicologos/${psicologo.id}`}
                className="inline-flex items-center justify-center bg-indigo-600 text-white px-6 py-2 rounded-lg mt-6 font-bold"
              >
                Ver Perfil
              </Link>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}
