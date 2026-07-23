import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import OTP from '@/models/OTP';

// Generate 6-digit OTP
function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Send SMS via Fast2SMS
async function sendSMS(mobile: string, otp: string): Promise<boolean> {
  try {
    const apiKey = process.env.FAST2SMS_API_KEY;
    if (!apiKey) {
      console.log('⚠️ Fast2SMS API key not configured');
      console.log(`📱 OTP for ${mobile}: ${otp} (Console only - SMS not sent)`);
      return false;
    }

    console.log(`📤 Sending SMS to ${mobile}...`);

    const response = await fetch('https://www.fast2sms.com/dev/bulkV2', {
      method: 'POST',
      headers: {
        'authorization': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        route: 'v3',
        sender_id: 'TXTIND',
        message: `Your Queue Cure OTP is ${otp}. Valid for 10 minutes. Do not share with anyone.`,
        language: 'english',
        flash: 0,
        numbers: mobile,
      }),
    });

    const data = await response.json();
    console.log('📡 Fast2SMS Response:', data);
    
    if (data.return === true) {
      console.log(`✅ SMS sent successfully to ${mobile}`);
      return true;
    } else {
      console.error('❌ Fast2SMS error:', data.message);
      console.log(`📱 OTP for ${mobile}: ${otp} (Check console - SMS failed)`);
      return false;
    }
  } catch (error) {
    console.error('❌ SMS send failed:', error);
    console.log(`📱 OTP for ${mobile}: ${otp} (Check console - SMS error)`);
    return false;
  }
}

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    
    const body = await request.json();
    const { email } = body;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Valid email address is required' },
        { status: 400 }
      );
    }

    // Generate OTP
    const otpCode = generateOTP();

    // Delete any existing OTPs for this email
    await OTP.deleteMany({ mobile: email, type: 'patient' });

    // Create new OTP
    await OTP.create({
      mobile: email, // Using mobile field for email
      otp: otpCode,
      type: 'patient',
    });

    // Send email OTP using nodemailer
    try {
      if (process.env.EMAIL_HOST && process.env.EMAIL_USER) {
        const nodemailer = require('nodemailer');
        const transporter = nodemailer.createTransport({
          host: process.env.EMAIL_HOST,
          port: parseInt(process.env.EMAIL_PORT || '587'),
          secure: false,
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASSWORD,
          },
        });

        await transporter.sendMail({
          from: process.env.EMAIL_FROM || 'Queue Cure <noreply@queuecure.com>',
          to: email,
          subject: 'Queue Cure - Your OTP Code',
          html: `
            <!DOCTYPE html>
            <html>
            <head>
              <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #0891b2, #1e40af); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                .content { background: #f8fafc; padding: 30px; border-radius: 0 0 10px 10px; }
                .otp-box { background: white; padding: 20px; text-align: center; border: 2px dashed #0891b2; border-radius: 8px; margin: 20px 0; }
                .otp-code { font-size: 32px; font-weight: bold; color: #0891b2; letter-spacing: 8px; }
                .footer { text-align: center; margin-top: 20px; color: #64748b; font-size: 14px; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <h1 style="margin: 0;">🏥 Queue Cure</h1>
                  <p style="margin: 10px 0 0 0;">Patient Login Verification</p>
                </div>
                <div class="content">
                  <h2 style="color: #0f172a;">Hello Patient,</h2>
                  <p>You requested to check your token status. Use the OTP code below:</p>
                  
                  <div class="otp-box">
                    <p style="margin: 0 0 10px 0; color: #64748b; font-size: 14px;">Your OTP Code</p>
                    <div class="otp-code">${otpCode}</div>
                  </div>
                  
                  <p style="color: #dc2626; font-weight: 600;">⏰ This OTP will expire in 10 minutes</p>
                  
                  <p style="color: #64748b; font-size: 14px; margin-top: 20px;">
                    If you didn't request this, please ignore this email.
                  </p>
                </div>
                <div class="footer">
                  <p>© 2025 Queue Cure</p>
                </div>
              </div>
            </body>
            </html>
          `,
        });

        console.log(`✅ Patient OTP sent to: ${email}`);
      }
    } catch (emailError) {
      console.error('Email send failed:', emailError);
      return NextResponse.json(
        { error: 'Failed to send OTP email' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'OTP sent to your email',
    });

  } catch (error) {
    console.error('Send OTP error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
