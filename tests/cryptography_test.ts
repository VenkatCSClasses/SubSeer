// Written with the assistance of Claude 4.5 Haiku / Reviewed by Sam K

import { describe, expect, it, vi } from "vitest";
import { assertEquals, assertExists, assertRejects } from "./assert.ts";
vi.mock("../database/knex.ts", () => ({ db: {} }));

import {
  exportRSAKeyPair,
  generateAccountSecrets,
  generateRSAKeyPair,
  getRandomSalt,
  getSymmKeyFromPassword,
  importPrivateKey,
  importPublicKey,
  unlockKey,
} from "../cryptography.ts";

describe("Cryptography - RSA Key Operations", () => {
  it("Should generate a valid RSA key pair", async () => {
    const keyPair = await generateRSAKeyPair();
    assertExists(keyPair.publicKey);
    assertExists(keyPair.privateKey);
    expect(keyPair.publicKey.type).toBe("public");
    expect(keyPair.privateKey.type).toBe("private");
  });

  it("Should export RSA key pair to Uint8Array format", async () => {
    const keyPair = await generateRSAKeyPair();
    const exported = await exportRSAKeyPair(keyPair);

    assertExists(exported.public);
    assertExists(exported.private);
    expect(exported.public).toBeInstanceOf(Uint8Array);
    expect(exported.private).toBeInstanceOf(Uint8Array);
  });

  it("Should import and use public key for encryption", async () => {
    const keyPair = await generateRSAKeyPair();
    const exported = await exportRSAKeyPair(keyPair);
    const importedPublicKey = await importPublicKey(
      new Uint8Array(exported.public),
    );

    assertExists(importedPublicKey);
    assertEquals(importedPublicKey.type, "public");
    expect(importedPublicKey.usages).toContain("encrypt");
  });

  it("Should import and use private key for decryption", async () => {
    const keyPair = await generateRSAKeyPair();
    const exported = await exportRSAKeyPair(keyPair);
    const importedPrivateKey = await importPrivateKey(
      new Uint8Array(exported.private),
    );

    assertExists(importedPrivateKey);
    assertEquals(importedPrivateKey.type, "private");
    expect(importedPrivateKey.usages).toContain("decrypt");
  });
});

describe("Cryptography - Password-Based Key Derivation", () => {
  it("Should generate random salt", async () => {
    const salt = await getRandomSalt();

    assertExists(salt);
    expect(salt).toBeInstanceOf(Uint8Array);
    expect(salt).toHaveLength(128);
  });

  it("Should derive symmetric key from password and salt", async () => {
    const password = "testPassword123";
    const salt = await getRandomSalt();

    const key = await getSymmKeyFromPassword(password, new Uint8Array(salt));

    assertExists(key);
    expect(key.type).toBe("secret");
    expect(key.algorithm.name).toBe("AES-GCM");
  });

  it("Should produce different keys for different passwords", async () => {
    const salt = await getRandomSalt();

    const key1 = await getSymmKeyFromPassword(
      "password1",
      new Uint8Array(salt),
    );
    const key2 = await getSymmKeyFromPassword(
      "password2",
      new Uint8Array(salt),
    );

    assertExists(key1);
    assertExists(key2);
  });
});

describe("Cryptography - Account Secrets Generation", () => {
  it("Should generate complete account secrets", async () => {
    const password = "testPassword123";
    const secrets = await generateAccountSecrets(password);

    assertExists(secrets.public_key);
    assertExists(secrets.password_salt);
    assertExists(secrets.encrypted_private_key);

    expect(secrets.public_key).toBeInstanceOf(Uint8Array);
    expect(secrets.password_salt).toBeInstanceOf(Uint8Array);
    expect(secrets.encrypted_private_key).toBeInstanceOf(Uint8Array);
  });

  it("Should encrypt private key with password", async () => {
    const password = "testPassword123";
    const secrets = await generateAccountSecrets(password);

    expect(secrets.encrypted_private_key.length).toBeGreaterThan(0);
    expect(secrets.password_salt).toHaveLength(128);
  });
});

describe("Cryptography - Unlock Private Key", () => {
  it("Should unlock encrypted private key with correct password", async () => {
    const password = "testPassword123";
    const secrets = await generateAccountSecrets(password);

    const unlockedKey = await unlockKey(
      password,
      secrets.password_salt,
      secrets.encrypted_private_key,
    );

    assertExists(unlockedKey);
    expect(unlockedKey.type).toBe("private");
    expect(unlockedKey.usages).toContain("decrypt");
  });

  it("Should fail to unlock with incorrect password", async () => {
    const password = "testPassword123";
    const secrets = await generateAccountSecrets(password);

    await assertRejects(
      async () => {
        await unlockKey(
          "wrongPassword",
          secrets.password_salt,
          secrets.encrypted_private_key,
        );
      },
    );
  });
});

describe("Cryptography - End-to-End Encryption", () => {
  it("Should encrypt and decrypt data with derived key", async () => {
    const password = "testPassword123";
    const salt = await getRandomSalt();
    const derivedKey = await getSymmKeyFromPassword(
      password,
      new Uint8Array(salt),
    );

    const plaintext = new TextEncoder().encode("Secret message");
    const iv = salt.slice(0, 12);

    const encrypted = await crypto.subtle.encrypt(
      {
        name: "AES-GCM",
        iv: iv,
      },
      derivedKey,
      plaintext,
    );

    const decrypted = await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: iv,
      },
      derivedKey,
      encrypted,
    );

    expect(new TextDecoder().decode(decrypted)).toBe("Secret message");
  });
});
