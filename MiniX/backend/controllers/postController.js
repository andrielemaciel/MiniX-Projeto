const db = require('../database/conexao');

exports.listar = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT p.id, p.usuario_id, p.conteudo, p.criado_em, u.nome,
       EXISTS(SELECT 1 FROM curtidas c WHERE c.publicacao_id = p.id AND c.usuario_id = ?) AS curtido,
       (SELECT COUNT(*) FROM curtidas c WHERE c.publicacao_id = p.id) AS total_curtidas,
       (SELECT COUNT(*) FROM comentarios cm WHERE cm.publicacao_id = p.id) AS total_comentarios
       FROM publicacoes p JOIN usuarios u ON u.id = p.usuario_id
       ORDER BY p.criado_em DESC LIMIT 100`, [req.usuario.id]
    );
    res.json(rows);
  } catch (error) { res.status(500).json({ erro: 'Erro ao carregar publicações.' }); }
};

exports.criar = async (req, res) => {
  try {
    const conteudo = String(req.body.conteudo || '').trim();
    if (!conteudo || conteudo.length > 280) return res.status(400).json({ erro: 'A publicação deve ter entre 1 e 280 caracteres.' });
    const [result] = await db.query('INSERT INTO publicacoes (usuario_id, conteudo) VALUES (?, ?)', [req.usuario.id, conteudo]);
    res.status(201).json({ mensagem: 'Publicação criada.', id: result.insertId });
  } catch (error) { res.status(500).json({ erro: 'Erro ao criar publicação.' }); }
};

exports.atualizar = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const conteudo = String(req.body.conteudo || '').trim();
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ erro: 'Publicação inválida.' });
    if (!conteudo || conteudo.length > 280) return res.status(400).json({ erro: 'A publicação deve ter entre 1 e 280 caracteres.' });
    const [result] = await db.query('UPDATE publicacoes SET conteudo = ? WHERE id = ? AND usuario_id = ?', [conteudo, id, req.usuario.id]);
    if (!result.affectedRows) return res.status(404).json({ erro: 'Publicação não encontrada ou sem permissão.' });
    res.json({ mensagem: 'Publicação atualizada.' });
  } catch (error) { res.status(500).json({ erro: 'Erro ao atualizar publicação.' }); }
};

exports.excluir = async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM publicacoes WHERE id = ? AND usuario_id = ?', [Number(req.params.id), req.usuario.id]);
    if (!result.affectedRows) return res.status(404).json({ erro: 'Publicação não encontrada ou sem permissão.' });
    res.json({ mensagem: 'Publicação excluída.' });
  } catch (error) { res.status(500).json({ erro: 'Erro ao excluir publicação.' }); }
};

exports.curtir = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [post] = await db.query('SELECT id FROM publicacoes WHERE id = ?', [id]);
    if (!post.length) return res.status(404).json({ erro: 'Publicação não encontrada.' });
    const [like] = await db.query('SELECT id FROM curtidas WHERE publicacao_id = ? AND usuario_id = ?', [id, req.usuario.id]);
    if (like.length) {
      await db.query('DELETE FROM curtidas WHERE publicacao_id = ? AND usuario_id = ?', [id, req.usuario.id]);
      return res.json({ curtido: false });
    }
    await db.query('INSERT INTO curtidas (publicacao_id, usuario_id) VALUES (?, ?)', [id, req.usuario.id]);
    res.json({ curtido: true });
  } catch (error) { res.status(500).json({ erro: 'Erro ao registrar curtida.' }); }
};

exports.comentar = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const conteudo = String(req.body.conteudo || '').trim();
    if (!conteudo || conteudo.length > 500) return res.status(400).json({ erro: 'Comentário deve ter entre 1 e 500 caracteres.' });
    const [post] = await db.query('SELECT id FROM publicacoes WHERE id = ?', [id]);
    if (!post.length) return res.status(404).json({ erro: 'Publicação não encontrada.' });
    await db.query('INSERT INTO comentarios (publicacao_id, usuario_id, conteudo) VALUES (?, ?, ?)', [id, req.usuario.id, conteudo]);
    res.status(201).json({ mensagem: 'Comentário adicionado.' });
  } catch (error) { res.status(500).json({ erro: 'Erro ao comentar.' }); }
};

exports.comentarios = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT c.id, c.conteudo, c.criado_em, u.nome FROM comentarios c
       JOIN usuarios u ON u.id = c.usuario_id WHERE c.publicacao_id = ? ORDER BY c.criado_em`,
      [Number(req.params.id)]
    );
    res.json(rows);
  } catch (error) { res.status(500).json({ erro: 'Erro ao carregar comentários.' }); }
};
