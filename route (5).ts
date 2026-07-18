import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { EMPTY_TEMPLATE_LAYERS } from "@/types";

function slugify(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q");
  const publishedOnly = searchParams.get("all") !== "1";

  const events = await prisma.event.findMany({
    where: {
      ...(publishedOnly ? { isPublished: true } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { venue: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { date: "asc" },
  });

  return NextResponse.json({ events });
}

const createEventSchema = z.object({
  name: z.string().min(2),
  description: z.string().min(1),
  venue: z.string().min(1),
  date: z.string(),
  time: z.string(),
  bannerUrl: z.string().url().optional(),
  ticketPrice: z.number().positive(),
  totalSeats: z.number().int().positive(),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = createEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const baseSlug = slugify(data.name);
  let slug = baseSlug;
  let n = 1;
  while (await prisma.event.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${++n}`;
  }

  const event = await prisma.event.create({
    data: {
      slug,
      name: data.name,
      description: data.description,
      venue: data.venue,
      date: new Date(data.date),
      time: data.time,
      bannerUrl: data.bannerUrl,
      ticketPrice: data.ticketPrice,
      totalSeats: data.totalSeats,
      availableSeats: data.totalSeats,
      template: {
        create: {
          width: 1000,
          height: 400,
          layersJson: EMPTY_TEMPLATE_LAYERS,
        },
      },
    },
    include: { template: true },
  });

  return NextResponse.json({ event }, { status: 201 });
}
