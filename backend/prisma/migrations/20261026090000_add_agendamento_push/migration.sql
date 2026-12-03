CREATE TABLE `Agendamento` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `data` DATETIME(3) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'agendado',
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `slotPsicologo` VARCHAR(191) NULL,
    `slotPaciente` VARCHAR(191) NULL,
    `confirmacaoEnviada` BOOLEAN NOT NULL DEFAULT false,
    `lembreteEnviado` BOOLEAN NOT NULL DEFAULT false,
    `pacienteUsuarioId` INTEGER NOT NULL,
    `psicologoId` INTEGER NOT NULL,
    UNIQUE INDEX `Agendamento_slotPsicologo_key`(`slotPsicologo`),
    UNIQUE INDEX `Agendamento_slotPaciente_key`(`slotPaciente`),
    INDEX `Agendamento_status_data_idx`(`status`, `data`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `InscricaoPush` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `endpoint` TEXT NOT NULL,
    `endpointHash` VARCHAR(64) NOT NULL,
    `p256dh` VARCHAR(191) NOT NULL,
    `auth` VARCHAR(191) NOT NULL,
    `usuarioId` INTEGER NOT NULL,
    UNIQUE INDEX `InscricaoPush_endpointHash_key`(`endpointHash`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `Agendamento` ADD CONSTRAINT `Agendamento_pacienteUsuarioId_fkey` FOREIGN KEY (`pacienteUsuarioId`) REFERENCES `Usuario`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `Agendamento` ADD CONSTRAINT `Agendamento_psicologoId_fkey` FOREIGN KEY (`psicologoId`) REFERENCES `Psicologo`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `InscricaoPush` ADD CONSTRAINT `InscricaoPush_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `Usuario`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
