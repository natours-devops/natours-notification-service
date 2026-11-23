const {
  SecretsManagerClient,
  GetSecretValueCommand,
} = require("@aws-sdk/client-secrets-manager");

async function loadSecrets() {
  if (process.env.NODE_ENV !== "production") return;

  const secretId = process.env.AWS_SECRET_ID?.trim();
  if (!secretId) throw new Error("AWS_SECRET_ID is required");

  const client = new SecretsManagerClient({
    region: process.env.AWS_REGION || "us-east-1",
  });

  try {
    const { SecretString } = await client.send(
      new GetSecretValueCommand({ SecretId: secretId }),
    );
    const secrets = JSON.parse(SecretString);

    if (!secrets || typeof secrets !== "object" || Array.isArray(secrets)) {
      throw new Error("Invalid secret format");
    }

    const keys = ["GMAIL_USER", "GMAIL_PASSWORD"];
    for (const key of keys) {
      if (typeof secrets[key] !== "string" || !secrets[key].trim()) {
        throw new Error(`Missing or invalid secret field: ${key}`);
      }
    }

    // Ignore other services' fields in the shared secret.
    process.env.GMAIL_USER = secrets.GMAIL_USER;
    process.env.GMAIL_PASSWORD = secrets.GMAIL_PASSWORD;
  } catch (error) {
    throw new Error("Unable to load notification secrets", { cause: error });
  } finally {
    client.destroy();
  }
}

module.exports = { loadSecrets };
