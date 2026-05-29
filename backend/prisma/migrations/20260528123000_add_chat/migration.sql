CREATE TABLE `ConversaChat` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizadoEm` DATETIME(3) NOT NULL,
    `pacienteUsuarioId` INTEGER NOT NULL,
    `psicologoId` INTEGER NOT NULL,

    UNIQUE INDEX `ConversaChat_pacienteUsuarioId_psicologoId_key`(`pacienteUsuarioId`, `psicologoId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `MensagemChat` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `texto` TEXT NOT NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `conversaId` INTEGER NOT NULL,
    `autorUsuarioId` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `ConversaChat` ADD CONSTRAINT `ConversaChat_pacienteUsuarioId_fkey` FOREIGN KEY (`pacienteUsuarioId`) REFERENCES `Usuario`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `ConversaChat` ADD CONSTRAINT `ConversaChat_psicologoId_fkey` FOREIGN KEY (`psicologoId`) REFERENCES `Psicologo`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `MensagemChat` ADD CONSTRAINT `MensagemChat_conversaId_fkey` FOREIGN KEY (`conversaId`) REFERENCES `ConversaChat`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `MensagemChat` ADD CONSTRAINT `MensagemChat_autorUsuarioId_fkey` FOREIGN KEY (`autorUsuarioId`) REFERENCES `Usuario`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
