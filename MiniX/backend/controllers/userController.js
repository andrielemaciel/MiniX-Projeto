const db = require('../database/conexao');

exports.me = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT u.id, u.nome, u.email, u.bio, u.criado_em,
       (SELECT COUNT(*) FROM seguidores s WHERE s.seguindo_id = u.id) AS seguidores,
       (SELECT COUNT(*) FROM seguidores s WHERE s.seguidor_id = u.id) AS seguindo
       FROM usuarios u WHERE u.id = ?`, [req.usuario.id]
    );
    if (!rows.length) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    res.json(rows[0]);
  } catch (error) { res.status(500).json({ erro: 'Erro ao carregar perfil.' }); }
};

exports.atualizar = async (req, res) => {
  try {
    const nome = String(req.body.nome || '').trim();
    const bio = String(req.body.bio || '').trim();
    if (nome.length < 2 || nome.length > 60) return res.status(400).json({ erro: 'Nome deve ter entre 2 e 60 caracteres.' });
    if (bio.length > 160) return res.status(400).json({ erro: 'A bio pode ter no máximo 160 caracteres.' });
    await db.query('UPDATE usuarios SET nome = ?, bio = ? WHERE id = ?', [nome, bio, req.usuario.id]);
    res.json({ mensagem: 'Perfil atualizado.' });
  } catch (error) { res.status(500).json({ erro: 'Erro ao atualizar perfil.' }); }
};

exports.listar = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT u.id, u.nome, u.bio,
       EXISTS(SELECT 1 FROM seguidores s WHERE s.seguidor_id = ? AND s.seguindo_id = u.id) AS seguindo
       FROM usuarios u WHERE u.id <> ? ORDER BY u.nome LIMIT 30`,
      [req.usuario.id, req.usuario.id]
    );
    res.json(rows);
  } catch (error) { res.status(500).json({ erro: 'Erro ao listar usuários.' }); }
};

exports.seguir = async (req, res) => {
  try {
    const alvo = Number(req.params.id);
    if (!Number.isInteger(alvo) || alvo <= 0 || alvo === req.usuario.id) return res.status(400).json({ erro: 'Usuário inválido.' });
    const [user] = await db.query('SELECT id FROM usuarios WHERE id = ?', [alvo]);
    if (!user.length) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    const [relacao] = await db.query('SELECT id FROM seguidores WHERE seguidor_id = ? AND seguindo_id = ?', [req.usuario.id, alvo]);
    if (relacao.length) {
      await db.query('DELETE FROM seguidores WHERE seguidor_id = ? AND seguindo_id = ?', [req.usuario.id, alvo]);
      return res.json({ seguindo: false, mensagem: 'Você deixou de seguir.' });
    }
    await db.query('INSERT INTO seguidores (seguidor_id, seguindo_id) VALUES (?, ?)', [req.usuario.id, alvo]);
    res.json({ seguindo: true, mensagem: 'Agora você está seguindo.' });
  } catch (error) { res.status(500).json({ erro: 'Erro ao atualizar seguidores.' }); }
};
