import { readFileSync, writeFileSync } from "node:fs";

const schema = readFileSync("prisma/schema.prisma", "utf8")
  .replace('provider = "prisma-client-js"', 'provider = "prisma-client-js"\n  engineType = "client"')
  .replace('provider = "postgresql"', 'provider = "sqlite"')
  .replace('env("DATABASE_URL")', '"file:./local.db"')
  .replaceAll(/String\[\]\s+@default\(\[\]\)/g, 'Json @default("[]")');

writeFileSync("prisma/d1.prisma", schema);
