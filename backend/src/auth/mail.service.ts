import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

const esc = (t: string) => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

/** Divide "Nombre <correo@dominio>" en { name, email }. */
function parseRemitente(texto: string): { name?: string; email: string } {
  const m = texto.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
  return m ? { name: m[1].trim() || undefined, email: m[2].trim() } : { email: texto.trim() };
}

/**
 * Envío de correos de recuperación. Orden de prioridad:
 *   1) API HTTPS de Brevo  (BREVO_API_KEY)  → funciona en Render gratis, que bloquea los puertos SMTP 25/465/587
 *   2) SMTP clásico        (SMTP_HOST)      → Gmail, Brevo SMTP, servidor propio…
 *   3) Sin configuración   → el enlace se escribe en la consola del servidor
 */
@Injectable()
export class MailService {
  private log = new Logger('Correo');
  private transporte = process.env.SMTP_HOST
    ? nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
      })
    : null;

  private remitente() {
    return process.env.SMTP_FROM || (process.env.BREVO_SENDER_EMAIL ? `CANELLIA <${process.env.BREVO_SENDER_EMAIL}>` : 'CANELLIA <no-responder@canellia.com>');
  }

  async enviarRecuperacion(para: string, nombre: string, enlace: string, minutos: number): Promise<boolean> {
    const asunto = 'Recupera tu contraseña · CANELLIA';
    const texto = `Hola ${nombre},\n\nPara crear una nueva contraseña abre este enlace (vence en ${minutos} minutos):\n${enlace}\n\nSi no fuiste tú, ignora este mensaje.`;
    const html = `<p>Hola ${esc(nombre)},</p><p>Para crear una nueva contraseña abre este enlace (vence en ${minutos} minutos):</p><p><a href="${esc(enlace)}">${esc(enlace)}</a></p><p>Si no fuiste tú, ignora este mensaje.</p>`;

    // 1) API HTTPS de Brevo
    if (process.env.BREVO_API_KEY) {
      try {
        const r = await fetch(process.env.BREVO_API_URL || 'https://api.brevo.com/v3/smtp/email', {
          method: 'POST',
          headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ sender: parseRemitente(this.remitente()), to: [{ email: para, name: nombre }], subject: asunto, htmlContent: html, textContent: texto }),
          signal: AbortSignal.timeout(15000),
        });
        if (!r.ok) {
          this.log.error(`Brevo respondió ${r.status}: ${(await r.text()).slice(0, 300)}`);
          return false;
        }
        this.log.log(`Correo de recuperación enviado a ${para} (Brevo)`);
        return true;
      } catch (e: any) {
        this.log.error(`No se pudo contactar a Brevo: ${e.message}`);
        return false;
      }
    }

    // 2) SMTP
    if (this.transporte) {
      try {
        await this.transporte.sendMail({ from: this.remitente(), to: para, subject: asunto, text: texto, html });
        this.log.log(`Correo de recuperación enviado a ${para} (SMTP)`);
        return true;
      } catch (e: any) {
        this.log.error(`Falló el envío por SMTP: ${e.message}`);
        return false;
      }
    }

    // 3) Sin proveedor de correo
    this.log.warn(`Correo no configurado. Enlace de recuperación para ${para}: ${enlace}`);
    return false;
  }
}
