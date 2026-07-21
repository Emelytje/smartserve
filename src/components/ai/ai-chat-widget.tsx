"use client";

import { useState } from "react";
import { Sparkles, X, Send, Loader2 } from "lucide-react";
import clsx from "clsx";

type Message = { role: "user" | "assistant"; content: string };

export function AiChatWidget({ restaurantId }: { restaurantId: string }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Hoi! Ik ben je SmartServe AI-assistent. Vraag me gerust naar je omzet, drukte of voorraad.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function send() {
    if (!input.trim()) return;
    const userMessage = input;
    setMessages((m) => [...m, { role: "user", content: userMessage }]);
    setInput("");
    setLoading(true);

    const res = await fetch(`/api/restaurants/${restaurantId}/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: userMessage }),
    });
    const data = await res.json();
    setLoading(false);

    setMessages((m) => [
      ...m,
      {
        role: "assistant",
        content: res.ok
          ? data.answer
          : data.error ?? "Er ging iets mis. Probeer het later opnieuw.",
      },
    ]);
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={clsx(
          "fixed bottom-6 right-6 flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-card-hover transition hover:bg-brand-600",
          open && "hidden"
        )}
      >
        <Sparkles size={22} />
      </button>

      {open && (
        <div className="fixed bottom-6 right-6 flex h-[28rem] w-80 flex-col overflow-hidden rounded-2xl border border-brand-100 bg-white shadow-card-hover dark:border-brand-800 dark:bg-surface-darkSubtle">
          <div className="flex items-center justify-between border-b border-brand-100 bg-brand px-4 py-3 dark:border-brand-800">
            <span className="flex items-center gap-2 text-sm font-medium text-white">
              <Sparkles size={15} /> AI-assistent
            </span>
            <button onClick={() => setOpen(false)} className="text-white/80 hover:text-white">
              <X size={16} />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.map((m, i) => (
              <div
                key={i}
                className={clsx(
                  "max-w-[85%] rounded-xl px-3 py-2 text-sm",
                  m.role === "user"
                    ? "ml-auto bg-brand text-white"
                    : "bg-brand-50 text-brand-700 dark:bg-brand-800 dark:text-brand-100"
                )}
              >
                {m.content}
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-brand-300">
                <Loader2 size={14} className="animate-spin" /> Aan het nadenken...
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 border-t border-brand-100 p-3 dark:border-brand-800">
            <input
              className="input-field flex-1"
              placeholder="Stel een vraag..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
            />
            <button onClick={send} className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white">
              <Send size={15} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
