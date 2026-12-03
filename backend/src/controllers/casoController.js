import prisma from "../prisma/cliente.js"
import { textoValido } from "../utils/validacao.js"

function tratarErroServidor(res, mensagemPadrao) {
  return (error) => {
    if (error.name === "PrismaClientInitializationError") {
      return res.status(503).json({
        mensagem: "Banco de dados indisponivel. Verifique se o MySQL esta rodando."
      })
    }

    return res.status(500).json({ mensagem: mensagemPadrao })
  }
}

export async function criarCasoPsicologico(req, res) {
  try {
    const { titulo, descricao, psicologoId } = req.body
    const idPsicologo = Number(psicologoId)

    if (!["paciente", "candidato"].includes(req.usuario.tipo)) {
      return res.status(403).json({ mensagem: "Apenas pacientes podem enviar casos." })
    }

    if (!titulo || !descricao || !Number.isInteger(idPsicologo)) {
      return res.status(400).json({ mensagem: "Preencha todos os campos do caso." })
    }

    if (!textoValido(titulo, { min: 3, max: 120 }) || !textoValido(descricao, { min: 10, max: 3000 })) {
      return res.status(400).json({ mensagem: "Informe titulo e descricao validos." })
    }

    const psicologo = await prisma.psicologo.findFirst({
      where: {
        id: idPsicologo,
        visivel: true,
        usuario: {
          tipo: "psicologo"
        }
      }
    })

    if (!psicologo) {
      return res.status(404).json({ mensagem: "Psicologo nao encontrado." })
    }

    const caso = await prisma.casoPsicologico.create({
      data: {
        titulo,
        descricao,
        urgencia: "Media",
        pacienteUsuarioId: req.usuario.id,
        psicologoId: idPsicologo
      },
      include: {
        pacienteUsuario: {
          select: {
            id: true,
            nome: true,
            email: true,
            fotoUrl: true
          }
        }
      }
    })

    return res.status(201).json({
      mensagem: "Caso enviado com sucesso.",
      caso
    })
  } catch (error) {
    return tratarErroServidor(res, "Erro ao enviar caso.")(error)
  }
}

export async function listarCasosDoPsicologo(req, res) {
  try {
    const perfil = await prisma.psicologo.findUnique({
      where: { usuarioId: req.usuario.id }
    })

    if (!perfil && req.usuario.tipo !== "admin") {
      return res.status(404).json({ mensagem: "Perfil de psicologo nao encontrado." })
    }

    const casos = await prisma.casoPsicologico.findMany({
      where: req.usuario.tipo === "admin" ? {} : { psicologoId: perfil.id },
      orderBy: {
        criadoEm: "desc"
      },
      include: {
        pacienteUsuario: {
          select: {
            id: true,
            nome: true,
            email: true,
            fotoUrl: true
          }
        },
        psicologo: {
          include: {
            usuario: {
              select: {
                nome: true,
                fotoUrl: true
              }
            }
          }
        }
      }
    })

    return res.json(casos)
  } catch (error) {
    return tratarErroServidor(res, "Erro ao listar casos.")(error)
  }
}

export async function listarCasosDoPaciente(req, res) {
  try {
    const casos = await prisma.casoPsicologico.findMany({
      where: {
        pacienteUsuarioId: req.usuario.id
      },
      orderBy: {
        criadoEm: "desc"
      },
      include: {
        psicologo: {
          include: {
            usuario: {
              select: {
                id: true,
                nome: true,
                email: true,
                fotoUrl: true
              }
            }
          }
        }
      }
    })

    return res.json(casos)
  } catch (error) {
    return tratarErroServidor(res, "Erro ao listar seus casos.")(error)
  }
}

export async function listarPacientesAtivosDoPsicologo(req, res) {
  try {
    const perfil = req.usuario.tipo === "admin"
      ? null
      : await prisma.psicologo.findUnique({
          where: { usuarioId: req.usuario.id },
          select: { id: true }
        })

    if (!perfil && req.usuario.tipo !== "admin") {
      return res.status(404).json({ mensagem: "Perfil de psicologo nao encontrado." })
    }

    const casos = await prisma.casoPsicologico.findMany({
      where: {
        status: "aceito",
        ...(req.usuario.tipo === "admin" ? {} : { psicologoId: perfil.id })
      },
      orderBy: {
        atualizadoEm: "desc"
      },
      include: {
        pacienteUsuario: {
          select: {
            id: true,
            nome: true,
            email: true,
            fotoUrl: true
          }
        }
      }
    })

    const pacientes = []
    const ids = new Set()

    for (const caso of casos) {
      if (!ids.has(caso.pacienteUsuario.id)) {
        ids.add(caso.pacienteUsuario.id)
        pacientes.push(caso.pacienteUsuario)
      }
    }

    return res.json(pacientes)
  } catch (error) {
    return tratarErroServidor(res, "Erro ao listar pacientes ativos.")(error)
  }
}

export async function atualizarStatusCaso(req, res) {
  try {
    const id = Number(req.params.id)
    const { status } = req.body
    const statusPermitidos = ["pendente", "aceito", "recusado", "arquivado"]

    if (!Number.isInteger(id)) {
      return res.status(400).json({ mensagem: "Id invalido." })
    }

    if (!statusPermitidos.includes(status)) {
      return res.status(400).json({ mensagem: "Status invalido." })
    }

    const caso = await prisma.casoPsicologico.findUnique({
      where: { id },
      include: {
        psicologo: {
          select: {
            usuarioId: true
          }
        }
      }
    })

    if (!caso) {
      return res.status(404).json({ mensagem: "Caso nao encontrado." })
    }

    if (req.usuario.tipo !== "admin" && caso.psicologo.usuarioId !== req.usuario.id) {
      return res.status(403).json({ mensagem: "Voce nao pode alterar este caso." })
    }

    const casoAtualizado = await prisma.casoPsicologico.update({
      where: { id },
      data: { status },
      include: {
        pacienteUsuario: {
          select: {
            id: true,
            nome: true,
            email: true,
            fotoUrl: true
          }
        }
      }
    })

    return res.json({
      mensagem: "Caso atualizado com sucesso.",
      caso: casoAtualizado
    })
  } catch (error) {
    return tratarErroServidor(res, "Erro ao atualizar caso.")(error)
  }
}

export async function atualizarPrioridadeCaso(req, res) {
  try {
    const id = Number(req.params.id)
    const { urgencia } = req.body
    const prioridadesPermitidas = ["Baixa", "Media", "Alta", "Urgente"]

    if (!Number.isInteger(id)) {
      return res.status(400).json({ mensagem: "Id invalido." })
    }

    if (!prioridadesPermitidas.includes(urgencia)) {
      return res.status(400).json({ mensagem: "Prioridade invalida." })
    }

    const caso = await prisma.casoPsicologico.findUnique({
      where: { id },
      include: {
        psicologo: {
          select: {
            usuarioId: true
          }
        }
      }
    })

    if (!caso) {
      return res.status(404).json({ mensagem: "Caso nao encontrado." })
    }

    if (caso.status !== "pendente") {
      return res.status(400).json({ mensagem: "A prioridade so pode ser alterada enquanto o caso esta pendente." })
    }

    if (req.usuario.tipo !== "admin" && caso.psicologo.usuarioId !== req.usuario.id) {
      return res.status(403).json({ mensagem: "Voce nao pode alterar este caso." })
    }

    const casoAtualizado = await prisma.casoPsicologico.update({
      where: { id },
      data: { urgencia },
      include: {
        pacienteUsuario: {
          select: {
            id: true,
            nome: true,
            email: true,
            fotoUrl: true
          }
        }
      }
    })

    return res.json({
      mensagem: "Prioridade de resposta atualizada.",
      caso: casoAtualizado
    })
  } catch (error) {
    return tratarErroServidor(res, "Erro ao atualizar prioridade do caso.")(error)
  }
}
