import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearCapturedEmails,
  getCapturedEmails,
  getLatestOtpForEmail,
  sendOtpEmail,
} from '../src/shared/utils/mailer.js';

describe('Mailer utility (test mode in-memory capture)', () => {
  beforeEach(() => {
    clearCapturedEmails();
  });

  it('captures OTP email in memory when NODE_ENV is test', async () => {
    await sendOtpEmail({
      to: 'User.Test@mail.com',
      otp: '123456',
      purpose: 'EMAIL_VERIFICATION',
      expiresMinutes: 10,
    });

    const emails = getCapturedEmails();
    expect(emails).toHaveLength(1);
    expect(emails[0]).toMatchObject({
      to: 'user.test@mail.com',
      otp: '123456',
      purpose: 'EMAIL_VERIFICATION',
    });
    expect(getLatestOtpForEmail('user.test@mail.com', 'EMAIL_VERIFICATION')).toBe('123456');
    expect(getLatestOtpForEmail('other@mail.com')).toBeNull();
  });

  it('returns the latest OTP for a given email and purpose', async () => {
    await sendOtpEmail({
      to: 'user@mail.com',
      otp: '111111',
      purpose: 'EMAIL_VERIFICATION',
    });
    await sendOtpEmail({
      to: 'user@mail.com',
      otp: '222222',
      purpose: 'EMAIL_VERIFICATION',
    });
    await sendOtpEmail({
      to: 'user@mail.com',
      otp: '333333',
      purpose: 'PASSWORD_RESET',
    });

    expect(getLatestOtpForEmail('user@mail.com', 'EMAIL_VERIFICATION')).toBe('222222');
    expect(getLatestOtpForEmail('user@mail.com', 'PASSWORD_RESET')).toBe('333333');
  });
});
