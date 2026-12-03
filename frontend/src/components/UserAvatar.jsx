import { User } from "lucide-react"

function urlArquivo(caminho) {
  if (!caminho) return ""
  return `http://localhost:3000${caminho}`
}

export default function UserAvatar({ usuario, size = 48, className = "" }) {
  const dimensao = `${size}px`

  return (
    <div
      className={`rounded-full border border-indigo-100 overflow-hidden flex items-center justify-center bg-white ${className}`}
      style={{ width: dimensao, height: dimensao }}
    >
      {usuario?.fotoUrl ? (
        <img src={urlArquivo(usuario.fotoUrl)} alt={usuario.nome || "Usuario"} className="w-full h-full object-cover" />
      ) : (
        <User size={Math.max(18, size - 12)} className="text-indigo-600" />
      )}
    </div>
  )
}
