import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import bcrypt from "bcryptjs";
import Database from "better-sqlite3";
import { fileURLToPath } from "node:url";
import {
  getContent,
  initializeContentStore,
  isContentCollection,
  listContent,
  saveContent,
} from "./content-store.js";

test("initializes all reference datasets and preserves edits when initialized again", () => {
  const db = new Database(":memory:");
  initializeContentStore(db);

  const collections = listContent(db).map(({ collection }) => collection);
  assert.deepEqual(collections, ["centres", "schedule", "tips", "waste-categories"]);
  assert.ok(getContent(db, "centres").data.length > 0);
  assert.ok(getContent(db, "waste-categories").data.categories.length > 0);
  assert.ok(getContent(db, "schedule").data.zones.length > 0);
  assert.ok(getContent(db, "tips").data.tips.length > 0);

  const centres = getContent(db, "centres").data;
  centres[0].name = "Admin-edited centre";
  assert.equal(saveContent(db, "centres", centres), null);

  initializeContentStore(db);
  assert.equal(getContent(db, "centres").data[0].name, "Admin-edited centre");
  db.close();
});

test("validates edits and rejects unknown collections", () => {
  const db = new Database(":memory:");
  initializeContentStore(db);
  const original = getContent(db, "schedule").data;

  assert.equal(isContentCollection("tips"), true);
  assert.equal(isContentCollection("reports"), false);
  assert.match(saveContent(db, "schedule", { provider: "Missing zones" }), /zones list/);
  assert.deepEqual(getContent(db, "schedule").data, original);
  db.close();
});

test("serves public datasets and restricts persistent content edits to admins", async (t) => {
  const tempDir = mkdtempSync(path.join(os.tmpdir(), "ecoinfo-api-test-"));
  const dbPath = path.join(tempDir, "ecoinfo.db");
  const db = new Database(dbPath);
  db.exec(`
    CREATE TABLE users (
      id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE NOT NULL, name TEXT,
      role TEXT NOT NULL DEFAULT 'admin', passwordHash TEXT NOT NULL, createdAt TEXT NOT NULL
    )
  `);
  db.prepare(
    "INSERT INTO users (email, name, role, passwordHash, createdAt) VALUES (?, ?, ?, ?, ?)",
  ).run("admin@example.test", "Test Admin", "admin", bcrypt.hashSync("test-password", 4), new Date().toISOString());
  db.close();

  const port = await new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port: availablePort } = server.address();
      server.close((error) => error ? reject(error) : resolve(availablePort));
    });
  });
  const child = spawn(process.execPath, ["index.js"], {
    cwd: path.dirname(fileURLToPath(import.meta.url)),
    env: {
      ...process.env,
      PORT: String(port),
      JWT_SECRET: "ecoinfo-test-secret",
      ECOINFO_DB_PATH: dbPath,
      MAIN_API_BASE: "",
    },
    stdio: "ignore",
  });
  t.after(async () => {
    if (child.exitCode === null) {
      child.kill("SIGTERM");
      await new Promise((resolve) => child.once("exit", resolve));
    }
    rmSync(tempDir, { recursive: true, force: true });
  });

  const baseUrl = `http://127.0.0.1:${port}`;
  let health;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    if (child.exitCode !== null) throw new Error(`EcoInfo API exited with code ${child.exitCode}`);
    try {
      health = await fetch(`${baseUrl}/api/health`);
      break;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  assert.equal(health?.status, 200);

  for (const route of ["centres", "waste-categories", "schedule", "tips"]) {
    const response = await fetch(`${baseUrl}/api/${route}`);
    assert.equal(response.status, 200, `${route} should be publicly readable`);
    assert.ok(await response.json());
  }

  const denied = await fetch(`${baseUrl}/api/admin/content/tips`);
  assert.equal(denied.status, 401);

  const login = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "admin@example.test", password: "test-password" }),
  });
  assert.equal(login.status, 200);
  const cookie = login.headers.get("set-cookie")?.split(";")[0];
  assert.ok(cookie);

  const before = await fetch(`${baseUrl}/api/admin/content/tips`, { headers: { Cookie: cookie } });
  assert.equal(before.status, 200);
  const tips = await before.json();
  tips.data.tips[0].title = "Saved by API test";
  const saved = await fetch(`${baseUrl}/api/admin/content/tips`, {
    method: "PUT",
    headers: { Cookie: cookie, "Content-Type": "application/json" },
    body: JSON.stringify(tips.data),
  });
  assert.equal(saved.status, 200);

  const publicAfterEdit = await fetch(`${baseUrl}/api/tips`);
  assert.equal((await publicAfterEdit.json()).tips[0].title, "Saved by API test");

  const invalid = await fetch(`${baseUrl}/api/admin/content/tips`, {
    method: "PUT",
    headers: { Cookie: cookie, "Content-Type": "application/json" },
    body: JSON.stringify({ tips: [], carbonFactors: {} }),
  });
  assert.equal(invalid.status, 400);
});
