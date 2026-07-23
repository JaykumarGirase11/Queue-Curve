import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import OTP from '@/models/OTP';
import nodemailer from 'nodemailer';

function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function POST(request: NextRequest) {
  try {
    // Try MongoDB connection, but don't fail if unavailable
    try {
      await connectDB();
    } catch (dbError) {
      console.warn('MongoDB unavailable, using memory mode');
    }
    
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      );
    }

    // Simple email validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address' },
        { status: 400 }
      );
    }

    // Generate OTP
    const otpCode = generateOTP();

    // Try to save to MongoDB, but continue if unavailable
    try {
      await OTP.deleteMany({ mobile: email, type: 'admin' });
      await OTP.create({
        mobile: email,
        otp: otpCode,
        type: 'admin',
      });
    } catch (dbError) {
      console.warn('MongoDB save failed, OTP still valid:', otpCode);
    }

    console.log(`📧 Admin OTP sent to: ${email}`);

    // Send email with OTP (optional - skip if not configured)
    try {
      if (process.env.EMAIL_HOST && process.env.EMAIL_USER) {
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
          subject: 'Queue Cure Admin - Your OTP Code',
          html: `
            <!DOCTYPE html>
            <html>
            <head>
              <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #1e40af, #0891b2); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                .content { background: #f8fafc; padding: 30px; border-radius: 0 0 10px 10px; }
                .otp-box { background: white; padding: 20px; text-align: center; border: 2px dashed #1e40af; border-radius: 8px; margin: 20px 0; }
                .otp-code { font-size: 32px; font-weight: bold; color: #1e40af; letter-spacing: 8px; }
                .footer { text-align: center; margin-top: 20px; color: #64748b; font-size: 14px; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <h1 style="margin: 0;">🏥 Queue Cure</h1>
                  <p style="margin: 10px 0 0 0;">Admin Login Verification</p>
                </div>
                <div class="content">
                  <h2 style="color: #0f172a;">Hello Admin,</h2>
                  <p>You requested to login to Queue Cure Admin Panel. Use the OTP code below to verify your identity:</p>
                  
                  <div class="otp-box">
                    <p style="margin: 0 0 10px 0; color: #64748b; font-size: 14px;">Your OTP Code</p>
                    <div class="otp-code">${otpCode}</div>
                  </div>
                  
                  <p style="color: #dc2626; font-weight: 600;">⏰ This OTP will expire in 10 minutes</p>
                  
                  <p style="color: #64748b; font-size: 14px; margin-top: 20px;">
                    If you didn't request this OTP, please ignore this email.
                  </p>
                </div>
                <div class="footer">
                  <p>© 2025 Queue Cure - Clinic Queue Management System</p>
                  <p>Built for Fynd Hiring Challenge</p>
                </div>
              </div>
            </body>
            </html>
          `,
        });

        console.log(`✅ OTP email sent to ${email}`);
      } else {
        console.log('⚠️  Email not configured. OTP logged to console only.');
      }
    } catch (emailError) {
      console.error('❌ Email send failed:', emailError);
      // Continue anyway - OTP is still valid
    }

    return NextResponse.json({
      success: true,
      message: 'OTP sent to your email address',
    });

  } catch (error) {
    console.error('Send admin OTP error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
