-- AlterTable
ALTER TABLE `psicologo` ADD COLUMN `fotoUrl` VARCHAR(191) NULL,
    ADD COLUMN `visivel` BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE `PostagemPsicologo` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `titulo` VARCHAR(191) NOT NULL,
    `conteudo` VARCHAR(191) NOT NULL,
    `arquivoUrl` VARCHAR(191) NULL,
    `arquivoTipo` VARCHAR(191) NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizadoEm` DATETIME(3) NOT NULL,
    `psicologoId` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `PostagemPsicologo` ADD CONSTRAINT `PostagemPsicologo_psicologoId_fkey` FOREIGN KEY (`psicologoId`) REFERENCES `Psicologo`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
