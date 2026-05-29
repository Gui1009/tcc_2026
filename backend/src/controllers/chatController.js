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

const includeConversa = {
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
          id: true,
          nome: true,
          email: true
        }
      }
    }
  },
  mensagens: {
    orderBy: {
      criadoEm: "asc"
    },
    include: {
      autorUsuario: {
        select: {
          id: true,
          nome: true,
          tipo: true
        }
      }
    }
  }
}

async function usuarioPodeAcessarConversa(req, conversa) {
  if (req.usuario.tipo === "admin") return true
  if (conversa.pacienteUsuarioId === req.usuario.id) return true

  const perfil = await prisma.psicologo.findUnique({
    where: { usuarioId: req.usuario.id },
    select: { id: true }
  })

  return perfil?.id === conversa.psicologoId
}

export async function obterOuCriarConversaComPsicologo(req, res) {
  try {
    const psicologoId = Number(req.params.psicologoId)

    if (!["paciente", "candidato"].includes(req.usuario.tipo)) {
      return res.status(403).json({ mensagem: "Apenas pacientes podem iniciar conversa por aqui." })
    }

    if (!Number.isInteger(psicologoId)) {
      return res.status(400).json({ mensagem: "Id invalido." })
    }

    const psicologo = await prisma.psicologo.findFirst({
      where: {
        id: psicologoId,
        visivel: true,
        usuario: {
          tipo: "psicologo"
        }
      }
    })

    if (!psicologo) {
      return res.status(404).json({ mensagem: "Psicologo nao encontrado." })
    }

    const conversa = await prisma.conversaChat.upsert({
      where: {
        pacienteUsuarioId_psicologoId: {
          pacienteUsuarioId: req.usuario.id,
          psicologoId
        }
      },
      update: {},
      create: {
        pacienteUsuarioId: req.usuario.id,
        psicologoId
      },
      include: includeConversa
    })

    return res.json(conversa)
  } catch (error) {
    return tratarErroServidor(res, "Erro ao abrir conversa.")(error)
  }
}

export async function buscarConversa(req, res) {
  try {
    const id = Number(req.params.id)

    if (!Number.isInteger(id)) {
      return res.status(400).json({ mensagem: "Id invalido." })
    }

    const conversa = await prisma.conversaChat.findUnique({
      where: { id },
      include: includeConversa
    })

    if (!conversa) {
      return res.status(404).json({ mensagem: "Conversa nao encontrada." })
    }

    const permitido = await usuarioPodeAcessarConversa(req, conversa)

    if (!permitido) {
      return res.status(403).json({ mensagem: "Voce nao pode acessar esta conversa." })
    }

    return res.json(conversa)
  } catch (error) {
    return tratarErroServidor(res, "Erro ao buscar conversa.")(error)
  }
}

export async function listarConversas(req, res) {
  try {
    let where = {}

    if (["paciente", "candidato"].includes(req.usuario.tipo)) {
      where = { pacienteUsuarioId: req.usuario.id }
    }

    if (req.usuario.tipo === "psicologo") {
      const perfil = await prisma.psicologo.findUnique({
        where: { usuarioId: req.usuario.id },
        select: { id: true }
      })

      if (!perfil) {
        return res.status(404).json({ mensagem: "Perfil de psicologo nao encontrado." })
      }

      where = { psicologoId: perfil.id }
    }

    const conversas = await prisma.conversaChat.findMany({
      where,
      orderBy: {
        atualizadoEm: "desc"
      },
      include: includeConversa
    })

    return res.json(conversas)
  } catch (error) {
    return tratarErroServidor(res, "Erro ao listar conversas.")(error)
  }
}

export async function enviarMensagem(req, res) {
  try {
    const conversaId = Number(req.params.id)
    const { texto } = req.body

    if (!Number.isInteger(conversaId)) {
      return res.status(400).json({ mensagem: "Id invalido." })
    }

    if (!texto?.trim()) {
      return res.status(400).json({ mensagem: "Digite uma mensagem." })
    }

    const conversa = await prisma.conversaChat.findUnique({
      where: { id: conversaId }
    })

    if (!conversa) {
      return res.status(404).json({ mensagem: "Conversa nao encontrada." })
    }

    const permitido = await usuarioPodeAcessarConversa(req, conversa)

    if (!permitido) {
      return res.status(403).json({ mensagem: "Voce nao pode enviar mensagem nesta conversa." })
    }

    await prisma.mensagemChat.create({
      data: {
        texto,
        conversaId,
        autorUsuarioId: req.usuario.id
      }
    })

    await prisma.conversaChat.update({
      where: { id: conversaId },
      data: {}
    })

    const conversaAtualizada = await prisma.conversaChat.findUnique({
      where: { id: conversaId },
      include: includeConversa
    })

    return res.status(201).json({
      mensagem: "Mensagem enviada.",
      conversa: conversaAtualizada
    })
  } catch (error) {
    return tratarErroServidor(res, "Erro ao enviar mensagem.")(error)
  }
}
