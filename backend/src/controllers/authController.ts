import { Request, Response } from 'express';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { ReferralService } from '../services/referralService';

const JWT_SECRET = process.env.JWT_SECRET || 'payflow_super_secret_jwt_key';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'payflow_super_secret_refresh_key';

// Mock OTP storage in memory (for development/demo)
const otpStore: Record<string, { otp: string; expiresAt: number }> = {};

const generateTokens = (userId: string) => {
  const accessToken = jwt.sign({ userId }, JWT_SECRET, { expiresIn: '1d' }); // 1 day for demo ease
  const refreshToken = jwt.sign({ userId }, JWT_REFRESH_SECRET, { expiresIn: '7d' });
  return { accessToken, refreshToken };
};

export class AuthController {
  /**
   * Request an OTP for a mobile number.
   */
  static async sendOTP(req: Request, res: Response) {
    try {
      const { mobile } = req.body;
      if (!mobile) return res.status(400).json({ message: 'Mobile number is required' });

      // Generate a mock 6 digit OTP
      const otp = '123456'; // Fixed for convenience during review or can be random: Math.floor(100000 + Math.random() * 900000).toString();
      otpStore[mobile] = {
        otp,
        expiresAt: Date.now() + 5 * 60 * 1000, // 5 minutes validity
      };

      console.log(`[PayFlow OTP] Generated OTP ${otp} for mobile: ${mobile}`);
      return res.status(200).json({ message: 'OTP sent successfully (Check console logs)', simulated: true });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Failed to send OTP' });
    }
  }

  /**
   * Register a new user.
   */
  static async signup(req: Request, res: Response) {
    try {
      const schema = z.object({
        name: z.string().min(2, 'Name must be at least 2 characters'),
        email: z.string().email('Invalid email address'),
        mobile: z.string().length(10, 'Mobile number must be 10 digits'),
        password: z.string().min(6, 'Password must be at least 6 characters'),
        referralCode: z.string().optional(),
        otp: z.string().optional(),
      });

      const validated = schema.parse(req.body);

      // Verify OTP if mobile is provided
      if (validated.otp) {
        const stored = otpStore[validated.mobile];
        if (!stored || stored.otp !== validated.otp || stored.expiresAt < Date.now()) {
          return res.status(400).json({ message: 'Invalid or expired OTP' });
        }
        delete otpStore[validated.mobile];
      }

      // Check uniqueness
      const existing = await prisma.user.findFirst({
        where: {
          OR: [{ email: validated.email }, { mobile: validated.mobile }],
        },
      });

      if (existing) {
        return res.status(400).json({ message: 'Email or Mobile number already registered' });
      }

      // Generate referral code
      const uniqueReferralCode = ReferralService.generateCode(validated.name);

      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(validated.password, salt);

      // Create User with empty wallet
      const user = await prisma.user.create({
        data: {
          name: validated.name,
          email: validated.email,
          mobile: validated.mobile,
          passwordHash,
          referralCode: uniqueReferralCode,
          wallet: {
            create: {
              balance: 1000.0, // Give ₹1000 welcome balance for testing out transactions!
              cashbackBalance: 0.0,
            },
          },
        },
      });

      // Link referral if code exists
      if (validated.referralCode) {
        await ReferralService.linkReferral(user.id, validated.referralCode);
      }

      const { accessToken, refreshToken } = generateTokens(user.id);

      // Save session
      await prisma.session.create({
        data: {
          userId: user.id,
          refreshToken,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        },
      });

      // Set cookie
      res.cookie('accessToken', accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 24 * 60 * 60 * 1000,
      });

      return res.status(201).json({
        message: 'Account registered successfully',
        user: { id: user.id, name: user.name, email: user.email, mobile: user.mobile, referralCode: user.referralCode },
        accessToken,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error(error);
      return res.status(500).json({ message: 'Sign up failed. Please try again.' });
    }
  }

  /**
   * Log in an existing user.
   */
  static async login(req: Request, res: Response) {
    try {
      const schema = z.object({
        loginId: z.string().min(1, 'Email or Mobile number is required'), // can be email or mobile
        password: z.string().min(1, 'Password is required'),
      });

      const { loginId, password } = schema.parse(req.body);

      // Find user
      const user = await prisma.user.findFirst({
        where: {
          OR: [{ email: loginId }, { mobile: loginId }],
        },
      });

      if (!user) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      const { accessToken, refreshToken } = generateTokens(user.id);

      // Save/Update Session
      await prisma.session.upsert({
        where: { refreshToken },
        update: { expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
        create: {
          userId: user.id,
          refreshToken,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      });

      res.cookie('accessToken', accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 24 * 60 * 60 * 1000,
      });

      return res.status(200).json({
        message: 'Logged in successfully',
        user: { id: user.id, name: user.name, email: user.email, mobile: user.mobile, role: user.role, kycStatus: user.kycStatus, referralCode: user.referralCode },
        accessToken,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error(error);
      return res.status(500).json({ message: 'Log in failed' });
    }
  }

  /**
   * Refresh the access token.
   */
  static async refresh(req: Request, res: Response) {
    try {
      const refreshToken = req.cookies.refreshToken || req.body.refreshToken;
      if (!refreshToken) {
        return res.status(401).json({ message: 'Refresh token is missing' });
      }

      // Find session in db
      const session = await prisma.session.findUnique({
        where: { refreshToken },
      });

      if (!session || session.expiresAt < new Date()) {
        return res.status(401).json({ message: 'Session expired. Please log in again.' });
      }

      const decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET) as { userId: string };
      const { accessToken } = generateTokens(decoded.userId);

      res.cookie('accessToken', accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 24 * 60 * 60 * 1000,
      });

      return res.status(200).json({ accessToken });
    } catch (error) {
      console.error(error);
      return res.status(401).json({ message: 'Invalid refresh token' });
    }
  }

  /**
   * Log out.
   */
  static async logout(req: Request, res: Response) {
    try {
      const refreshToken = req.cookies.refreshToken || req.body.refreshToken;
      if (refreshToken) {
        await prisma.session.deleteMany({ where: { refreshToken } });
      }
      res.clearCookie('accessToken');
      res.clearCookie('refreshToken');
      return res.status(200).json({ message: 'Logged out successfully' });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Log out failed' });
    }
  }

  /**
   * Get current authenticated user details.
   */
  static async getCurrentUser(req: Request, res: Response) {
    try {
      if (!req.user) return res.status(401).json({ message: 'Not authenticated' });
      const userDetails = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: {
          id: true,
          name: true,
          email: true,
          mobile: true,
          role: true,
          kycStatus: true,
          referralCode: true,
        },
      });
      return res.status(200).json({ user: userDetails });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Failed to retrieve profile' });
    }
  }
}
