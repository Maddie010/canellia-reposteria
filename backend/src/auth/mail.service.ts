import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

const esc = (t: string) => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
const env = (k: string) => (process.env[k] || '').trim();

/** Divide "Nombre <correo@dominio>" en { name, email }. */
function parseRemitente(texto: string): { name?: string; email: string } {
  const m = texto.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
  return m ? { name: m[1].trim() || undefined, email: m[2].trim() } : { email: texto.trim() };
}

/**
 * Envío de correos de recuperación:
 *   1) API HTTPS de Brevo (BREVO_API_KEY + BREVO_SENDER_EMAIL)
 *   2) SMTP (SMTP_HOST + SMTP_USER + SMTP_PASS): Gmail, Brevo SMTP… También sirve de respaldo si Brevo falla.
 */
@Injectable()
export class MailService implements OnApplicationBootstrap {
  private log = new Logger('Correo');
  private transporte = this.crearTransporte();

  private crearTransporte() {
    const host = env('SMTP_HOST');
    if (!host) return null;
    const port = Number(env('SMTP_PORT') || 587);
    // Google muestra la contraseña de aplicación en grupos de 4: los espacios no forman parte de ella.
    const pass = /gmail|google/i.test(host) ? env('SMTP_PASS').replace(/\s/g, '') : env('SMTP_PASS');
    return nodemailer.createTransport({
      host, port,
      secure: port === 465,
      requireTLS: port === 587,
      auth: env('SMTP_USER') ? { user: env('SMTP_USER'), pass } : undefined,
      connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000,
    });
  }

  private remitente() {
    if (env('SMTP_FROM')) return env('SMTP_FROM');
    const correo = env('BREVO_SENDER_EMAIL') || (env('SMTP_USER').includes('@') ? env('SMTP_USER') : '');
    return correo ? `CANELLIA <${correo}>` : '';
  }

  /** Al arrancar avisa si la configuración está mal (no detiene el backend). */
  async onApplicationBootstrap() {
    if (!env('BREVO_API_KEY') && !this.transporte) return this.log.warn('Sin proveedor de correo: la recuperación de contraseña no enviará nada.');
    if (!this.remitente()) this.log.error('Falta el remitente: define SMTP_FROM, BREVO_SENDER_EMAIL o un SMTP_USER con forma de correo.');
    this.transporte?.verify()
      .then(() => this.log.log('SMTP verificado'))
      .catch(e => this.log.error(`SMTP no funciona: ${e.message}`));
  }

  private async porBrevo(para: string, nombre: string, asunto: string, html: string, texto: string): Promise<boolean> {
    try {
      const r = await fetch(env('BREVO_API_URL') || 'https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': env('BREVO_API_KEY'), 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ sender: parseRemitente(this.remitente()), to: [{ email: para, name: nombre }], subject: asunto, htmlContent: html, textContent: texto }),
        signal: AbortSignal.timeout(15000),
      });
      const cuerpo = await r.text();
      if (!r.ok || !cuerpo.includes('messageId')) {
        this.log.error(`Brevo rechazó el envío (${r.status}): ${cuerpo.slice(0, 300)}`);
        return false;
      }
      this.log.log(`Brevo aceptó el correo para ${para}`);
      return true;
    } catch (e: any) {
      this.log.error(`No se pudo contactar a Brevo: ${e.message}`);
      return false;
    }
  }

  private async porSmtp(para: string, asunto: string, html: string, texto: string): Promise<boolean> {
    try {
      const info = await this.transporte!.sendMail({ from: this.remitente(), to: para, subject: asunto, text: texto, html });
      if (!info.accepted?.length || info.rejected?.length) {
        this.log.error(`El servidor SMTP rechazó el destinatario: ${info.response}`);
        return false;
      }
      this.log.log(`SMTP aceptó el correo para ${para}`);
      return true;
    } catch (e: any) {
      this.log.error(`Falló el envío por SMTP: ${e.message}`);
      return false;
    }
  }

  async enviarRecuperacion(para: string, nombre: string, codigo: string, minutos: number): Promise<boolean> {
    const asunto = 'Tu código de recuperación · CANELLIA';
    const texto = `Hola ${nombre},\n\nTu código de verificación es: ${codigo}\nVence en ${minutos} minutos.\n\nSi no fuiste tú, ignora este mensaje.`;
    const html = `<p>Hola ${esc(nombre)},</p><p>Tu código de verificación es:</p><p style="font-size:28px;letter-spacing:6px"><b>${esc(codigo)}</b></p><p>Vence en ${minutos} minutos. Si no fuiste tú, ignora este mensaje.</p>`;

    if (env('BREVO_API_KEY') && (await this.porBrevo(para, nombre, asunto, html, texto))) return true;
    if (this.transporte) return this.porSmtp(para, asunto, html, texto);
    if (!env('BREVO_API_KEY')) this.log.warn('Correo no configurado: no se envió la recuperación.');
    return false;
  }
}
