import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import {
  appInstallUrl,
  createAppJwt,
  githubAppConfigured,
  githubAppCredentials,
  parseInstallationId,
} from "./github-app";

assert.equal(githubAppCredentials({}), false);
assert.equal(
  githubAppCredentials({
    GITHUB_APP_ID: "1",
    GITHUB_APP_PRIVATE_KEY: "x",
  }),
  true,
);
assert.equal(
  githubAppConfigured({
    GITHUB_APP_ID: "1",
    GITHUB_APP_PRIVATE_KEY: "x",
  }),
  false,
);
assert.equal(
  githubAppConfigured(
    {
      GITHUB_APP_ID: "1",
      GITHUB_APP_PRIVATE_KEY: "x",
    },
    "99",
  ),
  true,
);

assert.equal(parseInstallationId("123"), "123");
assert.equal(parseInstallationId("nope"), null);
assert.equal(
  appInstallUrl("oss-x"),
  "https://github.com/apps/oss-x/installations/new",
);

const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const pem = privateKey.export({ type: "pkcs1", format: "pem" }).toString();
const jwt = createAppJwt("12345", pem, 1_700_000_000);
const parts = jwt.split(".");
assert.equal(parts.length, 3);
const payload = JSON.parse(
  Buffer.from(parts[1]!, "base64url").toString("utf8"),
) as { iss: string; iat: number; exp: number };
assert.equal(payload.iss, "12345");
assert.equal(payload.iat, 1_700_000_000 - 60);
assert.equal(payload.exp, 1_700_000_000 + 600);

console.log("github-app ok");
