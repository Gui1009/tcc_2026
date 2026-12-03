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

export async function obterResumoAdmin(req, res) {
  try {
    const [
      totalUsuarios,
      pacientes,
      candidatos,
      psicologos,
      admins,
      solicitacoesPendentes,
      casosPendentes,
      casosAceitos,
      casosRecusados,
      perfisVisiveis,
      perfisOcultos,
      conversas
    ] = await Promise.all([
      prisma.usuario.count(),
      prisma.usuario.count({ where: { tipo: "paciente" } }),
      prisma.usuario.count({ where: { tipo: "candidato" } }),
      prisma.usuario.count({ where: { tipo: "psicologo" } }),
      prisma.usuario.count({ where: { tipo: "admin" } }),
      prisma.solicitacaoPsicologo.count({ where: { status: "pendente" } }),
      prisma.casoPsicologico.count({ where: { status: "pendente" } }),
      prisma.casoPsicologico.count({ where: { status: "aceito" } }),
      prisma.casoPsicologico.count({ where: { status: "recusado" } }),
      prisma.psicologo.count({ where: { visivel: true } }),
      prisma.psicologo.count({ where: { visivel: false } }),
      prisma.conversaChat.count()
    ])

    return res.json({
      totalUsuarios,
      pacientes,
      candidatos,
      psicologos,
      admins,
      solicitacoesPendentes,
      casosPendentes,
      casosAceitos,
      casosRecusados,
      perfisVisiveis,
      perfisOcultos,
      conversas
    })
  } catch (error) {
    return tratarErroServidor(res, "Erro ao carregar resumo administrativo.")(error)
  }
}

export async function listarLogsAdministrativos(req, res) {
  try {
    const logs = await prisma.logAdministrativo.findMany({
      take: 20,
      orderBy: {
        criadoEm: "desc"
      },
      include: {
        adminUsuario: {
          select: {
            id: true,
            nome: true,
            email: true
          }
        }
      }
    })

    return res.json(logs)
  } catch (error) {
    return tratarErroServidor(res, "Erro ao listar logs administrativos.")(error)
  }
}

export async function buscarDetalhesUsuario(req, res) {
  try {
    const id = Number(req.params.id)

    if (!Number.isInteger(id)) {
      return res.status(400).json({ mensagem: "Id invalido." })
    }

    const usuario = await prisma.usuario.findUnique({
      where: { id },
      select: {
        id: true,
        nome: true,
        email: true,
        tipo: true,
        criadoEm: true,
        atualizadoEm: true,
        psicologo: {
          select: {
            id: true,
            especialidade: true,
            crp: true,
            visivel: true
          }
        },
        casosEnviados: {
          select: {
            id: true,
            titulo: true,
            status: true,
            criadoEm: true,
            psicologo: {
              select: {
                usuario: {
                  select: {
                    nome: true
                  }
                }
              }
            }
          },
          orderBy: {
            criadoEm: "desc"
          },
          take: 5
        },
        conversasPaciente: {
          select: {
            id: true,
            atualizadoEm: true,
            psicologo: {
              select: {
                usuario: {
                  select: {
                    nome: true
                  }
                }
              }
            }
          },
          orderBy: {
            atualizadoEm: "desc"
          },
          take: 5
        },
        solicitacoesPsicologo: {
          select: {
            id: true,
            status: true,
            especialidade: true,
            criadoEm: true
          },
          orderBy: {
            criadoEm: "desc"
          },
          take: 5
        }
      }
    })

    if (!usuario) {
      return res.status(404).json({ mensagem: "Usuario nao encontrado." })
    }

    return res.json(usuario)
  } catch (error) {
    return tratarErroServidor(res, "Erro ao buscar detalhes do usuario.")(error)
  }
}
