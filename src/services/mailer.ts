import { createTransport, type Transporter } from 'nodemailer';
import { env } from '../config/env';

let cached: Transporter | null = null;

/** Cria (uma vez) o transporte SMTP do Gmail usando a senha de app configurada. */
function getTransporter(): Transporter | null {
  if (!env.SMTP_USER || !env.SMTP_PASS) return null;
  if (!cached) {
    cached = createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    });
  }
  return cached;
}

export type BookingNotification = {
  to: string;
  providerName: string;
  clientName: string;
  clientPhone: string;
  serviceName: string;
  dateLabel: string;
  timeLabel: string;
  panelUrl?: string;
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Notifica o prestador que um cliente solicitou um agendamento, pedindo que
 * ele confirme a entrada do PIX na conta antes de confirmar o horário.
 */
export async function sendBookingNotification(input: BookingNotification): Promise<boolean> {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn('[mailer] SMTP nao configurado - notificacao ignorada');
    return false;
  }

  const from = env.SMTP_FROM || env.SMTP_USER;
  const panelLine = input.panelUrl
    ? `<p style="margin:16px 0 0"><a href="${escapeHtml(input.panelUrl)}" style="background:#4f46e5;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600;display:inline-block">Abrir minha agenda</a></p>`
    : '';

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#1f2937">
      <h2 style="margin:0 0 4px">Novo agendamento solicitado</h2>
      <p style="color:#6b7280;margin:0 0 16px">Olá, ${escapeHtml(input.providerName)}!</p>
      <p style="margin:0 0 16px">
        <strong>${escapeHtml(input.clientName)}</strong> solicitou um agendamento em
        <strong>${escapeHtml(input.serviceName)}</strong>.
      </p>
      <table style="width:100%;border-collapse:collapse;background:#f9fafb;border-radius:10px">
        <tr><td style="padding:10px 14px;color:#6b7280">Data</td><td style="padding:10px 14px;font-weight:600">${escapeHtml(input.dateLabel)}</td></tr>
        <tr><td style="padding:10px 14px;color:#6b7280">Horário</td><td style="padding:10px 14px;font-weight:600">${escapeHtml(input.timeLabel)}</td></tr>
        <tr><td style="padding:10px 14px;color:#6b7280">Telefone</td><td style="padding:10px 14px;font-weight:600">${escapeHtml(input.clientPhone)}</td></tr>
      </table>
      <p style="margin:16px 0 0;background:#fef3c7;border-left:4px solid #f59e0b;padding:12px 14px;border-radius:8px;font-size:14px">
        <strong>Confira se o PIX caiu na sua conta.</strong> Só confirme o agendamento depois de
        receber o pagamento. Abra a sua agenda e toque em <strong>Confirmar agendamento</strong>.
      </p>
      ${panelLine}
      <p style="color:#9ca3af;font-size:12px;margin:20px 0 0">Eva Ateliê — aviso automático de agendamentos.</p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from,
      to: input.to,
      subject: `Novo agendamento: ${input.clientName} — ${input.serviceName}`,
      html,
    });
    return true;
  } catch (err) {
    console.error('[mailer] Falha ao enviar e-mail', err);
    return false;
  }
}
