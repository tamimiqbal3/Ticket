import Link from "next/link";
import { auth, signOut } from "@/lib/auth";
import { Ticket } from "lucide-react";

export async function Navbar() {
  const session = await auth();

  return (
    <header className="border-b border-ink-600 bg-ink-900/95 backdrop-blur sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-display font-bold text-lg tracking-tight text-paper">
          <Ticket className="w-5 h-5 text-marigold-500" strokeWidth={2.5} />
          PitKatel
        </Link>

        <nav className="hidden md:flex items-center gap-8 text-sm text-paper/70">
          <Link href="/events" className="hover:text-marigold-400 transition-colors">Browse events</Link>
          {session && (
            <Link href="/dashboard" className="hover:text-marigold-400 transition-colors">My tickets</Link>
          )}
          {session?.user.role === "ADMIN" && (
            <Link href="/admin" className="hover:text-marigold-400 transition-colors">Admin</Link>
          )}
        </nav>

        <div className="flex items-center gap-3">
          {session ? (
            <form
              action={async () => {
                "use server";
                await signOut();
              }}
            >
              <button className="text-sm text-paper/70 hover:text-paper transition-colors">
                Sign out
              </button>
            </form>
          ) : (
            <>
              <Link href="/login" className="text-sm text-paper/70 hover:text-paper transition-colors">
                Log in
              </Link>
              <Link
                href="/register"
                className="text-sm font-semibold bg-marigold-500 text-ink-900 px-4 py-2 rounded-stub hover:bg-marigold-400 transition-colors"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
