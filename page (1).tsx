"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: "",
    dateOfBirth: "",
    phone: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error ?? "Something went wrong. Please try again.");
      return;
    }
    setSuccess(true);
    setTimeout(() => router.push("/login"), 3000);
  }

  if (success) {
    return (
      <div className="max-w-md mx-auto px-6 py-24 text-center">
        <h1 className="font-display font-bold text-2xl text-paper mb-3">Check your email</h1>
        <p className="text-paper/60">
          We&apos;ve sent a verification link to <strong>{form.email}</strong>. Verify your
          email to activate your account. Redirecting you to log in…
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-6 py-16">
      <h1 className="font-display font-bold text-2xl text-paper mb-1">Create your account</h1>
      <p className="text-paper/50 text-sm mb-8">Join PitKatel to start buying tickets.</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Full name">
          <input
            required
            className="input"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          />
        </Field>
        <Field label="Date of birth">
          <input
            required
            type="date"
            className="input"
            value={form.dateOfBirth}
            onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
          />
        </Field>
        <Field label="Phone number">
          <input
            required
            type="tel"
            placeholder="01XXXXXXXXX"
            className="input"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </Field>
        <Field label="Email address">
          <input
            required
            type="email"
            className="input"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </Field>
        <Field label="Password">
          <input
            required
            type="password"
            minLength={8}
            className="input"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </Field>

        {error && <p className="text-crimson text-sm">{error}</p>}

        <button
          disabled={loading}
          className="w-full bg-marigold-500 hover:bg-marigold-400 disabled:opacity-50 text-ink-900 font-semibold py-3 rounded-stub transition-colors"
        >
          {loading ? "Creating account…" : "Create account"}
        </button>
      </form>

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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm text-paper/70 mb-1.5">{label}</span>
      {children}
    </label>
  );
}
