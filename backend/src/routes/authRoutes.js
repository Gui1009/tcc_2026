import { Router } from "express"

import {
  buscarDetalhesUsuario,
  listarLogsAdministrativos,
  obterResumoAdmin
} from "../controllers/adminController.js"
import {
  atualizarUsuario,
  cadastrar,
  excluirUsuario,
  login,
  listarUsuarios
} from "../controllers/authController.js"
import {
  atualizarMinhaConta,
  buscarMinhaConta,
  trocarMinhaSenha
} from "../controllers/contaController.js"
import {
  atualizarStatusCaso,
  atualizarPrioridadeCaso,
  criarCasoPsicologico,
  listarCasosDoPaciente,
  listarCasosDoPsicologo,
  listarPacientesAtivosDoPsicologo
} from "../controllers/casoController.js"
import {
  buscarConversa,
  buscarMensagens,
  marcarLidas,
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
import { disponibilidade, agendar, minhasConsultas, cancelarConsulta, exportarCalendario, obterGrade, salvarGrade, registrarResultado } from "../controllers/agendaController.js"
import { obterIndicadores } from "../controllers/indicadoresController.js"
import { configuracaoPush, salvarInscricao, removerInscricao } from "../controllers/pushController.js"

const router = Router()

router.get("/psicologo/agenda", autenticar, obterGrade)
router.put("/psicologo/agenda", autenticar, salvarGrade)

router.get("/agenda/psicologos/:id", autenticar, disponibilidade)
router.get("/consultas", autenticar, minhasConsultas)
router.get("/indicadores", autenticar, obterIndicadores)
router.put("/consultas/:id/resultado", autenticar, registrarResultado)
router.post("/consultas", autenticar, agendar)
router.put("/consultas/:id/cancelar", autenticar, cancelarConsulta)
router.get("/consultas/:id/calendario", autenticar, exportarCalendario)
router.get("/notificacoes/config", autenticar, configuracaoPush)
router.post("/notificacoes/inscricoes", autenticar, salvarInscricao)
router.delete("/notificacoes/inscricoes", autenticar, removerInscricao)

router.post("/cadastro", cadastrar)
router.post("/cadastro-profissional", cadastrarCandidatoPsicologo)
router.post("/login", login)

router.get("/me", autenticar, buscarMinhaConta)
router.put("/me", autenticar, upload.single("foto"), atualizarMinhaConta)
router.put("/me/senha", autenticar, trocarMinhaSenha)
router.get("/admin/resumo", autenticar, exigirAdmin, obterResumoAdmin)
router.get("/admin/logs", autenticar, exigirAdmin, listarLogsAdministrativos)
router.get("/admin/usuarios/:id", autenticar, exigirAdmin, buscarDetalhesUsuario)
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
router.get("/chats/conversa/:id/mensagens", autenticar, buscarMensagens)
router.put("/chats/conversa/:id/lidas", autenticar, marcarLidas)
router.post("/chats/conversa/:id/mensagens", autenticar, enviarMensagem)

router.get("/psicologo/perfil", autenticar, exigirPsicologoOuAdmin, buscarMeuPerfilPsicologo)
router.put("/psicologo/perfil", autenticar, exigirPsicologoOuAdmin, upload.single("foto"), atualizarMeuPerfilPsicologo)
router.post("/psicologo/postagens", autenticar, exigirPsicologoOuAdmin, upload.single("arquivo"), criarPostagemPsicologo)
router.delete("/psicologo/postagens/:id", autenticar, exigirPsicologoOuAdmin, excluirPostagemPsicologo)
router.get("/psicologo/pacientes-ativos", autenticar, exigirPsicologoOuAdmin, listarPacientesAtivosDoPsicologo)
router.get("/psicologo/casos", autenticar, exigirPsicologoOuAdmin, listarCasosDoPsicologo)
router.put("/psicologo/casos/:id/prioridade", autenticar, exigirPsicologoOuAdmin, atualizarPrioridadeCaso)
router.put("/psicologo/casos/:id/status", autenticar, exigirPsicologoOuAdmin, atualizarStatusCaso)
router.get("/psicologo/relatorios", autenticar, exigirPsicologoOuAdmin, listarRelatorios)
router.post("/psicologo/relatorios", autenticar, exigirPsicologoOuAdmin, criarRelatorio)
router.put("/psicologo/relatorios/:id", autenticar, exigirPsicologoOuAdmin, atualizarRelatorio)
router.delete("/psicologo/relatorios/:id", autenticar, exigirPsicologoOuAdmin, excluirRelatorio)
router.put("/psicologos/:id/visibilidade", autenticar, exigirAdmin, atualizarVisibilidadePsicologo)

export default router
