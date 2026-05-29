-- CreateTable
CREATE TABLE `SolicitacaoPsicologo` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `especialidade` VARCHAR(191) NOT NULL,
    `experiencia` INTEGER NOT NULL,
    `crp` VARCHAR(191) NOT NULL,
    `biografia` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'pendente',
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizadoEm` DATETIME(3) NOT NULL,
    `usuarioId` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `SolicitacaoPsicologo` ADD CONSTRAINT `SolicitacaoPsicologo_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `Usuario`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
