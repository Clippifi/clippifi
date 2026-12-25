import type { Metadata } from "next";
import { FrontDoor } from "@/components/front-door";
import { LoginForm } from "@/components/login-form";
import { PRIVATE_BETA } from "@/server/access";

export const metadata: Metadata = {
  title: "Sign in — Clippifi",
};

// Static so it opens instantly; LoginForm sends signed-in visitors to the app.
export default function LoginPage() {
  return (
    <FrontDoor>
      {/* Google shows only once its keys are configured. */}
      <LoginForm googleEnabled={Boolean(process.env.GOOGLE_CLIENT_ID?.trim())} privateBeta={PRIVATE_BETA} />
    </FrontDoor>
  );
}
