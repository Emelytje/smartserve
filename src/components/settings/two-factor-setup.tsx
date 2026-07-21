"use client";

import { useState, useEffect } from "react";
import { QRCodeSVG } from "qrcode.react";
import { ShieldCheck, Loader2, CheckCircle2, ShieldOff } from "lucide-react";

export function TwoFactorSetup({ initiallyEnabled }: { initiallyEnabled: boolean }) {
  const [step, setStep] = useState<"idle" | "scanning" | "done">(
    initiallyEnabled ? "done" : "idle"
  );
  const [uri, setUri] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [enabled, setEnabled] = useState(initiallyEnabled);

  useEffect(() => {
    fetch("/api/auth/2fa/status")
      .then((r) => r.json())
      .then((data) => {
        setEnabled(data.enabled);
        setStep(data.enabled ? "done" : "idle");
      });
  }, []);

  async function startSetup() {
    setLoading(true);
    setError(null);
    const res = await fetch("/api/auth/2fa/setup", { method: "POST" });
    const data = await res.json();
    setLoading(false);
    if (res.ok) {
      setUri(data.uri);
      setStep("scanning");
    } else {
      setError(data.error ?? "Kon 2FA-setup niet starten");
    }
  }

  async function confirmCode() {
    setLoading(true);
    setError(null);
    const res = await fetch("/api/auth/2fa/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    const data = await res.json();
    setLoading(false);
    if (res.ok) {
      setEnabled(true);
      setStep("done");
    } else {
      setError(data.error ?? "Ongeldige code");
    }
  }

  async function disable() {
    setLoading(true);
    await fetch("/api/auth/2fa/verify", { method: "DELETE" });
    setLoading(false);
    setEnabled(false);
    setStep("idle");
  }

  return (
    <div className="card space-y-4">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-light text-accent dark:bg-brand-800">
          {enabled ? <ShieldCheck size={18} /> : <ShieldOff size={18} />}
        </div>
        <div>
          <h3 className="text-sm font-semibold text-brand-700 dark:text-brand-100">
            Tweestapsverificatie (2FA)
          </h3>
          <p className="text-xs text-brand-400">
            {enabled ? "Ingeschakeld — je account is extra beveiligd" : "Nog niet ingeschakeld"}
          </p>
        </div>
      </div>

      {error && (
        <p className="rounded-lg bg-warning-light px-3 py-2 text-xs text-warning">{error}</p>
      )}

      {step === "idle" && (
        <button onClick={startSetup} disabled={loading} className="btn-primary">
          {loading && <Loader2 size={16} className="animate-spin" />}
          2FA activeren
        </button>
      )}

      {step === "scanning" && (
        <div className="space-y-3">
          <p className="text-sm text-brand-500">
            Scan deze QR-code met Google Authenticator, Authy of een vergelijkbare app,
            en voer daarna de 6-cijferige code in om te bevestigen.
          </p>
          <div className="flex justify-center rounded-xl bg-white p-4">
            <QRCodeSVG value={uri} size={180} />
          </div>
          <input
            className="input-field text-center tracking-widest"
            placeholder="123456"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          />
          <button onClick={confirmCode} disabled={loading || code.length !== 6} className="btn-primary w-full">
            {loading && <Loader2 size={16} className="animate-spin" />}
            Bevestigen en activeren
          </button>
        </div>
      )}

      {step === "done" && enabled && (
        <div className="space-y-3">
          <p className="flex items-center gap-2 text-sm text-success">
            <CheckCircle2 size={16} /> 2FA is actief op je account
          </p>
          <button onClick={disable} disabled={loading} className="btn-secondary">
            {loading && <Loader2 size={16} className="animate-spin" />}
            2FA uitschakelen
          </button>
        </div>
      )}
    </div>
  );
}
