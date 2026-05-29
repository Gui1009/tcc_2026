CREATE TABLE `CasoPsicologico` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `titulo` VARCHAR(191) NOT NULL,
    `descricao` TEXT NOT NULL,
    `urgencia` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'pendente',
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizadoEm` DATETIME(3) NOT NULL,
    `pacienteUsuarioId` INTEGER NOT NULL,
    `psicologoId` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `RelatorioPsicologico` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `paciente` VARCHAR(191) NOT NULL,
    `titulo` VARCHAR(191) NOT NULL,
    `prioridade` VARCHAR(191) NOT NULL,
    `conteudo` TEXT NOT NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizadoEm` DATETIME(3) NOT NULL,
    `psicologoId` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `CasoPsicologico` ADD CONSTRAINT `CasoPsicologico_pacienteUsuarioId_fkey` FOREIGN KEY (`pacienteUsuarioId`) REFERENCES `Usuario`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `CasoPsicologico` ADD CONSTRAINT `CasoPsicologico_psicologoId_fkey` FOREIGN KEY (`psicologoId`) REFERENCES `Psicologo`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `RelatorioPsicologico` ADD CONSTRAINT `RelatorioPsicologico_psicologoId_fkey` FOREIGN KEY (`psicologoId`) REFERENCES `Psicologo`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
