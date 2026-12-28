import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { Providers } from "@/components/auth/Providers";
import { LoginForm } from "@/components/auth/LoginForm";

export default async function LoginPage() {
  const session = await auth();
  if (session?.user?.id) redirect("/dashboard");

  return (
    <Providers>
      <LoginForm
        guestEnabled={process.env.ENABLE_GUEST_LOGIN === "true"}
        githubEnabled={Boolean(
          process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET
        )}
        devLoginEnabled={
          process.env.NODE_ENV !== "production" &&
          (process.env.ENABLE_DEV_LOGIN === "true" ||
            !process.env.GITHUB_CLIENT_ID)
        }
      />
    </Providers>
  );
}
