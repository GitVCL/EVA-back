import { prisma } from '../../config/prisma';
import { z } from 'zod';

export const classCreateSchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().max(2000).optional().nullable(),
  durationMinutes: z.coerce.number().int().min(15).max(480).default(60),
  active: z.boolean().default(true),
});

export const classUpdateSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  description: z.string().max(2000).optional().nullable(),
  durationMinutes: z.coerce.number().int().min(15).max(480).optional(),
  active: z.boolean().optional(),
});

export class ClassesService {
  static async list(options: { onlyActive?: boolean; providerId?: number } = {}) {
    const { onlyActive = true, providerId } = options;
    return prisma.class.findMany({
      where: {
        ...(onlyActive ? { active: true } : {}),
        ...(providerId !== undefined ? { providerId } : {}),
      },
      orderBy: [{ active: 'desc' }, { name: 'asc' }],
    });
  }

  static async create(data: z.infer<typeof classCreateSchema>, providerId?: number) {
    return prisma.class.create({ data: { ...data, providerId: providerId ?? null } });
  }

  static async update(id: number, data: z.infer<typeof classUpdateSchema>, providerId?: number) {
    if (providerId !== undefined) {
      const own = await prisma.class.findFirst({ where: { id, providerId }, select: { id: true } });
      if (!own) return null;
    }
    return prisma.class.update({ where: { id }, data });
  }

  static async delete(id: number, providerId?: number) {
    const exists = await prisma.class.findFirst({
      where: { id, ...(providerId !== undefined ? { providerId } : {}) },
      select: { id: true },
    });
    if (!exists) return { ok: false as const, error: 'Serviço nao encontrado', code: 404 };

    const linked = await prisma.appointment.count({ where: { schedule: { classId: id } } });
    if (linked > 0) {
      return {
        ok: false as const,
        error: 'Nao e possivel excluir: ha agendamentos vinculados a este serviço',
        code: 409,
      };
    }

    await prisma.class.delete({ where: { id } });
    return { ok: true as const, data: { id } };
  }
}
