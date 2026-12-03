import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import prisma from "../prisma/cliente.js"
import { registrarLogAdministrativo } from "../services/adminLogService.js"
import { emailValido, textoValido } from "../utils/validacao.js"

const TIPOS_USUARIO = ["paciente", "candidato", "psicologo", "admin"]
const ADMIN_IMUTAVEL_EMAIL = "admin@teste.com"

function usuarioImutavel(usuario) {
  return usuario?.email === ADMIN_IMUTAVEL_EMAIL
}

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

function gerarToken(usuario) {
  return jwt.sign(
    { id: usuario.id, tipo: usuario.tipo },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  )
}

export async function cadastrar(req, res) {
  try {
    const { nome, email, senha } = req.body

    if (!nome || !email || !senha) {
      return res.status(400).json({ mensagem: "Preencha todos os campos." })
    }

    if (!textoValido(nome, { min: 2, max: 120 }) || !emailValido(email) || !textoValido(senha, { min: 6, max: 72 })) {
      return res.status(400).json({ mensagem: "Informe nome, e-mail e senha validos." })
    }

    const usuarioExiste = await prisma.usuario.findUnique({
      where: { email }
    })

    if (usuarioExiste) {
      return res.status(400).json({ mensagem: "E-mail ja cadastrado." })
    }

    const senhaCriptografada = await bcrypt.hash(senha, 10)

    const usuario = await prisma.usuario.create({
      data: {
        nome,
        email,
        senha: senhaCriptografada,
        tipo: "paciente"
      }
    })

    return res.status(201).json({
      mensagem: "Usuario cadastrado com sucesso.",
      usuario: {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        tipo: usuario.tipo,
        fotoUrl: usuario.fotoUrl
      }
    })
  } catch (error) {
    return tratarErroServidor(res, "Erro ao cadastrar usuario.")(error)
  }
}

export async function login(req, res) {
  try {
    const { email, senha } = req.body

    if (!email || !senha) {
      return res.status(400).json({ mensagem: "Informe e-mail e senha." })
    }

    if (!emailValido(email) || !textoValido(senha, { min: 1, max: 72 })) {
      return res.status(400).json({ mensagem: "Informe e-mail e senha validos." })
    }

    const usuario = await prisma.usuario.findUnique({
      where: { email }
    })

    if (!usuario) {
      return res.status(401).json({ mensagem: "E-mail ou senha invalidos." })
    }

    const senhaCorreta = await bcrypt.compare(senha, usuario.senha)

    if (!senhaCorreta) {
      return res.status(401).json({ mensagem: "E-mail ou senha invalidos." })
    }

    const token = gerarToken(usuario)

    return res.json({
      mensagem: "Login realizado com sucesso.",
      token,
      usuario: {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        tipo: usuario.tipo
      }
    })
  } catch (error) {
    return tratarErroServidor(res, "Erro ao realizar login.")(error)
  }
}

export async function listarUsuarios(req, res) {
  try {
    const usuarios = await prisma.usuario.findMany({
      orderBy: {
        id: "asc"
      },
      select: {
        id: true,
        nome: true,
        email: true,
        tipo: true,
        fotoUrl: true,
        psicologo: {
          select: {
            id: true,
            visivel: true
          }
        }
      }
    })

    return res.json(usuarios.map((usuario) => ({
      ...usuario,
      imutavel: usuarioImutavel(usuario)
    })))
  } catch (error) {
    return tratarErroServidor(res, "Erro ao listar usuarios.")(error)
  }
}

export async function atualizarUsuario(req, res) {
  try {
    const id = Number(req.params.id)
    const { senha, tipo } = req.body

    if (!Number.isInteger(id)) {
      return res.status(400).json({ mensagem: "Id invalido." })
    }

    if (tipo && !TIPOS_USUARIO.includes(tipo)) {
      return res.status(400).json({ mensagem: "Tipo de usuario invalido." })
    }

    const usuarioAtual = await prisma.usuario.findUnique({
      where: { id },
      select: {
        email: true
      }
    })

    if (!usuarioAtual) {
      return res.status(404).json({ mensagem: "Usuario nao encontrado." })
    }

    if (usuarioImutavel(usuarioAtual)) {
      return res.status(403).json({ mensagem: "Este administrador principal nao pode ser alterado." })
    }

    const data = {}

    if (tipo) data.tipo = tipo
    if (senha) data.senha = await bcrypt.hash(senha, 10)

    if (Object.keys(data).length === 0) {
      return res.status(400).json({ mensagem: "Informe ao menos um campo para atualizar." })
    }

    const usuario = await prisma.usuario.update({
      where: { id },
      data,
      select: {
        id: true,
        nome: true,
        email: true,
        tipo: true,
        fotoUrl: true
      }
    })

    await registrarLogAdministrativo({
      req,
      acao: "usuario_atualizado",
      alvoTipo: "usuario",
      alvoId: usuario.id,
      descricao: `Atualizou usuario ${usuario.nome} (${usuario.email}) para tipo ${usuario.tipo}.`
    })

    return res.json({
      mensagem: "Usuario atualizado com sucesso.",
      usuario
    })
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ mensagem: "Usuario nao encontrado." })
    }

    if (error.code === "P2002") {
      return res.status(400).json({ mensagem: "E-mail ja cadastrado." })
    }

    return tratarErroServidor(res, "Erro ao atualizar usuario.")(error)
  }
}

export async function excluirUsuario(req, res) {
  try {
    const id = Number(req.params.id)

    if (!Number.isInteger(id)) {
      return res.status(400).json({ mensagem: "Id invalido." })
    }

    if (req.usuario?.id === id) {
      return res.status(400).json({ mensagem: "Voce nao pode excluir seu proprio usuario." })
    }

    const usuarioAtual = await prisma.usuario.findUnique({
      where: { id },
      select: {
        email: true
      }
    })

    if (!usuarioAtual) {
      return res.status(404).json({ mensagem: "Usuario nao encontrado." })
    }

    if (usuarioImutavel(usuarioAtual)) {
      return res.status(403).json({ mensagem: "Este administrador principal nao pode ser excluido." })
    }

    const usuarioExcluido = await prisma.usuario.findUnique({
      where: { id },
      select: {
        nome: true,
        email: true,
        tipo: true,
        psicologo: {
          select: {
            id: true
          }
        }
      }
    })

    const psicologoId = usuarioExcluido.psicologo?.id
    const [
      casosPaciente,
      conversasPaciente,
      mensagensAutor,
      casosPsicologo,
      conversasPsicologo,
      relatoriosPsicologo,
      agendamentos
    ] = await Promise.all([
      prisma.casoPsicologico.count({ where: { pacienteUsuarioId: id } }),
      prisma.conversaChat.count({ where: { pacienteUsuarioId: id } }),
      prisma.mensagemChat.count({ where: { autorUsuarioId: id } }),
      psicologoId ? prisma.casoPsicologico.count({ where: { psicologoId } }) : 0,
      psicologoId ? prisma.conversaChat.count({ where: { psicologoId } }) : 0,
      psicologoId ? prisma.relatorioPsicologico.count({ where: { psicologoId } }) : 0,
      prisma.agendamento.count({ where: { OR: [{ pacienteUsuarioId: id }, ...(psicologoId ? [{ psicologoId }] : [])] } })
    ])
    const possuiHistoricoClinico = [
      casosPaciente,
      conversasPaciente,
      mensagensAutor,
      casosPsicologo,
      conversasPsicologo,
      relatoriosPsicologo,
      agendamentos
    ].some((total) => total > 0)

    if (possuiHistoricoClinico) {
      const senhaAnonima = await bcrypt.hash(`${Date.now()}-${id}`, 10)

      await prisma.$transaction(async (tx) => {
        await tx.inscricaoPush.deleteMany({ where: { usuarioId: id } })
        await tx.agendamento.updateMany({
          where: { status: "agendado", data: { gt: new Date() }, OR: [{ pacienteUsuarioId: id }, ...(psicologoId ? [{ psicologoId }] : [])] },
          data: { status: "cancelado", slotPaciente: null, slotPsicologo: null }
        })
        await tx.usuario.update({
          where: { id },
          data: {
            nome: "Usuario removido",
            email: `usuario-removido-${id}@historico.local`,
            senha: senhaAnonima,
            fotoUrl: null
          }
        })

        if (psicologoId) {
          await tx.psicologo.update({
            where: { id: psicologoId },
            data: {
              visivel: false,
              fotoUrl: null
            }
          })
        }

        await tx.solicitacaoPsicologo.deleteMany({
          where: { usuarioId: id }
        })
      })

      await registrarLogAdministrativo({
        req,
        acao: "usuario_anonimizado",
        alvoTipo: "usuario",
        alvoId: id,
        descricao: `Anonimizou usuario ${usuarioExcluido.nome} (${usuarioExcluido.email}) preservando casos, conversas e relatorios.`
      })

      return res.json({ mensagem: "Usuario removido da plataforma e historico clinico preservado." })
    }

    await prisma.$transaction(async (tx) => {
      const paciente = await tx.paciente.findUnique({
        where: { usuarioId: id },
        select: { id: true }
      })
      const psicologo = await tx.psicologo.findUnique({
        where: { usuarioId: id },
        select: { id: true }
      })

      if (paciente) {
        await tx.consulta.deleteMany({
          where: { pacienteId: paciente.id }
        })
        await tx.paciente.delete({
          where: { id: paciente.id }
        })
      }

      if (psicologo) {
        const conversas = await tx.conversaChat.findMany({
          where: { psicologoId: psicologo.id },
          select: { id: true }
        })
        const conversaIds = conversas.map((conversa) => conversa.id)

        if (conversaIds.length > 0) {
          await tx.mensagemChat.deleteMany({
            where: { conversaId: { in: conversaIds } }
          })
          await tx.conversaChat.deleteMany({
            where: { id: { in: conversaIds } }
          })
        }
        await tx.consulta.deleteMany({
          where: { psicologoId: psicologo.id }
        })
        await tx.casoPsicologico.deleteMany({
          where: { psicologoId: psicologo.id }
        })
        await tx.relatorioPsicologico.deleteMany({
          where: { psicologoId: psicologo.id }
        })
        await tx.postagemPsicologo.deleteMany({
          where: { psicologoId: psicologo.id }
        })
        await tx.agenda.deleteMany({
          where: { psicologoId: psicologo.id }
        })
        await tx.psicologo.delete({
          where: { id: psicologo.id }
        })
      }

      await tx.solicitacaoPsicologo.deleteMany({
        where: { usuarioId: id }
      })

      const conversasPaciente = await tx.conversaChat.findMany({
        where: { pacienteUsuarioId: id },
        select: { id: true }
      })
      const conversaPacienteIds = conversasPaciente.map((conversa) => conversa.id)

      if (conversaPacienteIds.length > 0) {
        await tx.mensagemChat.deleteMany({
          where: { conversaId: { in: conversaPacienteIds } }
        })
        await tx.conversaChat.deleteMany({
          where: { id: { in: conversaPacienteIds } }
        })
      }

      await tx.mensagemChat.deleteMany({
        where: { autorUsuarioId: id }
      })

      await tx.casoPsicologico.deleteMany({
        where: { pacienteUsuarioId: id }
      })

      await tx.usuario.delete({
        where: { id }
      })
    })

    await registrarLogAdministrativo({
      req,
      acao: "usuario_excluido",
      alvoTipo: "usuario",
      alvoId: id,
      descricao: `Excluiu usuario ${usuarioExcluido.nome} (${usuarioExcluido.email}) do tipo ${usuarioExcluido.tipo}.`
    })

    return res.json({ mensagem: "Usuario excluido com sucesso." })
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ mensagem: "Usuario nao encontrado." })
    }

    return tratarErroServidor(res, "Erro ao excluir usuario.")(error)
  }
}
