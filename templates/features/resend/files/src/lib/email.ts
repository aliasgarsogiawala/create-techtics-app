import "server-only";
import { Resend } from "resend";
import { required } from "@/lib/env";

export async function sendEmail(message: {
  to: string;
  subject: string;
  text: string;
}) {
  const resend = new Resend(
    required("RESEND_API_KEY", process.env.RESEND_API_KEY),
  );
  const { data, error } = await resend.emails.send({
    from: required("EMAIL_FROM", process.env.EMAIL_FROM),
    ...message,
  });
  if (error) throw new Error(error.message);
  return data;
}
