import bcrypt from "bcrypt"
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

function selecionarUsuario() {
  return {
    id: true,
    nome: true,
    email: true,
    tipo: true,
    fotoUrl: true
  }
}

export async function buscarMinhaConta(req, res) {
  try {
    const usuario = await prisma.usuario.findUnique({
      where: { id: req.usuario.id },
      select: selecionarUsuario()
    })

    if (!usuario) {
      return res.status(404).json({ mensagem: "Usuario nao encontrado." })
    }

    return res.json(usuario)
  } catch (error) {
    return tratarErroServidor(res, "Erro ao buscar conta.")(error)
  }
}

export async function atualizarMinhaConta(req, res) {
  try {
    const { nome } = req.body
    const fotoUrl = req.file ? `/uploads/${req.file.filename}` : undefined

    if (!textoValido(nome, { min: 2, max: 120 })) {
      return res.status(400).json({ mensagem: "Informe um nome valido." })
    }

    const data = { nome }

    if (fotoUrl) {
      data.fotoUrl = fotoUrl
    }

    if (fotoUrl && req.usuario.tipo === "psicologo") {
      await prisma.psicologo.updateMany({
        where: { usuarioId: req.usuario.id },
        data: { fotoUrl }
      })
    }

    const usuario = await prisma.usuario.update({
      where: { id: req.usuario.id },
      data,
      select: selecionarUsuario()
    })

    return res.json({
      mensagem: "Conta atualizada com sucesso.",
      usuario
    })
  } catch (error) {
    return tratarErroServidor(res, "Erro ao atualizar conta.")(error)
  }
}

export async function trocarMinhaSenha(req, res) {
  try {
    const { senhaAtual, novaSenha } = req.body

    if (!textoValido(senhaAtual, { min: 1, max: 72 }) || !textoValido(novaSenha, { min: 6, max: 72 })) {
      return res.status(400).json({ mensagem: "Informe a senha atual e uma nova senha valida." })
    }

    const usuario = await prisma.usuario.findUnique({
      where: { id: req.usuario.id }
    })

    if (!usuario) {
      return res.status(404).json({ mensagem: "Usuario nao encontrado." })
    }

    const senhaCorreta = await bcrypt.compare(senhaAtual, usuario.senha)

    if (!senhaCorreta) {
      return res.status(401).json({ mensagem: "Senha atual incorreta." })
    }

    const senhaHash = await bcrypt.hash(novaSenha, 10)

    await prisma.usuario.update({
      where: { id: req.usuario.id },
      data: {
        senha: senhaHash
      }
    })

    return res.json({ mensagem: "Senha alterada com sucesso." })
  } catch (error) {
    return tratarErroServidor(res, "Erro ao trocar senha.")(error)
  }
}
