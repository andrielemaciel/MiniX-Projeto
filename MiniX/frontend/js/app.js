// A API roda no Express (porta 3000), mesmo quando o HTML é aberto pelo Live Server (5501).
const API = `${window.location.protocol}//${window.location.hostname}:3000/api`;
const $ = (id) => document.getElementById(id);
let token = localStorage.getItem('minix_token') || '';
let currentUser = JSON.parse(localStorage.getItem('minix_user') || 'null');
let authMode = 'login';

function toast(message) {
  const el = $('toast'); el.textContent = message; el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2600);
}
async function request(url, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(API + url, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.erro || 'Ocorreu um erro. Tente novamente.');
  return data;
}
function saveSession(data) {
  token = data.token; currentUser = data.usuario;
  localStorage.setItem('minix_token', token);
  localStorage.setItem('minix_user', JSON.stringify(currentUser));
  showApp();
}
function showAuth() {
  $('authView').classList.remove('hidden'); $('appView').classList.add('hidden');
}
function showApp() {
  $('authView').classList.add('hidden'); $('appView').classList.remove('hidden');
  $('sidebarUser').textContent = currentUser ? currentUser.nome : '';
  $('composerAvatar').textContent = (currentUser?.nome || 'M').charAt(0).toUpperCase();
  loadFeed();
}
function setAuthMode(mode) {
  authMode = mode;
  $('loginTab').classList.toggle('active', mode === 'login');
  $('registerTab').classList.toggle('active', mode === 'register');
  $('nameLabel').classList.toggle('hidden', mode !== 'register');
  $('name').required = mode === 'register';
  $('authSubmit').textContent = mode === 'login' ? 'Entrar' : 'Criar conta';
  $('password').autocomplete = mode === 'login' ? 'current-password' : 'new-password';
  $('authMessage').textContent = '';
}
$('loginTab').addEventListener('click', () => setAuthMode('login'));
$('registerTab').addEventListener('click', () => setAuthMode('register'));
$('authForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const body = { email: $('email').value, senha: $('password').value };
  if (authMode === 'register') body.nome = $('name').value;
  try {
    const data = await request(`/auth/${authMode === 'login' ? 'login' : 'cadastro'}`, { method: 'POST', body: JSON.stringify(body) });
    saveSession(data);
  } catch (error) { $('authMessage').textContent = error.message; }
});
$('logoutBtn').addEventListener('click', () => {
  token = ''; currentUser = null; localStorage.removeItem('minix_token'); localStorage.removeItem('minix_user'); showAuth();
});
$('postText').addEventListener('input', () => $('charCount').textContent = `${$('postText').value.length}/280`);
$('postForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    await request('/publicacoes', { method: 'POST', body: JSON.stringify({ conteudo: $('postText').value }) });
    $('postText').value = ''; $('charCount').textContent = '0/280'; toast('Publicação criada!'); loadFeed();
  } catch (error) { toast(error.message); }
});
function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
function dateText(value) {
  return new Date(value).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}
async function loadFeed() {
  try {
    const posts = await request('/publicacoes');
    $('feedList').innerHTML = posts.length ? posts.map(post => `
      <article class="post" data-id="${post.id}">
        <div class="avatar">${escapeHTML(post.nome.charAt(0).toUpperCase())}</div>
        <div class="post-main">
          <div class="post-head"><strong>${escapeHTML(post.nome)}</strong><small>· ${dateText(post.criado_em)}</small>
          ${Number(post.usuario_id) === Number(currentUser.id) ? `<span class="post-owner"><button data-edit="${post.id}">Editar</button><button data-delete="${post.id}">Excluir</button></span>` : ''}</div>
          <p class="post-content">${escapeHTML(post.conteudo)}</p>
          <div class="post-actions"><button class="action ${post.curtido ? 'liked' : ''}" data-like="${post.id}">♥ ${post.total_curtidas} Curtidas</button><button class="action" data-comments="${post.id}">▢ ${post.total_comentarios} Comentários</button></div>
          <div class="comments hidden" id="comments-${post.id}"><div class="comments-list"></div><form class="comment-form" data-comment="${post.id}"><input maxlength="500" placeholder="Escreva um comentário..." required><button>Enviar</button></form></div>
        </div>
      </article>`).join('') : '<p class="muted" style="padding:24px;text-align:center">Ainda não há publicações. Seja a primeira pessoa a publicar!</p>';
  } catch (error) { if (error.message.includes('login') || error.message.includes('Sessão')) showAuth(); else toast(error.message); }
}
$('feedList').addEventListener('click', async (event) => {
  const like = event.target.closest('[data-like]');
  const del = event.target.closest('[data-delete]');
  const edit = event.target.closest('[data-edit]');
  const comments = event.target.closest('[data-comments]');
  try {
    if (like) { await request(`/publicacoes/${like.dataset.like}/curtir`, { method: 'POST' }); loadFeed(); }
    if (del) {
      if (confirm('Deseja excluir esta publicação?')) { await request(`/publicacoes/${del.dataset.delete}`, { method: 'DELETE' }); toast('Publicação excluída.'); loadFeed(); }
    }
    if (edit) {
      const article = edit.closest('.post'); const oldText = article.querySelector('.post-content').textContent;
      const novo = prompt('Edite sua publicação:', oldText);
      if (novo !== null) { await request(`/publicacoes/${edit.dataset.edit}`, { method: 'PUT', body: JSON.stringify({ conteudo: novo }) }); toast('Publicação atualizada.'); loadFeed(); }
    }
    if (comments) {
      const id = comments.dataset.comments; const panel = $(`comments-${id}`); panel.classList.toggle('hidden');
      if (!panel.classList.contains('hidden')) {
        const list = await request(`/publicacoes/${id}/comentarios`);
        panel.querySelector('.comments-list').innerHTML = list.length ? list.map(c => `<div class="comment"><strong>${escapeHTML(c.nome)}:</strong> ${escapeHTML(c.conteudo)}</div>`).join('') : '<small class="muted">Nenhum comentário ainda.</small>';
      }
    }
  } catch (error) { toast(error.message); }
});
$('feedList').addEventListener('submit', async (event) => {
  const form = event.target.closest('[data-comment]'); if (!form) return;
  event.preventDefault();
  try { await request(`/publicacoes/${form.dataset.comment}/comentarios`, { method: 'POST', body: JSON.stringify({ conteudo: form.querySelector('input').value }) }); toast('Comentário enviado.'); loadFeed(); }
  catch (error) { toast(error.message); }
});
function navigate(section) {
  for (const id of ['homeSection','profileSection','peopleSection']) $(id).classList.add('hidden');
  $(section + 'Section').classList.remove('hidden');
  $('pageTitle').textContent = section === 'home' ? 'Início' : section === 'profile' ? 'Perfil' : 'Pessoas';
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('selected'));
  if (section === 'home') $('homeNav').classList.add('selected');
  if (section === 'profile') $('profileNav').classList.add('selected');
  if (section === 'people') $('peopleNav').classList.add('selected');
  if (section === 'profile') loadProfile();
  if (section === 'people') loadPeople();
}
$('homeNav').addEventListener('click', () => navigate('home'));
$('profileNav').addEventListener('click', () => navigate('profile'));
$('peopleNav').addEventListener('click', () => navigate('people'));
async function loadProfile() {
  try {
    const user = await request('/usuarios/me');
    $('profileAvatar').textContent = user.nome.charAt(0).toUpperCase();
    $('profileName').textContent = user.nome; $('profileEmail').textContent = user.email;
    $('profileStats').textContent = `${user.seguidores} seguidores · ${user.seguindo} seguindo`;
    $('profileNameInput').value = user.nome; $('profileBioInput').value = user.bio || '';
  } catch (error) { toast(error.message); }
}
$('profileForm').addEventListener('submit', async event => {
  event.preventDefault();
  try { await request('/usuarios/me', { method: 'PUT', body: JSON.stringify({ nome: $('profileNameInput').value, bio: $('profileBioInput').value }) }); currentUser.nome = $('profileNameInput').value; localStorage.setItem('minix_user', JSON.stringify(currentUser)); $('sidebarUser').textContent = currentUser.nome; toast('Perfil salvo!'); loadProfile(); }
  catch (error) { toast(error.message); }
});
async function loadPeople() {
  try {
    const people = await request('/usuarios');
    $('peopleList').innerHTML = people.length ? people.map(p => `<div class="person"><div class="avatar">${escapeHTML(p.nome.charAt(0).toUpperCase())}</div><div class="person-info"><strong>${escapeHTML(p.nome)}</strong><p>${escapeHTML(p.bio || 'Ainda não adicionou uma bio.')}</p></div><button class="primary" data-follow="${p.id}">${p.seguindo ? 'Seguindo' : 'Seguir'}</button></div>`).join('') : '<p class="muted" style="padding:20px">Ainda não há outras pessoas cadastradas.</p>';
  } catch (error) { toast(error.message); }
}
$('peopleList').addEventListener('click', async event => {
  const button = event.target.closest('[data-follow]'); if (!button) return;
  try { await request(`/usuarios/${button.dataset.follow}/seguir`, { method: 'POST' }); loadPeople(); }
  catch (error) { toast(error.message); }
});
(async function init() {
  if (token && currentUser) {
    try { await request('/usuarios/me'); showApp(); }
    catch (error) { token = ''; currentUser = null; localStorage.removeItem('minix_token'); localStorage.removeItem('minix_user'); showAuth(); }
  } else showAuth();
})();
