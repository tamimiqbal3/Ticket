"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

export default function VerifyEmailPage() {
  const params = useSearchParams();
  const token = params.get("token");
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Missing verification token.");
      return;
    }
    fetch(`/api/auth/verify?token=${token}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setStatus("success");
        setMessage(data.message);
      })
      .catch((err) => {
        setStatus("error");
        setMessage(err.message ?? "Verification failed.");
      });
  }, [token]);

  return (
    <div className="max-w-md mx-auto px-6 py-24 text-center">
      <h1 className="font-display font-bold text-2xl text-paper mb-3">
        {status === "loading" ? "Verifying your email…" : status === "success" ? "Email verified" : "Verification failed"}
      </h1>
      <p className="text-paper/60">{message}</p>
      {status === "success" && (
        <Link href="/login" className="inline-block mt-6 bg-marigold-500 hover:bg-marigold-400 text-ink-900 font-semibold px-5 py-2.5 rounded-stub transition-colors">
          Log in
        </Link>
      )}
    </div>
  );
}
