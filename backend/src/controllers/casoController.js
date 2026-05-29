import prisma from "../prisma/cliente.js"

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

    if (!titulo || !descricao || !Number.isInteger(idPsicologo)) {
      return res.status(400).json({ mensagem: "Preencha todos os campos do caso." })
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
        urgencia: "a avaliar",
        pacienteUsuarioId: req.usuario.id,
        psicologoId: idPsicologo
      },
      include: {
        pacienteUsuario: {
          select: {
            id: true,
            nome: true,
            email: true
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
            email: true
          }
        },
        psicologo: {
          include: {
            usuario: {
              select: {
                nome: true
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
                email: true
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

export async function atualizarStatusCaso(req, res) {
  try {
    const id = Number(req.params.id)
    const { status } = req.body
    const statusPermitidos = ["pendente", "aceito", "recusado"]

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
            email: true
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
