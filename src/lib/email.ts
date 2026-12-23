import { appendFile } from "node:fs/promises";
import nodemailer from "nodemailer";

/**
 * Envio de e-mails (redefinição de senha).
 *
 * Configure por variáveis de ambiente (funciona com Gmail, Outlook, Resend SMTP etc.):
 *   SMTP_HOST=smtp.gmail.com  SMTP_PORT=465  SMTP_USER=voce@gmail.com
 *   SMTP_PASS=<senha de app do Google>  EMAIL_FROM="Central <voce@gmail.com>"
 *
 * Para testes: MAIL_OUTBOX_FILE=/caminho/arquivo.jsonl grava os e-mails num arquivo em vez de enviar.
 */
export function emailConfigured() {
  return Boolean(process.env.MAIL_OUTBOX_FILE || (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS));
}

export async function sendEmail(msg: { to: string; subject: string; text: string; html: string }) {
  if (process.env.MAIL_OUTBOX_FILE) {
    await appendFile(process.env.MAIL_OUTBOX_FILE, JSON.stringify({ ...msg, at: new Date().toISOString() }) + "\n");
    return;
  }
  if (!emailConfigured()) {
    console.warn(`[email] Envio não configurado (SMTP_*). E-mail para ${msg.to} não foi enviado: "${msg.subject}"`);
    return;
  }
  const port = Number(process.env.SMTP_PORT ?? 465);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  await transport.sendMail({ from: process.env.EMAIL_FROM ?? process.env.SMTP_USER, ...msg });
}

/** Modelo do e-mail de redefinição de senha, no visual da Central. */
export function resetPasswordEmail(name: string, url: string) {
  const first = name.split(" ")[0] || "Oi";
  const text = `${first}, recebemos um pedido para redefinir sua senha da Central.\n\nCrie uma senha nova por este link (vale 1 hora):\n${url}\n\nSe não foi você, ignore este e-mail — sua senha continua a mesma.`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#f7f1e5;font-family:Arial,Helvetica,sans-serif;color:#3a2e24">
  <div style="max-width:480px;margin:0 auto;padding:32px 20px">
    <p style="font-size:28px;margin:0 0 4px">🌰</p>
    <h1 style="font-family:Georgia,serif;font-weight:normal;font-size:28px;margin:0 0 20px">Central<i style="color:#c8843a">casa</i></h1>
    <div style="background:#efe6d3;border:1px solid #dfd2b8;border-radius:16px;padding:24px">
      <p style="margin:0 0 12px;font-size:16px">${escapeHtml(first)}, recebemos um pedido para redefinir sua senha.</p>
      <p style="margin:0 0 20px;font-size:14px;color:#7a6a58">O link vale por 1 hora.</p>
      <a href="${url}" style="display:inline-block;background:#3f5234;color:#f7f1e5;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:999px">Criar senha nova</a>
      <p style="margin:20px 0 0;font-size:12px;color:#7a6a58">Se não foi você, ignore este e-mail. Sua senha continua a mesma.</p>
    </div>
  </div></body></html>`;
  return { subject: "Redefinir sua senha da Central", text, html };
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
