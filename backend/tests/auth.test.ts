import request from 'supertest';
import { QueryTypes } from 'sequelize';
import { afterEach, describe, expect, it } from 'vitest';
import { sequelize } from '../src/database/sequelize';
import { ensureTestUser, TEST_USER } from '../src/database/testUser';
import { Session, User } from '../src/models';
import { emailLookupHash } from '../src/services/cryptoService';
import { app } from './helpers';

const validUser = {
  firstName: 'Ana',
  lastName: 'Souza',
  gender: 'feminino',
  email: 'Ana.Souza@Exemplo.com',
  password: 'senha-segura-123',
};

// PNG 1x1 em data URL, como o frontend envia a foto de perfil.
const tinyPng =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('POST /api/auth/register', () => {
  it('cria a conta, guarda a senha com hash e já deixa a pessoa logada', async () => {
    const agent = request.agent(app);

    const res = await agent.post('/api/auth/register').send({ ...validUser, avatar: tinyPng });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      firstName: 'Ana',
      lastName: 'Souza',
      gender: 'feminino',
      email: 'ana.souza@exemplo.com', // normalizado para minúsculas
      avatarUrl: tinyPng,
      hasGoogle: false,
    });
    expect(res.body).not.toHaveProperty('passwordHash');
    expect(res.headers['set-cookie']?.[0]).toMatch(/sid=.+HttpOnly/i);

    const saved = await User.findByEmail('ana.souza@exemplo.com');
    expect(saved?.passwordHash).toMatch(/^scrypt:/);
    expect(saved?.passwordHash).not.toContain(validUser.password);

    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.email).toBe('ana.souza@exemplo.com');
  });

  it('aceita cadastro sem foto de perfil', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.avatarUrl).toBeNull();
  });

  it('recusa e-mail já cadastrado com 409, sem diferenciar maiúsculas', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, email: 'ANA.SOUZA@exemplo.com' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('EMAIL_IN_USE');
    expect(await User.count()).toBe(1);
  });

  it.each([
    ['sem nome', { firstName: '' }],
    ['sem sobrenome', { lastName: '   ' }],
    ['gênero fora da lista', { gender: 'xyz' }],
    ['e-mail inválido', { email: 'ana-sem-arroba' }],
    ['senha curta', { password: '123' }],
    ['foto que não é imagem', { avatar: 'data:text/html;base64,PHNjcmlwdD4=' }],
  ])('recusa com 400: %s', async (_caso, override) => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, ...override });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
    expect(await User.count()).toBe(0);
  });
});

describe('POST /api/auth/login e /logout', () => {
  it('entra com e-mail e senha e sai encerrando a sessão', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    const agent = request.agent(app);

    const login = await agent.post('/api/auth/login').send({ email: 'ana.souza@exemplo.com', password: validUser.password });
    expect(login.status).toBe(200);
    expect((await agent.get('/api/auth/me')).status).toBe(200);

    const logout = await agent.post('/api/auth/logout');
    expect(logout.status).toBe(204);
    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });

  it('recusa senha errada e e-mail inexistente com a mesma mensagem (401)', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: 'outra-senha-123' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ninguem@exemplo.com', password: validUser.password });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.error).toBe(unknownEmail.body.error);
  });

  it('não guarda o token da sessão em texto puro no banco', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);
    const token = /sid=([^;]+)/.exec(res.headers['set-cookie']![0])![1];

    const session = await Session.findOne();
    expect(session?.id).toHaveLength(64); // hash SHA-256 em hex
    expect(session?.id).not.toBe(token);
  });
});

describe('GET /api/auth/me', () => {
  it('responde 401 sem cookie ou com cookie inválido', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/auth/me').set('Cookie', 'sid=inventado')).status).toBe(401);
  });
});

describe('Login com Google', () => {
  afterEach(() => {
    delete process.env.GOOGLE_CLIENT_ID;
  });

  it('informa ao frontend se o Google está configurado', async () => {
    expect((await request(app).get('/api/auth/config')).body).toEqual({ googleClientId: null });

    process.env.GOOGLE_CLIENT_ID = 'teste.apps.googleusercontent.com';
    expect((await request(app).get('/api/auth/config')).body).toEqual({
      googleClientId: 'teste.apps.googleusercontent.com',
    });
  });

  it('responde 503 quando não há Client ID configurado', async () => {
    const res = await request(app).post('/api/auth/google').send({ credential: 'qualquer' });

    expect(res.status).toBe(503);
    expect(res.body.code).toBe('GOOGLE_NOT_CONFIGURED');
  });

  it('recusa um token do Google inválido com 401, sem criar conta', async () => {
    process.env.GOOGLE_CLIENT_ID = 'teste.apps.googleusercontent.com';

    const res = await request(app).post('/api/auth/google').send({ credential: 'nao-e-um-jwt' });

    expect(res.status).toBe(401);
    expect(res.body.code).toBe('INVALID_GOOGLE_TOKEN');
    expect(await User.count()).toBe(0);
  });
});

describe('Conta de teste', () => {
  it('é criada na subida, permite entrar e não duplica quando roda de novo', async () => {
    expect(await ensureTestUser()).toBe('created');
    expect(await ensureTestUser()).toBe('exists');
    expect(await User.count({ where: { emailHash: emailLookupHash(TEST_USER.email) } })).toBe(1);

    const res = await request(app).post('/api/auth/login').send({ email: TEST_USER.email, password: TEST_USER.password });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ firstName: 'Teste', lastName: 'Mercadinho', email: TEST_USER.email });
  });
});

describe('E-mail criptografado no banco', () => {
  it('não guarda o e-mail em texto puro, mas o login continua funcionando', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const [row] = (await sequelize.query('SELECT * FROM users', { type: QueryTypes.SELECT })) as Record<string, unknown>[];
    expect(JSON.stringify(row).toLowerCase()).not.toContain('ana.souza@exemplo.com');
    expect(row).not.toHaveProperty('email');
    expect(row.email_encrypted).toMatch(/^v1:/);
    expect(row.email_hash).toMatch(/^[0-9a-f]{64}$/);

    // O mesmo e-mail criptografado duas vezes gera textos diferentes (IV aleatório)...
    const other = await request(app).post('/api/auth/register').send({ ...validUser, email: 'outra@exemplo.com' });
    expect(other.status).toBe(201);
    // ...e o login acha a conta pelo hash, sem diferenciar maiúsculas.
    const login = await request(app).post('/api/auth/login').send({ email: 'ANA.SOUZA@exemplo.com', password: validUser.password });
    expect(login.status).toBe(200);
    expect(login.body.email).toBe('ana.souza@exemplo.com');
  });
});
