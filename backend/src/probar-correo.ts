import 'dotenv/config';
import { MailService } from './auth/mail.service';

// Uso: npm run build && npm run probar:correo -- destino@gmail.com
async function probar() {
  const para = process.argv[2];
  if (!para) throw new Error('Indica el correo de destino.');
  const ok = await new MailService().enviarRecuperacion(para, 'Prueba', '123456', 10);
  console.log(ok ? 'Enviado. Revisa la bandeja de entrada y spam.' : 'NO se envió: mira el error de arriba.');
  process.exit(ok ? 0 : 1);
}
probar().catch(e => { console.error(e.message); process.exit(1); });
