import nodemailer from 'nodemailer';
import { env } from '../../config/env.js';

const capturedEmails = [];

function buildEmailContent({ otp, purpose, expiresMinutes }) {
  const ttl = expiresMinutes ?? env.OTP_EXPIRES_MINUTES;

  if (purpose === 'PASSWORD_RESET') {
    return {
      subject: 'Kode OTP Reset Password - Marketplace Tani',
      text: `Kode OTP reset password Anda adalah ${otp}. Berlaku selama ${ttl} menit. Jangan bagikan kode ini kepada siapa pun.`,
    };
  }

  return {
    subject: 'Kode OTP Verifikasi Email - Marketplace Tani',
    text: `Kode OTP verifikasi email Anda adalah ${otp}. Berlaku selama ${ttl} menit. Jangan bagikan kode ini kepada siapa pun.`,
  };
}

function hasSmtpConfig() {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
}

export async function sendOtpEmail({ to, otp, purpose, expiresMinutes = env.OTP_EXPIRES_MINUTES }) {
  const normalizedTo = String(to).trim().toLowerCase();
  const { subject, text } = buildEmailContent({ otp, purpose, expiresMinutes });

  if (env.NODE_ENV === 'test') {
    capturedEmails.push({
      to: normalizedTo,
      subject,
      text,
      otp,
      purpose,
      sentAt: new Date(),
    });
    return;
  }

  if (hasSmtpConfig()) {
    const transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: env.SMTP_FROM,
      to: normalizedTo,
      subject,
      text,
    });
    return;
  }

  console.info(`[DEV MAILER] ${purpose} OTP untuk ${normalizedTo}: ${otp} (berlaku ${expiresMinutes} menit)`);
}

export function getCapturedEmails() {
  return [...capturedEmails];
}

export function getLatestOtpForEmail(email, purpose = null) {
  const normalized = String(email).trim().toLowerCase();
  for (let i = capturedEmails.length - 1; i >= 0; i -= 1) {
    const entry = capturedEmails[i];
    if (entry.to === normalized && (!purpose || entry.purpose === purpose)) {
      return entry.otp;
    }
  }
  return null;
}

export function clearCapturedEmails() {
  capturedEmails.length = 0;
}
