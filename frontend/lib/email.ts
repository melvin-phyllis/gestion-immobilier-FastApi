import emailjs from "@emailjs/browser";

const SERVICE_ID = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
const TEMPLATE_ID = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID;
const PUBLIC_KEY = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;

export type PaymentEmailPayload = {
  toEmail: string;
  toName: string;
  propertyName?: string;
  amount: string;
  dueDate: string;
  paymentUrl: string;
};

export const sendPaymentEmail = async (payload: PaymentEmailPayload) => {
  if (!SERVICE_ID || !TEMPLATE_ID || !PUBLIC_KEY) {
    throw new Error("Configuration EmailJS manquante.");
  }

  await emailjs.send(
    SERVICE_ID,
    TEMPLATE_ID,
    {
      to_email: payload.toEmail,
      to_name: payload.toName,
      property_name: payload.propertyName ?? "votre logement",
      amount: payload.amount,
      due_date: payload.dueDate,
      payment_url: payload.paymentUrl,
    },
    {
      publicKey: PUBLIC_KEY,
    },
  );
};
