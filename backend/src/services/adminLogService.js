import prisma from "../prisma/cliente.js"

export async function registrarLogAdministrativo({
  req,
  acao,
  alvoTipo = null,
  alvoId = null,
  descricao
}) {
  try {
    await prisma.logAdministrativo.create({
      data: {
        acao,
        alvoTipo,
        alvoId,
        descricao,
        adminUsuarioId: req.usuario?.id || null
      }
    })
  } catch (error) {
    console.error("Erro ao registrar log administrativo:", error.message)
  }
}
