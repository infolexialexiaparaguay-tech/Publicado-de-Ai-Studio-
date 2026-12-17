import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createTestClient, registerTenantClient, startTestAppServer } from './test-helpers';

describe('Autenticación Real, CSRF y Aislamiento Multi-Tenant', () => {
  let srv: Awaited<ReturnType<typeof startTestAppServer>>;

  before(async () => {
    srv = await startTestAppServer();
  });

  after(async () => {
    await srv.close();
  });

  it('rechaza acceso sin sesión en rutas privadas y expone auth/me unauthenticated', async () => {
    const anon = createTestClient(srv.baseUrl);
    const me = await anon.request('/api/auth/me');
    assert.equal(me.status, 200);
    assert.equal(me.json.authenticated, false);

    const stateRes = await anon.request('/api/state/expedientes');
    assert.equal(stateRes.status, 401);
    assert.equal(stateRes.json.code, 'AUTHENTICATION_REQUIRED');
  });

  it('exige token CSRF en mutaciones y bloquea suplantación por x-lexia-workspace-id', async () => {
    const tenantA = await registerTenantClient(srv.baseUrl, {
      email: 'abogada.a@estudioa.py',
      fullName: 'Dra. Ana Benítez',
      organizationName: 'Estudio Benítez & Asociados',
      matricula: 'CSJ-4120',
    });

    const tenantB = await registerTenantClient(srv.baseUrl, {
      email: 'abogado.b@estudiob.py',
      fullName: 'Dr. Carlos Galeano',
      organizationName: 'Galeano Legal',
      matricula: 'CSJ-5290',
    });

    const meA = await tenantA.request('/api/auth/me');
    assert.equal(meA.status, 200);
    assert.equal(meA.json.authenticated, true);
    assert.equal(meA.json.tenant.id, tenantA.tenantId);

    // Sin header x-lexia-csrf debe rechazar 403
    const noCsrf = await tenantA.request('/api/state/expedientes', {
      method: 'PUT',
      includeCsrf: false,
      body: { payload: [{ id: 'exp-a1', caratula: 'Causa Secreta A' }] },
    });
    assert.equal(noCsrf.status, 403);
    assert.equal(noCsrf.json.code, 'CSRF_TOKEN_INVALID');

    // Guardar estado en Tenant A con CSRF válido
    const putA = await tenantA.request('/api/state/expedientes', {
      method: 'PUT',
      body: { payload: [{ id: 'exp-a1', caratula: 'Causa Secreta A' }] },
    });
    assert.equal(putA.status, 200);
    assert.equal(putA.json.tenantId, tenantA.tenantId);

    // Tenant B intenta leer Tenant A enviando header x-lexia-workspace-id ajeno -> 403 TENANT_ISOLATION_VIOLATION
    const spoofAttempt = await tenantB.request('/api/state/expedientes', {
      headers: { 'x-lexia-workspace-id': tenantA.tenantId },
    });
    assert.equal(spoofAttempt.status, 403);
    assert.equal(spoofAttempt.json.code, 'TENANT_ISOLATION_VIOLATION');

    // Tenant B sin header ve únicamente su propio vacío (nunca datos de A)
    const ownB = await tenantB.request('/api/state/expedientes');
    assert.equal(ownB.status, 200);
    assert.equal(ownB.json.tenantId, tenantB.tenantId);
    assert.equal(ownB.json.data, null);

    // Revisión humana y bitácora tampoco filtran entre tenants
    const revCreateA = await tenantA.request('/api/human-review', {
      method: 'POST',
      body: {
        title: 'Escrito Confidencial Estudio A',
        docType: 'Demanda Laboral',
        materia: 'Laboral',
        contentPreview: 'Contenido privado exclusivo de Estudio A [COMPLETAR: CI]',
      },
    });
    assert.equal(revCreateA.status, 200);

    const revListB = await tenantB.request('/api/human-review');
    assert.equal(revListB.status, 200);
    assert.equal(revListB.json.items.length, 0);

    const auditListB = await tenantB.request('/api/audit-trail');
    assert.equal(auditListB.status, 200);
    assert.ok(
      auditListB.json.entries.every((e: { workspaceId: string }) => e.workspaceId === tenantB.tenantId)
    );
  });

  it('revoca sesión al cerrar sesión y respeta control de roles RBAC', async () => {
    const owner = await registerTenantClient(srv.baseUrl, {
      email: 'socio.owner@estudio.py',
      fullName: 'Dr. Jorge López',
      organizationName: 'Estudio López',
    });

    // Agregar miembro con rol lectura
    const inviteRes = await owner.request('/api/tenants/members', {
      method: 'POST',
      body: {
        email: 'pasante.lectura@estudio.py',
        fullName: 'Pasante Lectura',
        password: 'PasswordLectura2026!',
        role: 'lectura',
      },
    });
    assert.equal(inviteRes.status, 201);

    // Iniciar sesión como usuario de solo lectura
    const reader = createTestClient(srv.baseUrl);
    const loginReader = await reader.request('/api/auth/login', {
      method: 'POST',
      body: {
        email: 'pasante.lectura@estudio.py',
        password: 'PasswordLectura2026!',
      },
    });
    assert.equal(loginReader.status, 200);
    reader.csrfToken = loginReader.json.csrfToken;
    reader.tenantId = loginReader.json.tenant.id;

    // Usuario lectura NO puede escribir en /api/state/:recordKey (403 FORBIDDEN_ROLE)
    const forbiddenWrite = await reader.request('/api/state/clientes', {
      method: 'PUT',
      body: { payload: [{ id: 'c1', nombre: 'Intento no autorizado' }] },
    });
    assert.equal(forbiddenWrite.status, 403);
    assert.equal(forbiddenWrite.json.code, 'FORBIDDEN_ROLE');

    // Logout revoca la cookie
    const logoutRes = await owner.request('/api/auth/logout', { method: 'POST' });
    assert.equal(logoutRes.status, 200);
    assert.equal(logoutRes.json.authenticated, false);

    const afterLogoutMe = await owner.request('/api/auth/me');
    assert.equal(afterLogoutMe.json.authenticated, false);
  });
});
