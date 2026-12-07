# MiniX — rede social educacional

Projeto de replicação de uma aplicação existente, inspirado no X (Twitter). Desenvolvido com HTML, CSS, JavaScript, Node.js, Express e MySQL.

## Funcionalidades
- Cadastro e login com senha criptografada (bcrypt) e token JWT.
- Perfil com edição de nome e bio.
- Publicações: criar, listar, editar e excluir (CRUD).
- Curtidas e comentários.
- Seguir e deixar de seguir usuários.
- Interface responsiva e integração com API REST.
- Validação de dados, consultas parametrizadas e proteção de rotas.

## Requisitos
- Node.js 18.11 ou superior (recomendado Node.js 20 ou 22)
- MySQL 8 ou compatível
- npm

## Instalação
1. Crie o banco executando `database/minix.sql` no MySQL Workbench ou terminal.
2. Copie `backend/.env.example` para `backend/.env`.
3. Preencha os dados do MySQL no arquivo `.env` e defina uma chave JWT longa e aleatória em `JWT_SECRET`.
4. No terminal, na pasta principal do projeto (onde está `package.json`), execute:

```bash
npm install
npm start
```

5. Abra `http://localhost:3000`. O Express entrega o frontend e a API no mesmo endereço; não é necessário usar o Live Server.

## Rotas da API
Todas as rotas abaixo usam o prefixo `/api`. As rotas protegidas exigem o cabeçalho `Authorization: Bearer TOKEN`.

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/saude` | Público | Verifica API e banco |
| POST | `/auth/cadastro` | Público | Cadastra usuário |
| POST | `/auth/login` | Público | Autentica usuário |
| GET | `/usuarios/me` | Protegido | Consulta perfil |
| PUT | `/usuarios/me` | Protegido | Atualiza perfil |
| GET | `/usuarios` | Protegido | Lista outros usuários |
| POST | `/usuarios/:id/seguir` | Protegido | Segue/deixa de seguir |
| GET | `/publicacoes` | Protegido | Lista publicações |
| POST | `/publicacoes` | Protegido | Cria publicação |
| PUT | `/publicacoes/:id` | Protegido | Edita publicação própria |
| DELETE | `/publicacoes/:id` | Protegido | Exclui publicação própria |
| POST | `/publicacoes/:id/curtir` | Protegido | Alterna curtida |
| GET | `/publicacoes/:id/comentarios` | Protegido | Lista comentários |
| POST | `/publicacoes/:id/comentarios` | Protegido | Cria comentário |

## Banco de dados
O script `database/minix.sql` cria as tabelas `usuarios`, `publicacoes`, `curtidas`, `comentarios` e `seguidores`, com chaves estrangeiras e restrições de unicidade.

## Teste rápido
1. Inicie o MySQL e o servidor.
2. Abra a página e crie duas contas usando e-mails diferentes.
3. Publique um texto, edite e exclua uma publicação sua.
4. Curta e comente uma publicação.
5. Na aba Pessoas, siga a outra conta e teste deixar de seguir.
6. Edite a bio no Perfil.
7. Confira `http://localhost:3000/api/saude`.

## Observações
- O projeto não usa dados pessoais reais nem integra serviços externos.
- As senhas são armazenadas com hash; nunca salve senhas em texto puro.
- A chave JWT do `.env` deve ser privada e não deve ser enviada ao GitHub.
- Para publicar no GitHub, envie o código-fonte e o README, mas não envie `node_modules` nem `.env`.
