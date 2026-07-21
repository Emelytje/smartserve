"use client";

import { useState } from "react";
import clsx from "clsx";
import { Banknote, CreditCard, Smartphone, Gift, Loader2, CheckCircle2 } from "lucide-react";

type Method = "CASH" | "BANCONTACT" | "VISA" | "MASTERCARD" | "PAYCONIQ" | "GIFT_CARD";

const METHODS: { value: Method; label: string; icon: any }[] = [
  { value: "CASH", label: "Cash", icon: Banknote },
  { value: "BANCONTACT", label: "Bancontact", icon: Smartphone },
  { value: "VISA", label: "Visa", icon: CreditCard },
  { value: "MASTERCARD", label: "Mastercard", icon: CreditCard },
  { value: "PAYCONIQ", label: "Payconiq", icon: Smartphone },
  { value: "GIFT_CARD", label: "Cadeaubon", icon: Gift },
];

export function CheckoutPanel({
  restaurantId,
  orderId,
  orderTotal,
}: {
  restaurantId: string;
  orderId: string;
  orderTotal: number;
}) {
  const [splitType, setSplitType] = useState<"NONE" | "BY_PERSON">("NONE");
  const [splitCount, setSplitCount] = useState(1);
  const [method, setMethod] = useState<Method>("CASH");
  const [tip, setTip] = useState(0);
  const [discountCode, setDiscountCode] = useState("");
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<{ fullyPaid: boolean; outstandingBalance: number } | null>(null);

  const amountToPay =
    splitType === "BY_PERSON" ? orderTotal / splitCount : orderTotal;

  async function pay() {
    setProcessing(true);
    const res = await fetch(
      `/api/restaurants/${restaurantId}/orders/${orderId}/checkout`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payments: [{ method, amount: Number(amountToPay.toFixed(2)), tipAmount: tip }],
          splitType,
          discountCode: discountCode || undefined,
        }),
      }
    );
    const data = await res.json();
    setProcessing(false);
    if (res.ok) setResult(data);
  }

  if (result?.fullyPaid) {
    return (
      <div className="card flex flex-col items-center gap-3 py-10 text-center">
        <CheckCircle2 className="text-success" size={40} />
        <p className="text-lg font-semibold text-brand-800 dark:text-white">Betaling voltooid</p>
        <p className="text-sm text-brand-400">De tafel is automatisch vrijgegeven.</p>
      </div>
    );
  }

  return (
    <div className="card space-y-5">
      <div>
        <h3 className="mb-2 text-sm font-semibold text-brand-700 dark:text-brand-100">
          Rekening splitsen
        </h3>
        <div className="flex gap-2">
          <button
            onClick={() => setSplitType("NONE")}
            className={clsx("btn-secondary flex-1", splitType === "NONE" && "!bg-brand !text-white")}
          >
            Volledig bedrag
          </button>
          <button
            onClick={() => setSplitType("BY_PERSON")}
            className={clsx("btn-secondary flex-1", splitType === "BY_PERSON" && "!bg-brand !text-white")}
          >
            Per persoon
          </button>
        </div>
        {splitType === "BY_PERSON" && (
          <div className="mt-3 flex items-center gap-2">
            <span className="text-sm text-brand-500">Aantal personen:</span>
            <input
              type="number"
              min={1}
              value={splitCount}
              onChange={(e) => setSplitCount(Math.max(1, Number(e.target.value)))}
              className="input-field w-20"
            />
          </div>
        )}
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-brand-700 dark:text-brand-100">Betaalmethode</h3>
        <div className="grid grid-cols-3 gap-2">
          {METHODS.map((m) => (
            <button
              key={m.value}
              onClick={() => setMethod(m.value)}
              className={clsx(
                "flex flex-col items-center gap-1 rounded-xl border p-3 text-xs font-medium transition",
                method === m.value
                  ? "border-brand bg-brand-50 text-brand-800 dark:bg-brand-800 dark:text-white"
                  : "border-brand-100 text-brand-500 dark:border-brand-700"
              )}
            >
              <m.icon size={18} />
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-brand-700 dark:text-brand-100">Fooi</h3>
        <div className="flex gap-2">
          {[0, 1, 2, 5].map((amount) => (
            <button
              key={amount}
              onClick={() => setTip(amount)}
              className={clsx(
                "flex-1 rounded-xl border py-2 text-sm font-medium",
                tip === amount
                  ? "border-brand bg-brand-50 text-brand-800 dark:bg-brand-800 dark:text-white"
                  : "border-brand-100 text-brand-500 dark:border-brand-700"
              )}
            >
              {amount === 0 ? "Geen" : `€${amount}`}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-brand-700 dark:text-brand-100">Actiecode</h3>
        <input
          className="input-field"
          placeholder="Kortingscode (optioneel)"
          value={discountCode}
          onChange={(e) => setDiscountCode(e.target.value)}
        />
      </div>

      <div className="border-t border-brand-100 pt-4 dark:border-brand-800">
        <div className="mb-4 flex justify-between text-base font-semibold text-brand-800 dark:text-white">
          <span>Te betalen{splitType === "BY_PERSON" && ` (1/${splitCount})`}</span>
          <span>€{(amountToPay + tip).toFixed(2)}</span>
        </div>
        <button onClick={pay} disabled={processing} className="btn-success w-full">
          {processing && <Loader2 size={16} className="animate-spin" />}
          Betaling bevestigen
        </button>
      </div>
    </div>
  );
}
