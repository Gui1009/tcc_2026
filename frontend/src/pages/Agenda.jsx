import { useCallback, useEffect, useState } from "react"
import { Link, Navigate, useParams } from "react-router-dom"
import { Bell, Calendar } from "lucide-react"
import api from "../services/api"
import { ativarNotificacoes, desativarNotificacoes } from "../services/notificacoes"
import DisponibilidadeSemanal from "../components/DisponibilidadeSemanal"

const hoje = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Cuiaba" }).format(new Date())
const formatar = data => new Date(data).toLocaleString("pt-BR", { timeZone: "America/Cuiaba", dateStyle: "short", timeStyle: "short" })
const botao = "rounded-lg border border-indigo-200 px-4 py-3 font-semibold text-indigo-700 disabled:opacity-50 hover:bg-indigo-50"

export default function Agenda() {
  const usuario = JSON.parse(localStorage.getItem("usuario") || "null")
  const { psicologoId } = useParams()
  const [dia, setDia] = useState(hoje)
  const [horarios, setHorarios] = useState([])
  const [consultas, setConsultas] = useState([])
  const [profissional, setProfissional] = useState(null)
  const [erro, setErro] = useState("")
  const [aviso, setAviso] = useState("")
  const [ocupado, setOcupado] = useState(false)
  const [carregando, setCarregando] = useState(true)
  const [atualizacao, setAtualizacao] = useState(0)
  const [filtro, setFiltro] = useState("todas")
  const [agora, setAgora] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setAgora(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [])
  const paciente = ["paciente", "candidato"].includes(usuario?.tipo)
  const autenticado = Boolean(usuario)
  const carregar = useCallback(async (signal) => {
    const { data } = await api.get("/auth/consultas", { signal })
    setConsultas(data)
  }, [])

  useEffect(() => {
    if (!autenticado) return
    const controller = new AbortController()
    async function iniciar() {
      setCarregando(true)
      setErro("")
      setHorarios([])
      try {
        await carregar(controller.signal)
        if (psicologoId && paciente) {
          const [agenda, perfil] = await Promise.all([
            api.get(`/auth/agenda/psicologos/${psicologoId}`, { params: { dia }, signal: controller.signal }),
            api.get(`/auth/psicologos/${psicologoId}`, { signal: controller.signal })
          ])
          setHorarios(agenda.data.horarios)
          setProfissional(perfil.data.usuario.nome)
        }
      } catch (error) {
        if (!controller.signal.aborted) setErro(error.response?.data?.mensagem || "Não foi possível carregar a agenda.")
      } finally { if (!controller.signal.aborted) setCarregando(false) }
    }
    iniciar()
    return () => controller.abort()
  }, [carregar, autenticado, dia, psicologoId, paciente, atualizacao])

  if (!usuario) return <Navigate to="/login" />

  async function agendar(horario) {
    setOcupado(true)
    setErro("")
    setAviso("")
    try {
      await api.post("/auth/consultas", { psicologoId: Number(psicologoId), dia, horario })
      setAviso("Consulta agendada! Adicione ao calendário abaixo para guardar o lembrete no telefone.")
      setAtualizacao(v => v + 1)
    } catch (error) {
      setErro(error.response?.data?.mensagem || "Não foi possível agendar. Confira suas consultas antes de tentar novamente.")
      if (error.response?.status === 409) setHorarios(lista => lista.filter(h => h !== horario))
    } finally { setOcupado(false) }
  }

  async function cancelar(id) {
    if (!window.confirm("Cancelar esta consulta? Se adicionou ao calendário do telefone, remova o evento de lá também.")) return
    setOcupado(true)
    setErro("")
    try {
      const { data } = await api.put(`/auth/consultas/${id}/cancelar`)
      setAviso(data.mensagem)
      setAtualizacao(v => v + 1)
    } catch (error) { setErro(error.response?.data?.mensagem || "Não foi possível cancelar.") }
    finally { setOcupado(false) }
  }

  async function calendario(id) {
    setErro("")
    try {
      const { data } = await api.get(`/auth/consultas/${id}/calendario`, { responseType: "blob" })
      const url = URL.createObjectURL(data)
      const link = document.createElement("a")
      link.href = url
      link.download = `consulta-${id}.ics`
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 60000)
      setAviso("Abra o arquivo no calendário e confirme a inclusão. Confira se o alerta de 30 minutos foi mantido pelo aplicativo.")
    } catch { setErro("Não foi possível baixar o evento do calendário.") }
  }

  async function resultado(consulta, status) {
    setOcupado(true); setErro(""); setAviso("")
    try {
      const { data } = await api.put(`/auth/consultas/${consulta.id}/resultado`, { status, statusAnterior: consulta.status })
      setAviso(data.mensagem)
      setAtualizacao(v => v + 1)
    } catch (error) { setErro(error.response?.data?.mensagem || "Não foi possível registrar o resultado. Atualize a página antes de tentar novamente.") }
    finally { setOcupado(false) }
  }

  async function notificacoes(ativar) {
    setOcupado(true)
    setErro("")
    try {
      await (ativar ? ativarNotificacoes() : desativarNotificacoes())
      setAviso(ativar ? "Notificações ativadas neste aparelho para confirmações e lembretes de próximas consultas." : "Notificações desativadas neste aparelho.")
    } catch (error) { setErro(error.response?.data?.mensagem || error.message) }
    finally { setOcupado(false) }
  }

  return <main className="min-h-screen bg-slate-50">
    <header className="bg-indigo-600 text-white px-6 py-8 sm:px-10 flex items-center justify-between gap-4">
      <div><h1 className="text-3xl font-bold">Minha agenda</h1><p className="mt-2">Horários de Cuiabá (UTC−4)</p></div><Calendar size={44} />
    </header>
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <Link className="text-indigo-700 font-semibold" to={usuario.tipo === "psicologo" ? "/psicologo" : usuario.tipo === "admin" ? "/admin" : "/paciente"}>← Voltar ao painel</Link>
      {["psicologo", "admin"].includes(usuario.tipo) && <Link to="/indicadores" className="ml-4 text-indigo-700 font-semibold underline">Ver indicadores</Link>}
      {erro && <p role="alert" className="rounded-lg bg-red-50 text-red-700 p-4">{erro}</p>}
      {aviso && <p role="status" className="rounded-lg bg-green-50 text-green-800 p-4">{aviso}</p>}
      {paciente && <section className="rounded-xl border border-indigo-100 bg-white p-6">
        <h2 className="text-xl font-bold flex gap-2 items-center"><Bell size={22} /> Avisos no celular</h2>
        <p className="my-3 text-slate-600">Receba a confirmação e um lembrete até 30 minutos antes. No iPhone, adicione o sistema à Tela de Início e abra por ela para ativar.</p>
        <div className="flex flex-wrap gap-3"><button className={botao} disabled={ocupado} onClick={() => notificacoes(true)}>Ativar notificações</button>
          <button className={botao} disabled={ocupado} onClick={() => notificacoes(false)}>Desativar neste aparelho</button></div>
      </section>}
      {usuario.tipo === "psicologo" && <DisponibilidadeSemanal />}
      {paciente && psicologoId && <section className="rounded-xl bg-white border border-indigo-100 p-6">
        <h2 className="text-xl font-bold">Agendar consulta{profissional ? ` com ${profissional}` : ""}</h2>
        <p className="text-slate-600 mt-2">Consultas de 1 hora. Selecione uma data nos próximos 90 dias e toque no horário para confirmar.</p>
        <label className="block my-4 font-semibold">Data da consulta<input className="block border rounded-lg p-3 mt-2" type="date" min={hoje()} value={dia} disabled={ocupado} onChange={e => setDia(e.target.value)} /></label>
        <div className="flex flex-wrap gap-3">{horarios.map(h => <button key={h} className={botao} disabled={ocupado || carregando} onClick={() => agendar(h)}>{h}</button>)}</div>
        {!carregando && !horarios.length && <p className="text-slate-600">Nenhum horário disponível para esta data.</p>}
      </section>}
      {paciente && !psicologoId && <Link className={botao + " inline-block"} to="/paciente">Escolher acompanhamento para agendar</Link>}
      <section className="rounded-xl bg-white border border-indigo-100 p-6">
        <h2 className="text-xl font-bold mb-4">Consultas</h2>
        <label className="block mb-4 text-slate-700">Filtrar consultas<select value={filtro} onChange={e => setFiltro(e.target.value)} className="block border rounded-lg p-2 mt-1"><option value="todas">Todas</option><option value="pendentes">Aguardando resultado</option><option value="agendado">Agendadas</option><option value="realizado">Realizadas</option><option value="falta">Faltas</option><option value="cancelado">Canceladas</option></select></label>
        {carregando && <p role="status">Carregando agenda...</p>}
        {!carregando && !consultas.length && <p className="text-slate-600">Você ainda não tem consultas agendadas.</p>}
        {!carregando && consultas.length > 0 && !consultas.some(c => filtro === "todas" || (filtro === "pendentes" ? c.status === "agendado" && new Date(c.data).getTime() + 3600000 <= agora : c.status === filtro)) && <p>Nenhuma consulta neste filtro.</p>}
        <div className="space-y-4">{consultas.filter(c => filtro === "todas" || (filtro === "pendentes" ? c.status === "agendado" && new Date(c.data).getTime() + 3600000 <= agora : c.status === filtro)).map(c => <article key={c.id} className="border-t border-slate-100 pt-4">
          <h3 className="font-bold text-indigo-700">{formatar(c.data)}</h3>
          <p>{paciente ? c.psicologo.usuario.nome : `${c.pacienteUsuario.nome} • ${c.psicologo.usuario.nome}`}</p>
          <p className="text-slate-600">{({ cancelado: "Cancelada", realizado: "Realizada", falta: "Falta registrada" })[c.status] || (new Date(c.data).getTime() + 3600000 <= agora ? "Aguardando registro do resultado" : new Date(c.data).getTime() < agora ? "Horário em andamento" : "Agendada")}</p>
          {usuario.tipo === "psicologo" && c.status !== "cancelado" && new Date(c.data).getTime() + 3600000 <= agora && <div className="flex flex-wrap gap-3 mt-3">
            {c.status !== "realizado" && <button className={botao} disabled={ocupado} onClick={() => resultado(c, "realizado")}>Registrar realizada</button>}
            {c.status !== "falta" && <button className={botao} disabled={ocupado} onClick={() => resultado(c, "falta")}>Registrar falta</button>}
          </div>}
          {usuario.tipo === "psicologo" && ["realizado", "falta"].includes(c.status) && <p className="text-sm text-slate-500 mt-2">Se houve engano, use o botão acima para corrigir o resultado.</p>}
          {c.status === "agendado" && new Date(c.data).getTime() > agora && <div className="flex flex-wrap gap-3 mt-3">
            <button className={botao} disabled={ocupado} onClick={() => calendario(c.id)}>Adicionar ao calendário · lembrete 30 min</button>
            <button className={botao} disabled={ocupado} onClick={() => cancelar(c.id)}>Cancelar consulta</button>
          </div>}
        </article>)}</div>
        <p className="text-sm text-slate-500 mt-6">O calendário do telefone guarda uma cópia do evento. Cancelamentos no sistema precisam ser atualizados nele manualmente.</p>
      </section>
    </div>
  </main>
}
