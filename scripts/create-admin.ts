import dotenv from 'dotenv';
import { db } from '../server/db';
import { hashPassword } from '../server/auth';
import { runMigrations } from '../server/migrate';

dotenv.config();

async function main() {
  const email = (process.env.LEXIA_ADMIN_EMAIL || process.argv[2] || '').trim().toLowerCase();
  const password = process.env.LEXIA_ADMIN_PASSWORD || process.argv[3] || '';
  const fullName = (process.env.LEXIA_ADMIN_NAME || process.argv[4] || 'Administrador del Estudio').trim();
  const organizationName = (process.env.LEXIA_ORG_NAME || process.argv[5] || 'Estudio Jurídico Principal').trim();
  const matricula = (process.env.LEXIA_ADMIN_MATRICULA || '').trim();

  if (!email || !email.includes('@')) {
    console.error('Uso: npx tsx scripts/create-admin.ts <email> <password> [nombre] [organizacion]');
    console.error('O define LEXIA_ADMIN_EMAIL y LEXIA_ADMIN_PASSWORD en variables de entorno.');
    process.exit(1);
  }
  if (!password || password.length < 8) {
    console.error('La contraseña inicial debe tener al menos 8 caracteres.');
    process.exit(1);
  }

  if (process.env.DATABASE_URL?.trim()) {
    await runMigrations('up');
  } else {
    console.warn('ADVERTENCIA: DATABASE_URL no está configurada. Creando usuario solo en store temporal en memoria.');
  }

  const existing = await db.findUserByEmail(email);
  if (existing) {
    console.error(`Ya existe un usuario registrado con el correo ${email}.`);
    process.exit(1);
  }

  const passwordHash = await hashPassword(password);
  const created = await db.createUserWithTenant({
    email,
    fullName,
    matricula,
    passwordHash,
    organizationName,
    role: 'owner',
  });

  console.log(
    JSON.stringify(
      {
        ok: true,
        userId: created.user.id,
        email: created.user.email,
        tenantId: created.tenant.id,
        organization: created.tenant.name,
        role: created.membership.role,
      },
      null,
      2
    )
  );
  process.exit(0);
}

main().catch((err) => {
  console.error('Error creando administrador inicial:', err instanceof Error ? err.message : err);
  process.exit(1);
});
