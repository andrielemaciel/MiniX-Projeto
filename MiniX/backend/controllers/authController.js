const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../database/conexao');

exports.cadastrar = async (req, res) => {
  try {
    const nome = String(req.body.nome || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const senha = String(req.body.senha || '');
    if (nome.length < 2 || nome.length > 60) return res.status(400).json({ erro: 'Nome deve ter entre 2 e 60 caracteres.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ erro: 'Informe um e-mail válido.' });
    if (senha.length < 6) return res.status(400).json({ erro: 'A senha deve ter pelo menos 6 caracteres.' });

    const [existente] = await db.query('SELECT id FROM usuarios WHERE email = ?', [email]);
    if (existente.length) return res.status(409).json({ erro: 'Este e-mail já está cadastrado.' });

    const hash = await bcrypt.hash(senha, 10);
    const [resultado] = await db.query(
      'INSERT INTO usuarios (nome, email, senha) VALUES (?, ?, ?)',
      [nome, email, hash]
    );
    const usuario = { id: resultado.insertId, nome, email };
    const token = jwt.sign(usuario, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ mensagem: 'Conta criada com sucesso.', token, usuario });
  } catch (error) {
    console.error(error);
    res.status(500).json({ erro: 'Não foi possível criar a conta.' });
  }
};

exports.login = async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const senha = String(req.body.senha || '');
    if (!email || !senha) return res.status(400).json({ erro: 'Preencha e-mail e senha.' });

    const [rows] = await db.query('SELECT id, nome, email, senha FROM usuarios WHERE email = ?', [email]);
    if (!rows.length || !(await bcrypt.compare(senha, rows[0].senha))) {
      return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
    }
    const usuario = { id: rows[0].id, nome: rows[0].nome, email: rows[0].email };
    const token = jwt.sign(usuario, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ mensagem: 'Login realizado.', token, usuario });
  } catch (error) {
    console.error(error);
    res.status(500).json({ erro: 'Não foi possível entrar.' });
  }
};
