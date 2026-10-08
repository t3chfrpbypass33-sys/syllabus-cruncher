import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Inscription — Syllabus Cruncher" };

export default function SignupPage() {
  return <AuthForm mode="signup" />;
}