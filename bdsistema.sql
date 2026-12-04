CREATE TABLE sistema;

USE sistema;

CREATE TABLE usuarios (
    id_usuario INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(100) UNIQUE NOT NULL,
    senha VARCHAR(255) NOT NULL
);

CREATE TABLE relatorio (
    id_relat INT AUTO_INCREMENT PRIMARY KEY,
    tipo VARCHAR(100) UNIQUE NOT NULL,
    setor VARCHAR(100) NOT NULL,
    descrição VARCHAR(100) NOT NULL,
    foto VARCHAR(255)
);


INSERT INTO usuarios (email, senha, foto) VALUES 
    ('mulher@email.com', '12345');
