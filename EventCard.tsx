import Link from "next/link";
import Image from "next/image";
import { format } from "date-fns";
import { MapPin, Calendar } from "lucide-react";
import { formatMoney } from "@/lib/utils";

interface EventCardProps {
  slug: string;
  name: string;
  venue: string;
  date: Date | string;
  bannerUrl?: string | null;
  ticketPrice: number | string;
  availableSeats: number;
}

export function EventCard({ slug, name, venue, date, bannerUrl, ticketPrice, availableSeats }: EventCardProps) {
  const soldOut = availableSeats <= 0;

  return (
    <Link
      href={`/events/${slug}`}
      className="ticket-stub group block bg-ink-800 border border-ink-600 overflow-hidden hover:border-marigold-500/50 transition-colors"
    >
      <div className="relative h-40 w-full bg-ink-700">
        {bannerUrl ? (
          <Image src={bannerUrl} alt={name} fill className="object-cover" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-ink-700 to-ink-900" />
        )}
        {soldOut && (
          <span className="absolute top-3 right-3 bg-crimson text-paper text-xs font-semibold px-2 py-1 rounded">
            Sold out
          </span>
        )}
      </div>
      <div className="p-5">
        <h3 className="font-display font-bold text-lg text-paper group-hover:text-marigold-400 transition-colors">
          {name}
        </h3>
        <div className="mt-2 space-y-1 text-sm text-paper/60">
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5" />
            {format(new Date(date), "d MMM yyyy")}
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5" />
            {venue}
          </div>
        </div>
        <div className="mt-4 font-mono text-marigold-500 font-semibold">
          {formatMoney(ticketPrice)}
        </div>
      </div>
    </Link>
  );
}
