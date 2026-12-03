-- CreateTable
CREATE TABLE `LogAdministrativo` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `acao` VARCHAR(191) NOT NULL,
    `alvoTipo` VARCHAR(191) NULL,
    `alvoId` INTEGER NULL,
    `descricao` TEXT NOT NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `adminUsuarioId` INTEGER NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `LogAdministrativo` ADD CONSTRAINT `LogAdministrativo_adminUsuarioId_fkey` FOREIGN KEY (`adminUsuarioId`) REFERENCES `Usuario`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
