import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";

export async function maintainerSession() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { accessToken: true, githubId: true },
  });
  if (!user?.accessToken || user.githubId.startsWith("dev:")) return null;
  return {
    user: session.user,
    accessToken: user.accessToken,
    canManageApp: user.githubId === process.env.GITHUB_APP_ADMIN_ID,
  };
}
