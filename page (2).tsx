"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);

    if (res?.error) {
      setError(
        res.error === "EMAIL_NOT_VERIFIED"
          ? "Please verify your email before logging in."
          : "Invalid email or password."
      );
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="max-w-md mx-auto px-6 py-24">
      <h1 className="font-display font-bold text-2xl text-paper mb-1">Welcome back</h1>
      <p className="text-paper/50 text-sm mb-8">Log in to view and download your tickets.</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          required
          type="email"
          placeholder="Email address"
          className="input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          required
          type="password"
          placeholder="Password"
          className="input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <p className="text-crimson text-sm">{error}</p>}
        <button
          disabled={loading}
          className="w-full bg-marigold-500 hover:bg-marigold-400 disabled:opacity-50 text-ink-900 font-semibold py-3 rounded-stub transition-colors"
        >
          {loading ? "Logging in…" : "Log in"}
        </button>
      </form>

      <p className="mt-6 text-sm text-paper/50">
        No account yet?{" "}
        <Link href="/register" className="text-marigold-400 hover:underline">
          Sign up
        </Link>
      </p>

      <style jsx global>{`
        .input {
          width: 100%;
          background: #12161f;
          border: 1px solid #242b3a;
          border-radius: 0.5rem;
          padding: 0.65rem 0.85rem;
          color: #f5f3ee;
        }
        .input:focus {
          outline: 2px solid #f2b705;
          outline-offset: 1px;
        }
      `}</style>
    </div>
  );
}
