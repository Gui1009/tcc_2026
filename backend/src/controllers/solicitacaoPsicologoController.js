import prisma from "../prisma/cliente.js"
import bcrypt from "bcrypt"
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

export async function solicitarAcessoPsicologo(req, res) {
  try {
    const { especialidade, experiencia, crp, biografia } = req.body

    if (!especialidade || !experiencia || !crp || !biografia) {
      return res.status(400).json({ mensagem: "Preencha todos os campos." })
    }

    const usuario = await prisma.usuario.findUnique({
      where: { id: req.usuario.id },
      select: { tipo: true }
    })

    if (!usuario) {
      return res.status(404).json({ mensagem: "Usuario nao encontrado." })
    }

    if (usuario.tipo === "psicologo") {
      return res.status(400).json({ mensagem: "Usuario ja possui acesso de psicologo." })
    }

    const solicitacaoPendente = await prisma.solicitacaoPsicologo.findFirst({
      where: {
        usuarioId: req.usuario.id,
        status: "pendente"
      }
    })

    if (solicitacaoPendente) {
      return res.status(400).json({ mensagem: "Voce ja possui uma solicitacao pendente." })
    }

    const solicitacao = await prisma.solicitacaoPsicologo.create({
      data: {
        especialidade,
        experiencia: Number(experiencia),
        crp,
        biografia,
        usuarioId: req.usuario.id
      },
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

    return res.status(201).json({
      mensagem: "Solicitacao enviada com sucesso.",
      solicitacao
    })
  } catch (error) {
    return tratarErroServidor(res, "Erro ao enviar solicitacao.")(error)
  }
}

export async function cadastrarCandidatoPsicologo(req, res) {
  try {
    const { nome, email, senha, especialidade, experiencia, crp, biografia } = req.body

    if (!nome || !email || !senha || !especialidade || !experiencia || !crp || !biografia) {
      return res.status(400).json({ mensagem: "Preencha todos os campos." })
    }

    const usuarioExiste = await prisma.usuario.findUnique({
      where: { email }
    })

    if (usuarioExiste) {
      return res.status(400).json({ mensagem: "E-mail ja cadastrado." })
    }

    const senhaCriptografada = await bcrypt.hash(senha, 10)

    const resultado = await prisma.$transaction(async (tx) => {
      const usuario = await tx.usuario.create({
        data: {
          nome,
          email,
          senha: senhaCriptografada,
          tipo: "candidato"
        },
        select: {
          id: true,
          nome: true,
          email: true,
          tipo: true
        }
      })

      const solicitacao = await tx.solicitacaoPsicologo.create({
        data: {
          especialidade,
          experiencia: Number(experiencia),
          crp,
          biografia,
          usuarioId: usuario.id
        }
      })

      return { usuario, solicitacao }
    })

    return res.status(201).json({
      mensagem: "Cadastro profissional enviado para analise.",
      ...resultado
    })
  } catch (error) {
    return tratarErroServidor(res, "Erro ao cadastrar candidato.")(error)
  }
}

export async function listarSolicitacoesPsicologo(req, res) {
  try {
    const solicitacoes = await prisma.solicitacaoPsicologo.findMany({
      orderBy: {
        criadoEm: "desc"
      },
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

    return res.json(solicitacoes)
  } catch (error) {
    return tratarErroServidor(res, "Erro ao listar solicitacoes.")(error)
  }
}

export async function aprovarSolicitacaoPsicologo(req, res) {
  try {
    const id = Number(req.params.id)

    if (!Number.isInteger(id)) {
      return res.status(400).json({ mensagem: "Id invalido." })
    }

    const solicitacao = await prisma.solicitacaoPsicologo.findUnique({
      where: { id },
      include: {
        usuario: {
          select: {
            nome: true,
            email: true
          }
        }
      }
    })

    if (!solicitacao) {
      return res.status(404).json({ mensagem: "Solicitacao nao encontrada." })
    }

    if (solicitacao.status !== "pendente") {
      return res.status(400).json({ mensagem: "Solicitacao ja foi analisada." })
    }

    const resultado = await prisma.$transaction(async (tx) => {
      const usuario = await tx.usuario.update({
        where: { id: solicitacao.usuarioId },
        data: { tipo: "psicologo" },
        select: {
          id: true,
          nome: true,
          email: true,
          tipo: true
        }
      })

      await tx.psicologo.upsert({
        where: { usuarioId: solicitacao.usuarioId },
        update: {
          especialidade: solicitacao.especialidade,
          experiencia: solicitacao.experiencia,
          crp: solicitacao.crp,
          biografia: solicitacao.biografia
        },
        create: {
          especialidade: solicitacao.especialidade,
          experiencia: solicitacao.experiencia,
          crp: solicitacao.crp,
          biografia: solicitacao.biografia,
          usuarioId: solicitacao.usuarioId
        }
      })

      const solicitacaoAtualizada = await tx.solicitacaoPsicologo.update({
        where: { id },
        data: { status: "aprovada" }
      })

      return { usuario, solicitacao: solicitacaoAtualizada }
    })

    await registrarLogAdministrativo({
      req,
      acao: "solicitacao_aprovada",
      alvoTipo: "solicitacao_psicologo",
      alvoId: id,
      descricao: `Aprovou solicitacao de psicologo de ${solicitacao.usuario.nome} (${solicitacao.usuario.email}).`
    })

    return res.json({
      mensagem: "Solicitacao aprovada com sucesso.",
      ...resultado
    })
  } catch (error) {
    return tratarErroServidor(res, "Erro ao aprovar solicitacao.")(error)
  }
}

export async function recusarSolicitacaoPsicologo(req, res) {
  try {
    const id = Number(req.params.id)

    if (!Number.isInteger(id)) {
      return res.status(400).json({ mensagem: "Id invalido." })
    }

    const solicitacao = await prisma.solicitacaoPsicologo.findUnique({
      where: { id },
      include: {
        usuario: {
          select: {
            nome: true,
            email: true
          }
        }
      }
    })

    if (!solicitacao) {
      return res.status(404).json({ mensagem: "Solicitacao nao encontrada." })
    }

    if (solicitacao.status !== "pendente") {
      return res.status(400).json({ mensagem: "Solicitacao ja foi analisada." })
    }

    const resultado = await prisma.$transaction(async (tx) => {
      const solicitacaoAtualizada = await tx.solicitacaoPsicologo.update({
        where: { id },
        data: { status: "recusada" }
      })

      await tx.usuario.update({
        where: { id: solicitacao.usuarioId },
        data: { tipo: "paciente" }
      })

      return solicitacaoAtualizada
    })

    await registrarLogAdministrativo({
      req,
      acao: "solicitacao_recusada",
      alvoTipo: "solicitacao_psicologo",
      alvoId: id,
      descricao: `Recusou solicitacao de psicologo de ${solicitacao.usuario.nome} (${solicitacao.usuario.email}).`
    })

    return res.json({
      mensagem: "Solicitacao recusada.",
      solicitacao: resultado
    })
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ mensagem: "Solicitacao nao encontrada." })
    }

    return tratarErroServidor(res, "Erro ao recusar solicitacao.")(error)
  }
}

export async function excluirSolicitacaoPsicologo(req, res) {
  try {
    const id = Number(req.params.id)

    if (!Number.isInteger(id)) {
      return res.status(400).json({ mensagem: "Id invalido." })
    }

    const solicitacao = await prisma.solicitacaoPsicologo.findUnique({
      where: { id },
      include: {
        usuario: {
          select: {
            nome: true,
            email: true
          }
        }
      }
    })

    if (!solicitacao) {
      return res.status(404).json({ mensagem: "Solicitacao nao encontrada." })
    }

    await prisma.solicitacaoPsicologo.delete({
      where: { id }
    })

    await registrarLogAdministrativo({
      req,
      acao: "solicitacao_excluida",
      alvoTipo: "solicitacao_psicologo",
      alvoId: id,
      descricao: `Excluiu solicitacao de psicologo de ${solicitacao.usuario.nome} (${solicitacao.usuario.email}).`
    })

    return res.json({ mensagem: "Solicitacao excluida com sucesso." })
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ mensagem: "Solicitacao nao encontrada." })
    }

    return tratarErroServidor(res, "Erro ao excluir solicitacao.")(error)
  }
}
