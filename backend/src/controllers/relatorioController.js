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

async function buscarPerfil(req, res) {
  const perfil = await prisma.psicologo.findUnique({
    where: { usuarioId: req.usuario.id }
  })

  if (!perfil) {
    res.status(404).json({ mensagem: "Perfil de psicologo nao encontrado." })
    return null
  }

  return perfil
}

export async function criarRelatorio(req, res) {
  try {
    const { paciente, titulo, prioridade, conteudo } = req.body
    const prioridadesPermitidas = ["Baixa", "Media", "Alta", "Urgente"]

    if (req.usuario.tipo !== "psicologo") {
      return res.status(403).json({ mensagem: "Apenas psicologos podem criar relatorios." })
    }

    const perfil = await buscarPerfil(req, res)

    if (!perfil) return

    if (!paciente || !titulo || !prioridade || !conteudo) {
      return res.status(400).json({ mensagem: "Preencha todos os campos do relatorio." })
    }

    if (!prioridadesPermitidas.includes(prioridade)) {
      return res.status(400).json({ mensagem: "Prioridade invalida." })
    }

    if (
      !textoValido(paciente, { min: 2, max: 120 }) ||
      !textoValido(titulo, { min: 3, max: 120 }) ||
      !textoValido(conteudo, { min: 10, max: 5000 })
    ) {
      return res.status(400).json({ mensagem: "Informe paciente, titulo e conteudo validos." })
    }

    const relatorio = await prisma.relatorioPsicologico.create({
      data: {
        paciente,
        titulo,
        prioridade,
        conteudo,
        psicologoId: perfil.id
      }
    })

    return res.status(201).json({
      mensagem: "Relatorio salvo com sucesso.",
      relatorio
    })
  } catch (error) {
    return tratarErroServidor(res, "Erro ao criar relatorio.")(error)
  }
}

export async function listarRelatorios(req, res) {
  try {
    const perfil = req.usuario.tipo === "admin" ? null : await buscarPerfil(req, res)

    if (req.usuario.tipo !== "admin" && !perfil) return

    const relatorios = await prisma.relatorioPsicologico.findMany({
      where: req.usuario.tipo === "admin" ? {} : { psicologoId: perfil.id },
      orderBy: {
        criadoEm: "desc"
      }
    })

    return res.json(relatorios)
  } catch (error) {
    return tratarErroServidor(res, "Erro ao listar relatorios.")(error)
  }
}

export async function atualizarRelatorio(req, res) {
  try {
    const id = Number(req.params.id)
    const { paciente, titulo, prioridade, conteudo } = req.body
    const prioridadesPermitidas = ["Baixa", "Media", "Alta", "Urgente"]

    if (!Number.isInteger(id)) {
      return res.status(400).json({ mensagem: "Id invalido." })
    }

    if (!paciente || !titulo || !prioridade || !conteudo) {
      return res.status(400).json({ mensagem: "Preencha todos os campos do relatorio." })
    }

    if (!prioridadesPermitidas.includes(prioridade)) {
      return res.status(400).json({ mensagem: "Prioridade invalida." })
    }

    if (
      !textoValido(paciente, { min: 2, max: 120 }) ||
      !textoValido(titulo, { min: 3, max: 120 }) ||
      !textoValido(conteudo, { min: 10, max: 5000 })
    ) {
      return res.status(400).json({ mensagem: "Informe paciente, titulo e conteudo validos." })
    }

    const relatorio = await prisma.relatorioPsicologico.findUnique({
      where: { id },
      include: {
        psicologo: {
          select: {
            usuarioId: true
          }
        }
      }
    })

    if (!relatorio) {
      return res.status(404).json({ mensagem: "Relatorio nao encontrado." })
    }

    if (req.usuario.tipo !== "admin" && relatorio.psicologo.usuarioId !== req.usuario.id) {
      return res.status(403).json({ mensagem: "Voce nao pode editar este relatorio." })
    }

    const relatorioAtualizado = await prisma.relatorioPsicologico.update({
      where: { id },
      data: {
        paciente,
        titulo,
        prioridade,
        conteudo
      }
    })

    return res.json({
      mensagem: "Relatorio atualizado com sucesso.",
      relatorio: relatorioAtualizado
    })
  } catch (error) {
    return tratarErroServidor(res, "Erro ao atualizar relatorio.")(error)
  }
}

export async function excluirRelatorio(req, res) {
  try {
    const id = Number(req.params.id)

    if (!Number.isInteger(id)) {
      return res.status(400).json({ mensagem: "Id invalido." })
    }

    const relatorio = await prisma.relatorioPsicologico.findUnique({
      where: { id },
      include: {
        psicologo: {
          select: {
            usuarioId: true
          }
        }
      }
    })

    if (!relatorio) {
      return res.status(404).json({ mensagem: "Relatorio nao encontrado." })
    }

    if (req.usuario.tipo !== "admin" && relatorio.psicologo.usuarioId !== req.usuario.id) {
      return res.status(403).json({ mensagem: "Voce nao pode apagar este relatorio." })
    }

    await prisma.relatorioPsicologico.delete({
      where: { id }
    })

    return res.json({ mensagem: "Relatorio apagado com sucesso." })
  } catch (error) {
    return tratarErroServidor(res, "Erro ao apagar relatorio.")(error)
  }
}
