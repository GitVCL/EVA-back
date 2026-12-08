import { prisma } from '../src/config/prisma';

async function seed() {
  console.log('🌱 [BACKEND] Iniciando seed (serviços exemplo)...');

  const c1 = await prisma.class.upsert({
    where: { id: 1 },
    update: {},
    create: {
      name: 'Atendimento Padrão',
      description: 'Atendimento padrão com duração de 90 minutos.',
      level: 'Iniciante',
      durationMinutes: 90,
      maxCapacity: 6,
      priceCents: 8000,
      active: true,
    },
  });
  const c2 = await prisma.class.upsert({
    where: { id: 2 },
    update: {},
    create: {
      name: 'Atendimento Completo',
      description: 'Atendimento completo com duração estendida e serviços adicionais.',
      level: 'Intermediário',
      durationMinutes: 90,
      maxCapacity: 8,
      priceCents: 7500,
      active: true,
    },
  });
  const c3 = await prisma.class.upsert({
    where: { id: 3 },
    update: {},
    create: {
      name: 'Atendimento Estendido',
      description: 'Sessão estendida de 120 minutos para demandas maiores.',
      level: 'Iniciante',
      durationMinutes: 120,
      maxCapacity: 5,
      priceCents: 12000,
      active: true,
    },
  });
  const c4 = await prisma.class.upsert({
    where: { id: 4 },
    update: {},
    create: {
      name: 'Atendimento Avançado',
      description: 'Atendimento avançado para demandas mais complexas.',
      level: 'Avançado',
      durationMinutes: 120,
      maxCapacity: 6,
      priceCents: 15000,
      active: true,
    },
  });
  const c5 = await prisma.class.upsert({
    where: { id: 5 },
    update: {},
    create: {
      name: 'Serviço Extra',
      description: 'Serviço complementar sob demanda.',
      level: 'Iniciante',
      durationMinutes: 90,
      maxCapacity: 8,
      priceCents: 7000,
      active: false,
    },
  });
  console.log(`✅ ${[c1, c2, c3, c4, c5].length} serviços criados/atualizados`);
  console.log('🌱 Seed finalizado!');
  console.log('');
  console.log('⚠️  Admin agora é criado no serviço AUTH separado:');
  console.log('   Rode: cd ../auth && npm run seed');
}

seed()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
