import { Link } from "react-router-dom"
import UserAvatar from "./UserAvatar"

export default function UserAvatarLink({ usuario, size = 70 }) {
  const dimensao = `${size}px`

  return (
    <Link
      to="/conta"
      className="rounded-full transition-transform active:scale-95"
      style={{ width: dimensao, height: dimensao }}
      title="Configuracoes da conta"
    >
      <UserAvatar usuario={usuario} size={size} className="border-white/70 text-white" />
    </Link>
  )
}
