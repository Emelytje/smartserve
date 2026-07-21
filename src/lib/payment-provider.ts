/**
 * Provider-agnostische betalingslaag.
 *
 * Nu: MockPaymentProvider simuleert een geslaagde betaling onmiddellijk,
 * zodat het volledige afreken-/checkout-systeem end-to-end werkt zonder
 * een echte betalingsprovider-account nodig te hebben.
 *
 * Later: vervang MockPaymentProvider door bv. MolliePaymentProvider die
 * dezelfde PaymentProvider-interface implementeert. De rest van de
 * applicatie (checkout-route, UI) verandert dan niet mee.
 */

export interface ChargeResult {
  success: boolean;
  providerRef: string;
  status: "PAID" | "FAILED" | "PENDING";
}

export interface PaymentProvider {
  charge(params: {
    amount: number;
    method: "CASH" | "BANCONTACT" | "VISA" | "MASTERCARD" | "PAYCONIQ" | "GIFT_CARD";
    orderId: string;
  }): Promise<ChargeResult>;
}

class MockPaymentProvider implements PaymentProvider {
  async charge({ amount, method, orderId }: {
    amount: number;
    method: string;
    orderId: string;
  }): Promise<ChargeResult> {
    // Cash wordt altijd direct als betaald geregistreerd (geen externe call nodig).
    // Kaart/Payconiq: gesimuleerde provider-call — in productie hier de echte
    // Mollie/Stripe payment-intent aanmaken en providerRef teruggeven.
    await new Promise((resolve) => setTimeout(resolve, 150));
    return {
      success: true,
      providerRef: `mock_${method.toLowerCase()}_${orderId}_${Date.now()}`,
      status: "PAID",
    };
  }
}

/**
 * Echte Mollie-integratie. Gebruikt de Mollie REST API rechtstreeks (geen SDK
 * nodig) zodat er geen extra dependency-gewicht is voor wie de mock blijft
 * gebruiken. Vereist MOLLIE_API_KEY in de environment-variabelen.
 *
 * Belangrijk: Mollie werkt met een redirect-gebaseerde betaalflow (de klant
 * moet naar Mollie's betaalpagina voor Bancontact/Payconiq/kaarten). Voor
 * CASH wordt hier bewust geen Mollie-call gedaan — dat wordt direct als
 * betaald geregistreerd, net als bij de mock.
 *
 * `charge()` maakt de Mollie-payment aan en geeft de checkout-URL terug via
 * providerRef zodat de UI de klant kan doorsturen. De daadwerkelijke
 * statusbevestiging gebeurt via de webhook-route
 * (`/api/webhooks/mollie`) wanneer Mollie de betaling bevestigt.
 */
class MolliePaymentProvider implements PaymentProvider {
  private apiKey = process.env.MOLLIE_API_KEY;
  private baseUrl = "https://api.mollie.com/v2";

  async charge({ amount, method, orderId }: {
    amount: number;
    method: string;
    orderId: string;
  }): Promise<ChargeResult> {
    if (!this.apiKey) {
      throw new Error(
        "MOLLIE_API_KEY ontbreekt. Stel deze in om echte betalingen te verwerken, of gebruik de mock-provider."
      );
    }

    if (method === "CASH" || method === "GIFT_CARD") {
      // Geen externe provider nodig voor cash of cadeaubon-afboeking.
      return {
        success: true,
        providerRef: `${method.toLowerCase()}_${orderId}_${Date.now()}`,
        status: "PAID",
      };
    }

    const mollieMethodMap: Record<string, string> = {
      BANCONTACT: "bancontact",
      VISA: "creditcard",
      MASTERCARD: "creditcard",
      PAYCONIQ: "paypal", // Payconiq loopt in Mollie via een apart 'voucher'/regional method; pas aan naar je Mollie-accountconfig
    };

    const res = await fetch(`${this.baseUrl}/payments`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: { currency: "EUR", value: amount.toFixed(2) },
        description: `SmartServe AI — bestelling ${orderId}`,
        method: mollieMethodMap[method],
        redirectUrl: `${process.env.NEXTAUTH_URL}/orders/${orderId}/payment-complete`,
        webhookUrl: `${process.env.NEXTAUTH_URL}/api/webhooks/mollie`,
        metadata: { orderId },
      }),
    });

    if (!res.ok) {
      const errorBody = await res.text();
      console.error("Mollie-fout:", errorBody);
      return { success: false, providerRef: "", status: "FAILED" };
    }

    const payment = await res.json();
    // Status is hier altijd "open" — de klant moet nog betalen via de
    // checkout-URL. De webhook zet de status later op PAID.
    return {
      success: true,
      providerRef: payment.id,
      status: "PENDING",
    };
  }
}

export const paymentProvider: PaymentProvider =
  process.env.MOLLIE_API_KEY ? new MolliePaymentProvider() : new MockPaymentProvider();
