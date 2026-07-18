import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { nanoid } from "nanoid";
import { prisma } from "@/lib/prisma";
import { sendVerificationEmail } from "@/lib/email";

const registerSchema = z.object({
  fullName: z.string().min(2).max(120),
  dateOfBirth: z.string().refine((v) => !isNaN(Date.parse(v)), "Invalid date"),
  phone: z.string().min(6).max(20),
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = registerSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { fullName, dateOfBirth, phone, email, password } = parsed.data;

  const existing = await prisma.user.findFirst({
    where: { OR: [{ email }, { phone }] },
  });
  if (existing) {
    return NextResponse.json(
      { error: "An account with this email or phone already exists." },
      { status: 409 }
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: {
      fullName,
      dateOfBirth: new Date(dateOfBirth),
      phone,
      email,
      passwordHash,
    },
  });

  const token = nanoid(48);
  await prisma.verificationToken.create({
    data: {
      token,
      userId: user.id,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  });

  const verifyUrl = `${process.env.APP_URL}/verify-email?token=${token}`;
  await sendVerificationEmail(email, fullName, verifyUrl);

  return NextResponse.json(
    { message: "Account created. Check your email to verify your account." },
    { status: 201 }
  );
}
