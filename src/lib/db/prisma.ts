import { PrismaClient } from "@prisma/client";
import { PrismaD1 } from "@prisma/adapter-d1";
import { getCloudflareContext } from "@opennextjs/cloudflare";

const globalForPrisma = globalThis as typeof globalThis & { prisma?: PrismaClient };

function createClient() {
  if (process.env.NEXT_PUBLIC_DATABASE === "d1") {
    const { env } = getCloudflareContext();
    const { DB } = env as { DB: ConstructorParameters<typeof PrismaD1>[0] };
    return new PrismaClient({ adapter: new PrismaD1(DB) });
  }
  return new PrismaClient();
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_, property) {
    const client = (globalForPrisma.prisma ??= createClient());
    return Reflect.get(client, property, client);
  },
});
