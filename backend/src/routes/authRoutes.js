import { Router } from "express"

import {
  atualizarUsuario,
  cadastrar,
  excluirUsuario,
  login,
  listarUsuarios
} from "../controllers/authController.js"
import {
  atualizarStatusCaso,
  criarCasoPsicologico,
  listarCasosDoPaciente,
  listarCasosDoPsicologo
} from "../controllers/casoController.js"
import {
  buscarConversa,
  enviarMensagem,
  listarConversas,
  obterOuCriarConversaComPsicologo
} from "../controllers/chatController.js"
import {
  aprovarSolicitacaoPsicologo,
  cadastrarCandidatoPsicologo,
  excluirSolicitacaoPsicologo,
  listarSolicitacoesPsicologo,
  recusarSolicitacaoPsicologo,
  solicitarAcessoPsicologo
} from "../controllers/solicitacaoPsicologoController.js"
import {
  atualizarMeuPerfilPsicologo,
  atualizarVisibilidadePsicologo,
  buscarMeuPerfilPsicologo,
  buscarPsicologoPublico,
  criarPostagemPsicologo,
  excluirPostagemPsicologo,
  listarPsicologosPublicos
} from "../controllers/psicologoController.js"
import {
  atualizarRelatorio,
  criarRelatorio,
  excluirRelatorio,
  listarRelatorios
} from "../controllers/relatorioController.js"
import { autenticar, exigirAdmin, exigirPsicologoOuAdmin } from "../middlewares/authToken.js"
import { upload } from "../middlewares/upload.js"

const router = Router()

router.post("/cadastro", cadastrar)
router.post("/cadastro-profissional", cadastrarCandidatoPsicologo)
router.post("/login", login)

router.get("/usuarios", autenticar, exigirAdmin, listarUsuarios)
router.put("/usuarios/:id", autenticar, exigirAdmin, atualizarUsuario)
router.delete("/usuarios/:id", autenticar, exigirAdmin, excluirUsuario)
router.post("/solicitacoes-psicologo", autenticar, solicitarAcessoPsicologo)
router.get("/solicitacoes-psicologo", autenticar, exigirAdmin, listarSolicitacoesPsicologo)
router.put("/solicitacoes-psicologo/:id/aprovar", autenticar, exigirAdmin, aprovarSolicitacaoPsicologo)
router.put("/solicitacoes-psicologo/:id/recusar", autenticar, exigirAdmin, recusarSolicitacaoPsicologo)
router.delete("/solicitacoes-psicologo/:id", autenticar, exigirAdmin, excluirSolicitacaoPsicologo)

router.get("/psicologos", autenticar, listarPsicologosPublicos)
router.get("/psicologos/:id", autenticar, buscarPsicologoPublico)
router.post("/casos", autenticar, criarCasoPsicologico)
router.get("/paciente/casos", autenticar, listarCasosDoPaciente)
router.get("/chats", autenticar, listarConversas)
router.get("/chats/psicologo/:psicologoId", autenticar, obterOuCriarConversaComPsicologo)
router.get("/chats/conversa/:id", autenticar, buscarConversa)
router.post("/chats/conversa/:id/mensagens", autenticar, enviarMensagem)

router.get("/psicologo/perfil", autenticar, exigirPsicologoOuAdmin, buscarMeuPerfilPsicologo)
router.put("/psicologo/perfil", autenticar, exigirPsicologoOuAdmin, upload.single("foto"), atualizarMeuPerfilPsicologo)
router.post("/psicologo/postagens", autenticar, exigirPsicologoOuAdmin, upload.single("arquivo"), criarPostagemPsicologo)
router.delete("/psicologo/postagens/:id", autenticar, exigirPsicologoOuAdmin, excluirPostagemPsicologo)
router.get("/psicologo/casos", autenticar, exigirPsicologoOuAdmin, listarCasosDoPsicologo)
router.put("/psicologo/casos/:id/status", autenticar, exigirPsicologoOuAdmin, atualizarStatusCaso)
router.get("/psicologo/relatorios", autenticar, exigirPsicologoOuAdmin, listarRelatorios)
router.post("/psicologo/relatorios", autenticar, exigirPsicologoOuAdmin, criarRelatorio)
router.put("/psicologo/relatorios/:id", autenticar, exigirPsicologoOuAdmin, atualizarRelatorio)
router.delete("/psicologo/relatorios/:id", autenticar, exigirPsicologoOuAdmin, excluirRelatorio)
router.put("/psicologos/:id/visibilidade", autenticar, exigirAdmin, atualizarVisibilidadePsicologo)

export default router
