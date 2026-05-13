CREATE DATABASE IF NOT EXISTS `vehiculos_db` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `vehiculos_db`;

CREATE TABLE IF NOT EXISTS `Local` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `nombre` VARCHAR(255) NOT NULL,
  `cupoMaximoSemanal` INT NOT NULL DEFAULT 0,
  `documentosEntregados` BOOLEAN NOT NULL DEFAULT FALSE,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `User` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(255) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('SUPERADMIN', 'ADMIN', 'USER', 'URBA') NOT NULL DEFAULT 'USER',
  `localId` INT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `email_UNIQUE` (`email` ASC),
  INDEX `fk_User_Local_idx` (`localId` ASC),
  CONSTRAINT `fk_User_Local`
    FOREIGN KEY (`localId`)
    REFERENCES `Local` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `Record` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `numero` INT NOT NULL,
  `apellidosNombres` VARCHAR(255) NOT NULL,
  `placa` VARCHAR(50) NOT NULL,
  `tipoVehiculo` ENUM('AUTO', 'MOTO') NOT NULL,
  `fechaIngreso` DATETIME(3) NOT NULL,
  `localId` INT NOT NULL,
  `userId` INT NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `fk_Record_Local_idx` (`localId` ASC),
  INDEX `fk_Record_User_idx` (`userId` ASC),
  CONSTRAINT `fk_Record_Local`
    FOREIGN KEY (`localId`)
    REFERENCES `Local` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Record_User`
    FOREIGN KEY (`userId`)
    REFERENCES `User` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB;

INSERT INTO `User` (`email`, `password`, `role`) VALUES ('admin@admin.com', '$2b$10$wN2Lp6q2f8nQ0A5eXm6DqO6E/Q0Q9qJtqD9z8Z1g/2.L8wM3wT7nK', 'ADMIN');
INSERT INTO `User` (`email`, `password`, `role`) VALUES ('superadmin@admin.com', '$2b$10$wN2Lp6q2f8nQ0A5eXm6DqO6E/Q0Q9qJtqD9z8Z1g/2.L8wM3wT7nK', 'SUPERADMIN');
