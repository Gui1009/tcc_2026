import { useEffect, useState } from "react"
import { Link, Navigate, useParams } from "react-router-dom"
import { Calendar, Clock, User } from "lucide-react"
import api from "../services/api"

const horarios = [
  "09:00",
  "10:30",
  "14:00",
  "15:30",
  "17:00"
]

export default function Agenda() {
  const usuario = JSON.parse(localStorage.getItem("usuario"))
  const { psicologoId } = useParams()
  const [psicologo, setPsicologo] = useState(null)
  const [erro, setErro] = useState("")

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
    return null
  }

  return (
    <main className="min-h-screen bg-white">
      <header className="min-h-28 bg-indigo-600 text-white flex items-center justify-between gap-4 px-6 py-6 sm:px-10">
        <div>
          <h1 className="text-3xl font-bold">Agenda</h1>
          <p className="font-bold">{psicologo.usuario.nome}</p>
        </div>
        <Calendar size={56} />
      </header>

      <section className="p-6 sm:p-10">
        <div className="flex items-center gap-4 mb-8 text-indigo-600">
          <User />
          <h2 className="text-2xl font-bold">Escolha um horario</h2>
        </div>

        <p className="text-gray-600 mb-8 max-w-2xl">
          Caso nao encontre um horario agradavel, ligue diretamente para a clinica:
          {" "}
          <span className="font-bold text-indigo-600">(67) 99999-9999</span>
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl">
          {horarios.map((horario) => (
            <button
              key={horario}
              type="button"
              className="border border-indigo-200 rounded-xl p-6 text-indigo-600 font-bold flex items-center justify-center gap-3 hover:bg-indigo-600 hover:text-white transition-colors"
            >
              <Clock />
              {horario}
            </button>
          ))}
        </div>

        <Link
          to={`/psicologos/${psicologo.id}`}
          className="inline-flex items-center justify-center mt-10 border border-indigo-300 text-indigo-600 px-8 py-3 rounded-lg font-bold"
        >
          Sair
        </Link>
      </section>
    </main>
  )
}
