import nodemailer from 'nodemailer';
import { getPool } from '../lib/db';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';

const DEMO_MODE = (process.env.DEMO_MODE || process.env.VITE_DEMO_MODE || '').toString().toLowerCase() === 'true';

const emailConfig = {
  gmail: {
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER || '',
      pass: process.env.GMAIL_APP_PASSWORD || ''
    }
  },
  smtp: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false,
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASSWORD || ''
    }
  },
  sendgrid: {
    host: 'smtp.sendgrid.net',
    port: 587,
    auth: {
      user: 'apikey',
      pass: process.env.SENDGRID_API_KEY || ''
    }
  }
};

let transporter: nodemailer.Transporter | null = null;

function createTransporter() {
  if (transporter) return transporter;

  try {
    if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
      transporter = nodemailer.createTransport(emailConfig.gmail as any);
      console.log('📧 Using Gmail SMTP for email service');
      return transporter;
    }

    if (process.env.SENDGRID_API_KEY) {
      transporter = nodemailer.createTransport(emailConfig.sendgrid as any);
      console.log('📧 Using SendGrid SMTP for email service');
      return transporter;
    }

    if (process.env.SMTP_HOST && process.env.SMTP_USER) {
      transporter = nodemailer.createTransport(emailConfig.smtp as any);
      console.log('📧 Using custom SMTP for email service');
      return transporter;
    }

    console.warn('⚠️ No email configuration found. Falling back to demo mode logging.');
    return null;
  } catch (error) {
    console.error('Failed to create email transporter:', error);
    return null;
  }
}

function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function sendOTPEmail(email: string, userId?: string): Promise<{ success: boolean; message: string; otpForDemo?: string }> {
  try {
    const pool = await getPool();

    const otp = DEMO_MODE ? '000000' : generateOTP();
    const hashed = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    const id = randomUUID();

    // Insert into otp_codes table
    await pool.query(
      'INSERT INTO otp_codes (id, user_id, email, code_hash, expires_at, consumed, attempts, created_at) VALUES (?, ?, ?, ?, ?, 0, 0, NOW())',
      [id, userId || null, email, hashed, expiresAt]
    );

    if (DEMO_MODE) {
      console.log(`🔐 DEMO MODE - OTP for ${email}: ${otp}`);
      return { success: true, message: 'Demo mode: OTP generated.', otpForDemo: otp };
    }

    const emailTransporter = createTransporter();

    const mailOptions = {
      from: {
        name: 'GaneshNursery Plant Store',
        address: process.env.FROM_EMAIL || 'no-reply@GaneshNursery.com'
      },
      to: email,
      subject: 'Your Login OTP - GaneshNursery',
      html: `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Login OTP</title></head><body>
        <div style="font-family: Arial, sans-serif;max-width:600px;margin:0 auto;padding:20px;">
          <div style="background:#10b981;color:#fff;padding:24px;border-radius:10px 10px 0 0;text-align:center;">
            <h1>🌿 GaneshNursery Login</h1>
            <p>Your secure login code</p>
          </div>
          <div style="background:#f8f9fa;padding:24px;border-radius:0 0 10px 10px;">
            <p>Hello,</p>
            <p>Your One-Time Password (OTP) for login is:</p>
            <div style="background:#fff;border:2px solid #10b981;border-radius:10px;padding:16px;text-align:center;margin:16px 0;">
              <div style="font-size:28px;font-weight:bold;letter-spacing:6px;color:#10b981;">${otp}</div>
              <p style="margin:10px 0 0;color:#666;">Valid for 5 minutes</p>
            </div>
          </div>
        </div>
      </body></html>`,
      text: `Your login OTP is ${otp}. Valid for 5 minutes.`
    } as any;

    if (emailTransporter) {
      await emailTransporter.sendMail(mailOptions);
      console.log(`📧 OTP sent successfully to ${email}`);
      return { success: true, message: 'OTP sent successfully to your email address.' };
    }

    if (process.env.SENDGRID_API_KEY) {
      try {
        const sgResp = await fetch('https://api.sendgrid.com/v3/mail/send', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.SENDGRID_API_KEY}`
          },
          body: JSON.stringify({
            personalizations: [{ to: [{ email }], subject: mailOptions.subject }],
            from: { email: (process.env.FROM_EMAIL || 'no-reply@GaneshNursery.com'), name: 'GaneshNursery' },
            content: [
              { type: 'text/plain', value: mailOptions.text },
              { type: 'text/html', value: mailOptions.html }
            ]
          })
        });

        if (!sgResp.ok) {
          const text = await sgResp.text();
          console.error('SendGrid API error:', sgResp.status, text);
          console.log(`🔐 Demo fallback - OTP for ${email}: ${otp}`);
          return { success: true, message: 'Email not sent via SMTP. Check server logs.' };
        }

        console.log(`📧 OTP sent via SendGrid API to ${email}`);
        return { success: true, message: 'OTP sent successfully to your email address.' };
      } catch (err) {
        console.error('SendGrid API send error:', err);
        return { success: false, message: 'Failed to send OTP via SendGrid.' };
      }
    }

    console.log(`🔐 No email transporter configured - OTP for ${email} stored in DB.`);
    return { success: true, message: 'OTP generated and stored. Email not configured.' };
  } catch (error) {
    console.error('Failed to send OTP email:', error);
    return { success: false, message: 'Failed to generate/send OTP. Please try again or contact support.' };
  }
}

export async function verifyOTP(email: string, inputOTP: string): Promise<{ success: boolean; message: string; userId?: string }> {
  try {
    const pool = await getPool();
    // Find latest unconsumed otp for email
    const [rows] = await pool.query('SELECT * FROM otp_codes WHERE email = ? AND consumed = 0 AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1', [email]);
    const otpRow = rows && rows[0] ? rows[0] : null;
    if (!otpRow) return { success: false, message: 'OTP not found or expired. Please request a new one.' };

    const match = await bcrypt.compare(inputOTP, otpRow.code_hash || '');
    if (!match) {
      // increment attempts
      await pool.query('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?', [otpRow.id]);
      // if attempts exceed 3, mark consumed
      if ((otpRow.attempts || 0) + 1 >= 3) {
        await pool.query('UPDATE otp_codes SET consumed = 1 WHERE id = ?', [otpRow.id]);
      }
      return { success: false, message: 'Invalid OTP. Please try again.' };
    }

    // mark consumed
    await pool.query('UPDATE otp_codes SET consumed = 1, consumed_at = NOW() WHERE id = ?', [otpRow.id]);

    return { success: true, message: 'OTP verified successfully.', userId: otpRow.user_id };
  } catch (err) {
    console.error('OTP verify error:', err);
    return { success: false, message: 'OTP verification failed. Please try again.' };
  }
}
