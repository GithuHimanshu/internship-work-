import type { Metadata } from "next";
import AuthForm from "@/components/auth/AuthForm";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Request password reset instructions for your Forme member account.",
};

export default function ForgotPasswordPage() {
  return <AuthForm mode="forgot-password" />;
}
