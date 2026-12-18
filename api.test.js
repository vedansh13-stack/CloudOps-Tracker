import { once } from "node:events";
import test from "node:test";
import assert from "node:assert/strict";
import { MongoClient, ObjectId } from "mongodb";
import { createApp } from "./server.js";
test("Private resource and incident lifecycle", async (t) => {
  const client = new MongoClient(
    process.env.TEST_MONGODB_URI || "mongodb://127.0.0.1:27017",
    { serverSelectionTimeoutMS: 5000 },
  );
  const db = client.db("cloudops_test_" + new ObjectId());
  const server = (await createApp(db)).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    server.close();
    await db.dropDatabase();
    await client.close();
  });
  let cookie = "";
  async function call(method, path, status, data) {
    const res = await fetch(
      "http://127.0.0.1:" + server.address().port + "/api/" + path,
      {
        method,
        headers: { cookie, "Content-Type": "application/json" },
        body: JSON.stringify(data),
      },
    );
    const result = await res.json();
    assert.equal(res.status, status, path + JSON.stringify(result));
    if (res.headers.has("set-cookie"))
      cookie = res.headers.get("set-cookie").split(";")[0];
    return result;
  }
  const account = { email: "dev@example.test", password: "example123" };
  await call("GET", "resources", 401);
  await call("POST", "register", 200, account);
  await call("POST", "register", 409, account);
  const data = { name: "gateway", type: "EC2", region: "Mumbai" };
  await call("POST", "resources", 400, { ...data, name: " " });
  const key = "resources/" + (await call("POST", "resources", 201, data))._id;
  await call("POST", "resources", 409, data);
  await call("PUT", key, 200, { ...data, name: "api" });
  const problem = { title: "High latency", priority: "High", assignee: "Dev" };
  await call("POST", key + "/incidents", 400, {
    ...problem,
    priority: "urgent",
  });
  const issue =
    "incidents/" + (await call("POST", key + "/incidents", 201, problem))._id;
  await call("DELETE", key, 409, {});
  await call("POST", "register", 200, {
    ...account,
    email: "other@example.test",
  });
  assert.deepEqual((await call("GET", "resources", 200)).resources, []);
  await call("PATCH", issue, 404, { status: "Resolved" });
  await call("POST", "logout", 200, {});
  await call("GET", "resources", 401);
  await call("POST", "login", 200, account);
  await call("PATCH", issue, 200, { status: "Resolved" });
  const [record] = (await call("GET", "resources", 200)).resources;
  assert.equal(record.name, "api");
  assert.deepEqual(
    record.incidents[0].history.map((h) => h.status),
    ["Open", "Resolved"],
  );
  const unused = await call("POST", "resources", 201, data);
  await call("DELETE", "resources/" + unused._id, 200, {});
  assert.equal(await db.collection("resources").countDocuments(), 1);
});
