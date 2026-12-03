ALTER TABLE `MensagemChat`
  ADD COLUMN `clientId` VARCHAR(64) NULL,
  ADD COLUMN `lidaEm` DATETIME(3) NULL,
  ADD COLUMN `pushEnviado` BOOLEAN NOT NULL DEFAULT true;
CREATE UNIQUE INDEX `MensagemChat_conversaId_autorUsuarioId_clientId_key` ON `MensagemChat` (`conversaId`, `autorUsuarioId`, `clientId`);
CREATE INDEX `MensagemChat_conversaId_id_idx` ON `MensagemChat` (`conversaId`, `id`);
CREATE INDEX `MensagemChat_conversaId_lidaEm_idx` ON `MensagemChat` (`conversaId`, `lidaEm`);
CREATE INDEX `MensagemChat_pushEnviado_criadoEm_idx` ON `MensagemChat` (`pushEnviado`, `criadoEm`);
ALTER TABLE `Agenda` MODIFY `disponibilidade` TEXT NOT NULL;
