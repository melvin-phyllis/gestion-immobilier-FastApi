import emailjs from "@emailjs/browser";

const SERVICE_ID = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
const TEMPLATE_ID = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID;
const MESSAGES_TEMPLATE_ID = process.env.NEXT_PUBLIC_EMAILJS_MESSAGES_TEMPLATE_ID;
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

export type CustomEmailPayload = {
  toEmail: string;
  toName: string;
  subject: string;
  body: string;
  propertyName?: string;
  amountDue?: string;
  dueDate?: string;
  dashboardLink?: string;
  logoUrl?: string;
  tenantEmail?: string;
};

export const sendCustomEmail = async ({
  toEmail,
  toName,
  subject,
  body,
  propertyName,
  amountDue,
  dueDate,
  dashboardLink,
  logoUrl,
  tenantEmail,
}: CustomEmailPayload) => {
  if (!SERVICE_ID || !MESSAGES_TEMPLATE_ID || !PUBLIC_KEY) {
    throw new Error("Configuration EmailJS manquante pour l'envoi de messages.");
  }

  await emailjs.send(
    SERVICE_ID,
    MESSAGES_TEMPLATE_ID,
    {
      to_email: toEmail,
      to_name: toName,
      email_subject: subject,
      message_body: body,
      property_name: propertyName ?? "",
      amount_due: amountDue ?? "",
      due_date: dueDate ?? "",
      dashboard_link: dashboardLink ?? "",
      logo_url: logoUrl ?? "",
      tenant_name: toName,
      tenant_email: tenantEmail ?? toEmail,
    },
    { publicKey: PUBLIC_KEY },
  );
};
