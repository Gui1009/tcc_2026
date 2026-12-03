# Sistema de Atendimento Psicologico

Sistema web para conectar pacientes e psicologos, com painel administrativo para controle de usuarios, solicitacoes e logs.

## Tecnologias

- Frontend: React, Vite, Tailwind CSS e lucide-react
- Backend: Node.js, Express, Prisma, MySQL, JWT e WebSocket

## Como Rodar

### Backend

```bash
cd backend
npm install
npm run dev
```

O backend roda em `http://localhost:3000`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

O frontend roda em `http://localhost:5173`.

## Usuario Admin Local

- Email: `admin@teste.com`
- Senha temporaria: `admin123`

O admin principal e imutavel: nao pode ter o cargo alterado nem ser excluido pelo painel.

## Funcionalidades

- Cadastro e login de pacientes
- Cadastro profissional com aprovacao administrativa
- Painel do paciente com psicologos recomendados e acompanhamentos
- Envio de caso psicologico para um psicologo
- Painel do psicologo com casos, mensagens, perfil e relatorios
- Aceite ou recusa de casos pelo psicologo
- Chat privado com atualizacao em tempo real, reconexao e envio sem duplicacao
- Contadores de mensagens nao lidas e notificacoes sem conteudo da conversa
- Relatorios psicologicos com sugestao de pacientes atendidos
- Perfil profissional com foto, biografia e postagens
- Configuracoes da conta com foto, nome e troca de senha
- Painel administrativo com resumo, logs, filtros e detalhes de usuario
- Logs de acoes administrativas importantes

## Regras Principais

- Paciente so acessa chat e agenda quando o caso foi aceito.
- Psicologo so ve casos, conversas e relatorios ligados ao seu perfil.
- Admin pode gerenciar usuarios, solicitacoes e perfis.
- Admin nao pode ler, listar ou enviar mensagens nas conversas clinicas.
- O backend valida permissoes mesmo quando o frontend esconde botoes.

## Testes

```bash
cd backend
npm test
```

Os testes cobrem autenticacao basica e regras criticas de conversa.

## Agenda e lembretes no celular

A agenda permite reservar e cancelar consultas de uma hora, consultar os agendamentos
do paciente ou do psicologo e baixar um evento `.ics` com alerta de 30 minutos.
O paciente precisa ter um caso aceito pelo profissional. Reservas simultaneas sao
protegidas por indices unicos no banco, tanto para o paciente como para o psicologo.
Os horarios atuais sao 09:00, 10:30, 14:00, 15:30 e 17:00, no fuso America/Cuiaba
(UTC-4), com antecedencia maxima de 90 dias. Na sua agenda, cada psicologo escolhe
quais desses horarios atende em cada dia da semana. Um dia sem horarios fica fechado.
A grade inicial preserva os horarios anteriores; alterar disponibilidade nao cancela
consultas ja marcadas. Reservas e alteracoes de grade usam o mesmo bloqueio no banco.

Preparacao do backend (MySQL deve estar ligado):

```bash
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
node scripts/configurar-push.js
npm run dev
```

O script gera um par de chaves VAPID no `.env` local, preservando chaves existentes.
Nao publique a chave privada. Antes de publicar, ajuste `VAPID_SUBJECT` para um
contato `mailto:` valido ou a URL HTTPS do projeto. Configure `FRONTEND_URL` no
backend e `VITE_API_URL` no frontend com os enderecos reais. `localhost` no telefone
aponta para o proprio telefone, nao para o computador que executa o backend.

No celular, acesse por HTTPS, abra a agenda e toque em **Ativar notificacoes**.
No iPhone, adicione o sistema a Tela de Inicio e abra por ela antes de ativar.
E preciso autorizar as notificacoes no aparelho. A entrega depende de internet,
do navegador e das configuracoes do sistema operacional.

O backend verifica a cada 15 segundos as confirmacoes e os lembretes pendentes;
ele precisa permanecer ligado. O estado de envio e salvo no MySQL, inclusive para
retomar apos reinicio. Lembretes vencidos nao sao enviados depois do inicio da consulta.
O processamento atual deve rodar em uma unica instancia do backend; varias replicas
exigiriam um worker com bloqueio distribuido. Falhas temporarias sao tentadas novamente;
em caso de interrupcao entre envio e persistencia pode ocorrer repeticao, usando a
mesma tag para substituir a notificacao no aparelho. Inscricoes expiradas sao removidas.

Depois de reservar, toque em **Adicionar ao calendario**, abra o `.ics` no aplicativo
de calendario e confirme a inclusao e o alerta. A importacao depende do aplicativo;
se ele ignorar o alarme, configure 30 minutos manualmente. O evento e uma copia:
cancelar no sistema nao remove o evento ja importado no telefone.

Verificacoes adicionais:

```powershell
cd backend
npm test
$env:VERIFICAR_AGENDA='1'
node scripts/verificar-agenda.js
```

O ultimo comando testa reserva concorrente, permissoes, calendario e cancelamento
no banco configurado, criando e removendo apenas seus proprios registros temporarios.
Os testes automatizados simulam o provedor push; entrega real e importacao do evento
devem ser verificadas no celular apos publicar por HTTPS.

## Chat finalizado

Pacientes e psicologos acessam `/mensagens` para ver suas conversas e contadores de
nao lidas. Uma conversa so pode ser acessada pelos dois participantes, enquanto
houver um caso aceito. O administrador continua gerenciando contas, sem acesso ao
conteudo dos chats. O banco permanece acessivel a quem administra a infraestrutura;
este recurso nao e criptografia ponta a ponta.

O envio usa HTTP autenticado com um `clientId` gerado no navegador. O banco garante
unicidade por conversa, autor e identificador: repetir um envio sem confirmacao
retorna a mesma mensagem. O texto fica na tela ate a confirmacao; ao falhar, o botao
**Tentar novamente** reutiliza o identificador. O rascunho nao e salvo em disco e
nao sobrevive a fechar ou recarregar a pagina.

O WebSocket sinaliza novas mensagens; o conteudo e buscado novamente por HTTP com
verificacao de permissao. A autenticacao do socket acontece na primeira mensagem,
sem token na URL, e a conexao fecha ao expirar a sessao. O frontend reconecta com
intervalo crescente e recupera mensagens por cursor. Tambem atualiza periodicamente
quando a pagina esta visivel. `VITE_API_URL` determina o endereco HTTP e WS/WSS;
se o proxy usar outro caminho para WebSocket, defina `VITE_WS_URL` no frontend.
O proxy de publicacao deve encaminhar o upgrade de `/ws`.

O historico vem em paginas de 50 mensagens. A lista de conversas retorna somente a
ultima mensagem e a contagem de nao lidas. Leitura e registrada quando a conversa
esta visivel, em foco e posicionada no final. A rolagem preserva a posicao de quem
consulta o historico. Enter envia; Shift+Enter quebra a linha; limite de 2000 caracteres.

O worker envia avisos genericos de mensagens nao lidas com ate 24 horas. Mensagens
existentes antes da migracao nao disparam avisos retroativos. A configuracao VAPID
e a permissao no aparelho sao compartilhadas com os lembretes da agenda. Ative os
avisos pela lista de conversas ou pelo chat. A entrega real no celular ainda precisa
ser validada em HTTPS; `VAPID_SUBJECT=https://localhost` e apenas uma configuracao
local, nao aceita para entrega em dispositivos Apple.

Teste de integracao com dados ficticios temporarios (MySQL local):

```powershell
cd backend
$env:VERIFICAR_CHAT='1'
node scripts/verificar-chat.js
```

Verifica HTTP e WebSocket reais, acesso indevido, reenvio concorrente, contagem de
nao lidas, paginacao, reconexao, revogacao de acesso e disponibilidade semanal.
Os registros criados pelo teste sao removidos ao terminar.

## Resultados das consultas e indicadores

Na agenda, o psicologo responsavel pode registrar uma consulta como **Realizada**
ou **Falta** depois do termino previsto (uma hora apos o inicio). Pacientes e
administradores nao podem registrar resultados. Consultas canceladas nao aceitam
resultado. Se houver engano, o profissional pode alternar entre realizada e falta;
alteracoes simultaneas sao rejeitadas quando a tela utiliza um estado desatualizado.
Uma consulta passada nao vira falta automaticamente: fica aguardando resultado.

O menu **Indicadores** abre `/indicadores`, com filtro de ate 366 dias pela data da
consulta e dias completos no horario de Cuiaba. Psicologos veem seus atendimentos;
administradores veem totais da plataforma, sem nomes, mensagens ou conteudo clinico.
O painel inclui realizadas, faltas, canceladas, agendadas, pendencias de resultado,
contagem por dia e fila atual de casos aguardando resposta. A fila atual nao e
limitada pelo periodo selecionado, como indicado na tela.

A taxa de comparecimento e `realizadas / (realizadas + faltas) * 100`, arredondada
para uma casa decimal. Cancelamentos e consultas sem resultado ficam fora desse
denominador. Sem resultados registrados, a taxa aparece como travessao, nao 0%.
