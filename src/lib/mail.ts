import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER || 'blablabike.official@gmail.com',
    pass: process.env.EMAIL_PASS, // This MUST be an "App Password" from Google Account settings
  },
});

export const sendResetPasswordEmail = async (email: string, resetToken: string) => {
  const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/reset-password/${resetToken}`;

  const mailOptions = {
    from: `"BlaBlaBike Support" <${process.env.EMAIL_USER || 'blablabike.official@gmail.com'}>`,
    to: email,
    subject: '🔐 Password Reset Request - BlaBlaBike',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 20px; background-color: #ffffff;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h1 style="color: #00AFF5; font-size: 28px; font-weight: 900; margin: 0;">BlaBla<span style="color: #000;">Bike</span></h1>
        </div>
        <p style="font-size: 16px; color: #333; line-height: 1.6;">Hi there,</p>
        <p style="font-size: 16px; color: #333; line-height: 1.6;">
          We received a request to reset your password for your <strong>BlaBlaBike</strong> account. If you didn't request this, you can safely ignore this email.
        </p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetUrl}" 
             style="background-color: #00AFF5; color: white; padding: 15px 30px; text-decoration: none; border-radius: 15px; font-weight: bold; font-size: 16px; display: inline-block; box-shadow: 0 4px 10px rgba(0, 175, 245, 0.3);">
            Reset Password Now
          </a>
        </div>
        <p style="font-size: 14px; color: #777; line-height: 1.6;">
          This link will expire in <strong>15 minutes</strong> for security reasons.
        </p>
        <hr style="border: 0; border-top: 1px solid #eeeeee; margin: 30px 0;" />
        <p style="font-size: 12px; color: #999; text-align: center; line-height: 1.4;">
          BlaBlaBike Support Team<br />
          Official Email: blablabike.official@gmail.com
        </p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Reset email sent to ${email}`);
    return true;
  } catch (error) {
    console.error('Email send error:', error);
    return false;
  }
};

export const sendOtpEmail = async (email: string, otp: string) => {
  const mailOptions = {
    from: `"BlaBlaBike" <${process.env.EMAIL_USER || 'blablabike.official@gmail.com'}>`,
    to: email,
    subject: '🔐 Your BlaBlaBike Signup OTP',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; padding: 24px; border: 1px solid #e0e0e0; border-radius: 20px; background-color: #ffffff;">
        <div style="text-align: center; margin-bottom: 16px;">
          <h1 style="color: #00AFF5; font-size: 26px; font-weight: 900; margin: 0;">BlaBla<span style="color: #000;">Bike</span></h1>
        </div>
        <p style="font-size: 15px; color: #333; line-height: 1.6;">Hi there! 👋</p>
        <p style="font-size: 15px; color: #333; line-height: 1.6;">
          Use the OTP below to complete your <strong>BlaBlaBike</strong> signup. This code expires in <strong>5 minutes</strong>.
        </p>
        <div style="text-align: center; margin: 28px 0;">
          <div style="display: inline-block; background: linear-gradient(135deg, #00AFF5, #7C3AED); padding: 18px 40px; border-radius: 16px;">
            <span style="font-size: 38px; font-weight: 900; color: #ffffff; letter-spacing: 12px;">${otp}</span>
          </div>
        </div>
        <p style="font-size: 13px; color: #999; text-align: center;">
          If you didn't request this, please ignore this email.
        </p>
        <hr style="border: 0; border-top: 1px solid #eeeeee; margin: 24px 0;" />
        <p style="font-size: 12px; color: #aaa; text-align: center;">
          BlaBlaBike &bull; blablabike.official@gmail.com
        </p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`OTP email sent to ${email}`);
    return true;
  } catch (error) {
    console.error('OTP email error:', error);
    return false;
  }
};
