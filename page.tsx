import { prisma } from "@/lib/prisma";
import { EventCard } from "@/components/EventCard";

export default async function HomePage() {
  const events = await prisma.event.findMany({
    where: { isPublished: true, date: { gte: new Date() } },
    orderBy: { date: "asc" },
    take: 9,
  });

  return (
    <div>
      <section className="bg-spotlight border-b border-ink-600">
        <div className="max-w-6xl mx-auto px-6 py-24 text-center">
          <p className="font-mono text-marigold-500 text-sm tracking-widest uppercase mb-4">
            Doors open soon
          </p>
          <h1 className="font-display font-bold text-4xl sm:text-5xl text-paper max-w-2xl mx-auto leading-tight">
            Tickets for the moments worth showing up for.
          </h1>
          <p className="mt-5 text-paper/60 max-w-xl mx-auto">
            Verified events, QR-secured tickets, and payment with bKash, Nagad or Rocket —
            no third row seller, no doubt at the gate.
          </p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6 py-16">
        <h2 className="font-display font-bold text-2xl text-paper mb-8">Upcoming events</h2>
        {events.length === 0 ? (
          <p className="text-paper/50">No events are on sale right now. Check back soon.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((event) => (
              <EventCard
                key={event.id}
                slug={event.slug}
                name={event.name}
                venue={event.venue}
                date={event.date}
                bannerUrl={event.bannerUrl}
                ticketPrice={event.ticketPrice.toString()}
                availableSeats={event.availableSeats}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
