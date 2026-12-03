import prisma from "../prisma/cliente.js"
import { registrarLogAdministrativo } from "../services/adminLogService.js"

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

export async function buscarMeuPerfilPsicologo(req, res) {
  try {
    const perfil = await prisma.psicologo.findUnique({
      where: { usuarioId: req.usuario.id },
      include: {
        postagens: {
          orderBy: {
            criadoEm: "desc"
          }
        },
        usuario: {
          select: {
            id: true,
            nome: true,
            email: true,
            tipo: true,
            fotoUrl: true
          }
        }
      }
    })

    if (!perfil) {
      return res.status(404).json({ mensagem: "Perfil de psicologo nao encontrado." })
    }

    return res.json(perfil)
  } catch (error) {
    return tratarErroServidor(res, "Erro ao buscar perfil.")(error)
  }
}

export async function atualizarMeuPerfilPsicologo(req, res) {
  try {
    const { especialidade, experiencia, biografia } = req.body
    const fotoUrl = req.file ? `/uploads/${req.file.filename}` : undefined

    if (!especialidade || !experiencia || !biografia) {
      return res.status(400).json({ mensagem: "Preencha todos os campos." })
    }

    const dadosPerfil = {
      especialidade,
      experiencia: Number(experiencia),
      biografia
    }

    if (fotoUrl) {
      dadosPerfil.fotoUrl = fotoUrl
      await prisma.usuario.update({
        where: { id: req.usuario.id },
        data: { fotoUrl }
      })
    }

    const perfil = await prisma.psicologo.upsert({
      where: { usuarioId: req.usuario.id },
      update: dadosPerfil,
      create: {
        ...dadosPerfil,
        crp: req.body.crp || "",
        usuarioId: req.usuario.id
      },
      include: {
        postagens: {
          orderBy: {
            criadoEm: "desc"
          }
        },
        usuario: {
          select: {
            id: true,
            nome: true,
            email: true,
            tipo: true,
            fotoUrl: true
          }
        }
      }
    })

    return res.json({
      mensagem: "Perfil atualizado com sucesso.",
      perfil
    })
  } catch (error) {
    return tratarErroServidor(res, "Erro ao atualizar perfil.")(error)
  }
}

export async function listarPsicologosPublicos(req, res) {
  try {
    const psicologos = await prisma.psicologo.findMany({
      where: req.usuario.tipo === "admin"
        ? {}
        : {
            visivel: true,
            usuario: {
              tipo: "psicologo"
            }
          },
      orderBy: {
        id: "asc"
      },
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
    })

    return res.json(psicologos.map((psicologo) => ({
      ...psicologo,
      fotoUrl: psicologo.usuario.fotoUrl || psicologo.fotoUrl
    })))
  } catch (error) {
    return tratarErroServidor(res, "Erro ao listar psicologos.")(error)
  }
}

export async function buscarPsicologoPublico(req, res) {
  try {
    const id = Number(req.params.id)

    if (!Number.isInteger(id)) {
      return res.status(400).json({ mensagem: "Id invalido." })
    }

    const psicologo = await prisma.psicologo.findFirst({
      where: req.usuario.tipo === "admin"
        ? { id }
        : {
            id,
            visivel: true,
            usuario: {
              tipo: "psicologo"
            }
          },
      include: {
        postagens: {
          orderBy: {
            criadoEm: "desc"
          }
        },
        usuario: {
          select: {
            id: true,
            nome: true,
            email: true,
            fotoUrl: true
          }
        }
      }
    })

    if (!psicologo) {
      return res.status(404).json({ mensagem: "Psicologo nao encontrado." })
    }

    return res.json({
      ...psicologo,
      fotoUrl: psicologo.usuario.fotoUrl || psicologo.fotoUrl
    })
  } catch (error) {
    return tratarErroServidor(res, "Erro ao buscar psicologo.")(error)
  }
}

export async function criarPostagemPsicologo(req, res) {
  try {
    const { titulo, conteudo } = req.body

    if (!titulo || !conteudo) {
      return res.status(400).json({ mensagem: "Informe titulo e conteudo." })
    }

    const perfil = await prisma.psicologo.findUnique({
      where: { usuarioId: req.usuario.id }
    })

    if (!perfil) {
      return res.status(404).json({ mensagem: "Perfil de psicologo nao encontrado." })
    }

    const arquivoUrl = req.file ? `/uploads/${req.file.filename}` : null
    const arquivoTipo = req.file ? req.file.mimetype : null

    const postagem = await prisma.postagemPsicologo.create({
      data: {
        titulo,
        conteudo,
        arquivoUrl,
        arquivoTipo,
        psicologoId: perfil.id
      }
    })

    return res.status(201).json({
      mensagem: "Postagem criada com sucesso.",
      postagem
    })
  } catch (error) {
    return tratarErroServidor(res, "Erro ao criar postagem.")(error)
  }
}

export async function excluirPostagemPsicologo(req, res) {
  try {
    const id = Number(req.params.id)

    if (!Number.isInteger(id)) {
      return res.status(400).json({ mensagem: "Id invalido." })
    }

    const postagem = await prisma.postagemPsicologo.findUnique({
      where: { id },
      include: {
        psicologo: {
          select: {
            usuarioId: true
          }
        }
      }
    })

    if (!postagem) {
      return res.status(404).json({ mensagem: "Postagem nao encontrada." })
    }

    if (req.usuario.tipo !== "admin" && postagem.psicologo.usuarioId !== req.usuario.id) {
      return res.status(403).json({ mensagem: "Voce nao pode excluir esta postagem." })
    }

    await prisma.postagemPsicologo.delete({
      where: { id }
    })

    return res.json({ mensagem: "Postagem excluida com sucesso." })
  } catch (error) {
    return tratarErroServidor(res, "Erro ao excluir postagem.")(error)
  }
}

export async function atualizarVisibilidadePsicologo(req, res) {
  try {
    const id = Number(req.params.id)
    const { visivel } = req.body

    if (!Number.isInteger(id)) {
      return res.status(400).json({ mensagem: "Id invalido." })
    }

    if (typeof visivel !== "boolean") {
      return res.status(400).json({ mensagem: "Informe visivel como true ou false." })
    }

    const perfil = await prisma.psicologo.update({
      where: { id },
      data: { visivel },
      include: {
        usuario: {
          select: {
            id: true,
            nome: true,
            email: true,
            tipo: true
          }
        }
      }
    })

    await registrarLogAdministrativo({
      req,
      acao: visivel ? "perfil_exibido" : "perfil_ocultado",
      alvoTipo: "psicologo",
      alvoId: perfil.id,
      descricao: `${visivel ? "Exibiu" : "Ocultou"} o perfil de ${perfil.usuario.nome} (${perfil.usuario.email}).`
    })

    return res.json({
      mensagem: visivel ? "Perfil exibido." : "Perfil ocultado.",
      perfil
    })
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ mensagem: "Perfil nao encontrado." })
    }

    return tratarErroServidor(res, "Erro ao alterar visibilidade.")(error)
  }
}
