import { prisma } from '../../config/prisma';
import { startOfDay } from 'date-fns';

export type PublicProviderDTO = {
  id: number;
  name: string;
  slug: string;
  pixKey: string | null;
  pixHolder: string | null;
  pixQrImageUrl: string | null;
  classes: Array<{ id: number; name: string; description: string | null; durationMinutes: number; priceCents: number }>;
  schedules: Array<{
    id: number;
    classId: number;
    date: string;
    startTime: string;
    endTime: string;
    capacity: number;
    booked: number;
    available: boolean;
    className: string;
    classDurationMinutes: number;
    classPriceCents: number;
  }>;
};

export class PublicService {
  static async getProvider(slug: string) {
    const provider = await prisma.user.findUnique({ where: { slug } });
    if (!provider || provider.role !== 'user' || !provider.active) {
      return { ok: false as const, error: 'Prestador nao encontrado', code: 404 };
    }

    const classes = await prisma.class.findMany({
      where: { providerId: provider.id, active: true },
      orderBy: { name: 'asc' },
    });

    const today = startOfDay(new Date());
    const schedules = await prisma.schedule.findMany({
      where: {
        classId: { in: classes.map((c) => c.id) },
        active: true,
        date: { gte: today },
      },
      include: {
        class: { select: { id: true, name: true, durationMinutes: true, priceCents: true } },
        _count: { select: { appointments: { where: { status: { in: ['confirmed', 'attended'] } } } } },
      },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });

    const data: PublicProviderDTO = {
      id: provider.id,
      name: provider.name,
      slug: provider.slug as string,
      pixKey: provider.pixKey,
      pixHolder: provider.pixHolder,
      pixQrImageUrl: provider.pixQrImageUrl,
      classes: classes.map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description,
        durationMinutes: c.durationMinutes,
        priceCents: c.priceCents,
      })),
      schedules: schedules
        .map((s) => ({
          id: s.id,
          classId: s.classId,
          date: s.date.toISOString(),
          startTime: s.startTime,
          endTime: s.endTime,
          capacity: s.capacity,
          booked: s._count.appointments,
          available: s.capacity - s._count.appointments > 0,
          className: s.class.name,
          classDurationMinutes: s.class.durationMinutes,
          classPriceCents: s.class.priceCents,
        }))
        .filter((s) => s.available),
    };

    return { ok: true as const, data };
  }
}
