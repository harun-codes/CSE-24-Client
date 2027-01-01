export async function vault(
  email,
  pass,
  create = false
) {
  const db = await caches.open(
    "sm-books-1"
  );

  const enc = new TextEncoder();

  const id = await crypto.subtle.digest(
    "SHA-256",

    enc.encode(
      email.trim().toLowerCase()
    )
  );

  const root =
    "/_sm/" +
    Array.from(
      new Uint8Array(id)
    ).join("-") +
    "/";

  const meta = root + "key";

  const old = await db.match(meta);

  if (!old && !create) {
    throw Error("No library");
  }

  const salt = old
    ? new Uint8Array(
        await old.arrayBuffer()
      )
    : crypto.getRandomValues(
        new Uint8Array(16)
      );

  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(pass),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  const aes = await crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations: 600000,
      hash: "SHA-256",
    },

    key,

    {
      name: "AES-GCM",
      length: 256,
    },

    false,

    ["encrypt", "decrypt"]
  );

  async function seal(name, data) {
    const iv = crypto.getRandomValues(
      new Uint8Array(12)
    );

    const body = await crypto.subtle.encrypt(
      {
        name: "AES-GCM",
        iv,
        additionalData: enc.encode(name),
      },

      aes,

      data
    );

    return new Blob([iv, body]);
  }

  async function open(name, blob) {
    const bytes = new Uint8Array(
      await blob.arrayBuffer()
    );

    return crypto.subtle.decrypt(
      {
        name: "AES-GCM",

        iv: bytes.slice(0, 12),

        additionalData: enc.encode(name),
      },

      aes,

      bytes.slice(12)
    );
  }

  if (!old) {
    await db.put(
      meta,
      new Response(salt)
    );

    try {
      await db.put(
        root + "check",

        new Response(
          await seal(root, salt)
        )
      );
    } catch (error) {
      await db.delete(meta);
      throw error;
    }
  }

  await open(
    root,
    await db.match(root + "check")
  );

  return {
    db,
    root,
    seal,
    open,
  };
}