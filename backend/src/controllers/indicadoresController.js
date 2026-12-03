import prisma from "../prisma/cliente.js"
import { periodoIndicadores, resumirConsultas } from "../services/indicadoresService.js"

export async function obterIndicadores(req, res) {
  if (!["psicologo", "admin"].includes(req.usuario.tipo)) return res.status(403).json({ mensagem: "Indicadores disponiveis apenas para psicologos e administradores." })
  let periodo
  try { periodo = periodoIndicadores(req.query.inicio, req.query.fim) }
  catch (error) { return res.status(400).json({ mensagem: error.message }) }
  try {
    const escopo = req.usuario.tipo === "admin" ? {} : { psicologo: { usuarioId: req.usuario.id } }
    const [consultas, casosPendentes] = await Promise.all([
      prisma.agendamento.findMany({ where: { ...escopo, data: { gte: periodo.de, lt: periodo.ateExclusivo } }, select: { data: true, status: true } }),
      prisma.casoPsicologico.count({ where: { ...escopo, status: "pendente" } })
    ])
    return res.json({ ...resumirConsultas(consultas, periodo), casosPendentes, inicio: req.query.inicio, fim: req.query.fim, escopo: req.usuario.tipo === "admin" ? "plataforma" : "meus atendimentos", fuso: "America/Cuiaba" })
  } catch { return res.status(500).json({ mensagem: "Nao foi possivel carregar os indicadores." }) }
}
