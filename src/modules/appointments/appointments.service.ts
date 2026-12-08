import { prisma } from '../../config/prisma';
import { z } from 'zod';
import { StudentsService, studentSchema } from '../students/students.service';
import { parseISO, isBefore, startOfDay } from 'date-fns';
import { toZonedTime, formatInTimeZone } from 'date-fns-tz';
import { sendBookingNotification } from '../../services/mailer';

const TZ = 'America/Sao_Paulo';

const VALID_STATUSES = ['pending', 'confirmed', 'cancelled', 'attended', 'missed'] as const;

/** Status que ocupam uma vaga do horário. */
const OCCUPYING_STATUSES = ['pending', 'confirmed', 'attended'] as const;

export const bookingSchema = z.object({
  scheduleId: z.coerce.number().int().min(1),
  student: studentSchema,
  notes: z.string().max(500).optional().nullable(),
});

export const statusSchema = z.object({
  status: z.enum(VALID_STATUSES),
});

/**
 * Busca o e-mail do prestador responsável pelo serviço e dispara o aviso de
 * novo agendamento. Falhas sao registradas e ignoradas (nao afetam o cliente).
 */
async function notifyProvider(
  providerId: number | null,
  serviceName: string,
  date: Date,
  startTime: string,
  endTime: string,
  clientName: string,
  clientPhone: string,
): Promise<void> {
  try {
    if (providerId == null) return;
    const provider = await prisma.user.findUnique({ where: { id: providerId } });
    if (!provider?.email) return;
    await sendBookingNotification({
      to: provider.email,
      providerName: provider.name,
      clientName,
      clientPhone,
      serviceName,
      dateLabel: formatInTimeZone(date, TZ, 'dd/MM/yyyy'),
      timeLabel: `${startTime} - ${endTime}`,
    });
  } catch (err) {
    console.error('[appointments] Falha ao notificar prestador', err);
  }
}

export class AppointmentsService {
  static async create(input: z.infer<typeof bookingSchema>) {
    const now = toZonedTime(new Date(), TZ);

    const schedule = await prisma.schedule.findUnique({
      where: { id: input.scheduleId },
      include: {
        class: true,
        appointments: {
          where: { status: { in: [...OCCUPYING_STATUSES] } },
          select: { studentId: true, status: true },
        },
      },
    });

    if (!schedule) return { ok: false as const, error: 'Horario nao existe', code: 404 };
    if (!schedule.active || !schedule.class.active) {
      return { ok: false as const, error: 'Horario/serviço nao esta ativo', code: 410 };
    }
    if (isBefore(schedule.date, startOfDay(now))) {
      return { ok: false as const, error: 'Horario ja passou', code: 410 };
    }
    if (schedule.appointments.length >= schedule.capacity) {
      return { ok: false as const, error: 'Horario lotado', code: 409 };
    }

    const student = await StudentsService.findOrCreate(input.student);

    const dup = await prisma.appointment.findUnique({
      where: {
        scheduleId_studentId: { scheduleId: schedule.id, studentId: student.id },
      },
    });
    if (dup) {
      return { ok: false as const, error: 'Voce ja tem agendamento para este horario', code: 409 };
    }

    try {
      const appointment = await prisma.appointment.create({
        data: {
          studentId: student.id,
          scheduleId: schedule.id,
          status: 'pending',
          notes: input.notes || null,
        },
        include: {
          student: true,
          schedule: { include: { class: true } },
        },
      });

      // Avisa o prestador por e-mail (checkout PIX) — nao bloqueia a resposta.
      void notifyProvider(
        schedule.class.providerId,
        schedule.class.name,
        schedule.date,
        schedule.startTime,
        schedule.endTime,
        student.name,
        student.phone,
      );

      return { ok: true as const, data: appointment };
    } catch (err: any) {
      if (err?.code === 'P2002') {
        return { ok: false as const, error: 'Agendamento duplicado', code: 409 };
      }
      throw err;
    }
  }

  static async list(options: { status?: string; from?: string; to?: string; providerId?: number } = {}) {
    const { status, from, to, providerId } = options;
    const where: any = {};
    if (status) where.status = status;
    if (from || to || providerId !== undefined) {
      where.schedule = {} as any;
      if (from) where.schedule.date = { gte: parseISO(from) };
      if (to) where.schedule.date = { ...(where.schedule.date || {}), lte: parseISO(to) };
      if (providerId !== undefined) where.schedule.class = { providerId };
    }

    return prisma.appointment.findMany({
      where,
      include: {
        student: true,
        schedule: { include: { class: true } },
      },
      orderBy: [
        { schedule: { date: 'desc' } },
        { schedule: { startTime: 'asc' } },
      ],
    });
  }

  static async updateStatus(id: number, status: (typeof VALID_STATUSES)[number], providerId?: number) {
    const exists = await prisma.appointment.findUnique({
      where: { id },
      include: { schedule: { select: { class: { select: { providerId: true } } } } },
    });
    if (!exists) return { ok: false as const, error: 'Agendamento nao existe', code: 404 };
    if (providerId !== undefined && exists.schedule.class.providerId !== providerId) {
      return { ok: false as const, error: 'Agendamento nao pertence a voce', code: 403 };
    }

    const updated = await prisma.appointment.update({
      where: { id },
      data: { status },
      include: { student: true, schedule: { include: { class: true } } },
    });
    return { ok: true as const, data: updated };
  }
}
