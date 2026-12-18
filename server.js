import express from "express";
import { MongoClient, ObjectId } from "mongodb";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
const derive = promisify(scrypt);
const token = () => randomBytes(32).toString("hex");
function check(ok, message, status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status, public: true });
}
function field(value, label, max = 80) {
  check(
    typeof value === "string" && value.trim() && value.length <= max,
    "Check " + label + " (1–" + max + " characters)",
  );
  return value.trim();
}
function choice(value, list) {
  check(list.includes(value), "Choose a valid option");
  return value;
}
function id(value) {
  check(
    typeof value === "string" && ObjectId.isValid(value),
    "Invalid record ID",
  );
  return new ObjectId(value);
}
export async function createApp(db) {
  const app = express(),
    users = db.collection("users"),
    resources = db.collection("resources");
  await users.createIndex({ email: 1 }, { unique: true });
  await resources.createIndex({ owner: 1, name: 1 }, { unique: true });
  app.use(express.static("public"), express.json({ limit: "12kb" }));
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (req.method !== "GET")
      check(req.is("application/json"), "JSON required", 415);
    next();
  });
  app.post("/api/:action", async (req, res, next) => {
    const action = req.params.action;
    if (!["register", "login"].includes(action)) return next();
    const email = field(req.body?.email, "email", 160).toLowerCase(),
      password = req.body?.password;
    check(/^\S+@\S+\.\S+$/.test(email), "Invalid email");
    check(
      typeof password === "string" &&
        password.length >= 8 &&
        password.length <= 128,
      "Password must have 8–128 characters",
    );
    if (action === "register") {
      const salt = token();
      await users.insertOne({
        email,
        salt,
        hash: (await derive(password, salt, 64)).toString("hex"),
      });
    } else {
      const user = await users.findOne({ email });
      const hash = await derive(password, user?.salt || token(), 64);
      check(
        user && timingSafeEqual(hash, Buffer.from(user.hash, "hex")),
        "Incorrect credentials",
        401,
      );
    }
    const session = token(),
      maxAge = 86400000;
    await users.updateOne(
      { email },
      { $set: { session, expires: new Date(Date.now() + maxAge) } },
    );
    res
      .cookie("sid", session, {
        httpOnly: true,
        sameSite: "strict",
        secure: process.env.NODE_ENV === "production",
        maxAge,
      })
      .json({ email });
  });
  app.use("/api", async (req, res, next) => {
    const session = req.headers.cookie?.match(
      /(?:^|; *)sid=([a-f0-9]{64})(?:;|$)/,
    )?.[1];
    const user =
      session &&
      (await users.findOne({ session, expires: { $gt: new Date() } }));
    check(user, "Please sign in again", 401);
    req.user = user;
    next();
  });
  app.post("/api/logout", async (req, res) => {
    await users.updateOne(
      { session: req.user.session },
      { $unset: { session: 1 } },
    );
    res.clearCookie("sid").json({});
  });
  app.get("/api/resources", async (req, res) => {
    res.json({
      email: req.user.email,
      resources: await resources
        .find({ owner: req.user._id }, { projection: { owner: 0 } })
        .sort({ name: 1 })
        .toArray(),
    });
  });
  app.all("/api/resources{/:resourceId}", async (req, res, next) => {
    const owner = req.user._id,
      key = req.params.resourceId,
      data = req.body;
    const filter = key && { _id: id(key), owner };
    if (key && req.method === "DELETE") {
      const result = await resources.deleteOne({
        ...filter,
        incidents: { $size: 0 },
      });
      check(
        result.deletedCount,
        "Resource unavailable or still has incident history",
        409,
      );
      return res.json({});
    }
    if ((!key && req.method === "POST") || (key && req.method === "PUT")) {
      const fields = {
        name: field(data?.name, "name"),
        type: field(data?.type, "service"),
        region: field(data?.region, "region"),
      };
      if (!key) {
        const result = await resources.insertOne({
          ...fields,
          owner,
          incidents: [],
        });
        return res.status(201).json({ _id: result.insertedId });
      }
      check(
        (await resources.updateOne(filter, { $set: fields })).matchedCount,
        "Resource unavailable",
        404,
      );
      return res.json({});
    }
    next();
  });
  app.post("/api/resources/:key/incidents", async (req, res) => {
    const data = req.body,
      now = new Date();
    const incident = {
      _id: new ObjectId(),
      title: field(data?.title, "title", 140),
      assignee: field(data?.assignee, "assignee"),
      priority: choice(data?.priority, ["Critical", "High", "Medium", "Low"]),
      status: "Open",
      created: now,
      history: [{ status: "Open", at: now }],
    };
    const result = await resources.updateOne(
      { _id: id(req.params.key), owner: req.user._id },
      { $push: { incidents: incident } },
    );
    check(result.matchedCount, "Resource unavailable", 404);
    res.status(201).json(incident);
  });
  app.patch("/api/incidents/:key", async (req, res) => {
    const status = choice(req.body?.status, [
      "Open",
      "Investigating",
      "Resolved",
    ]);
    const result = await resources.updateOne(
      { owner: req.user._id, "incidents._id": id(req.params.key) },
      {
        $set: { "incidents.$.status": status },
        $push: { "incidents.$.history": { status, at: new Date() } },
      },
    );
    check(result.matchedCount, "Incident unavailable", 404);
    res.json({});
  });
  app.use((req, res) => res.status(404).json({ error: "Unknown endpoint" }));
  app.use((err, req, res, next) => {
    if (err.code === 11000)
      return res
        .status(409)
        .json({ error: "Email or resource name already exists" });
    res
      .status(err.status || 500)
      .json({
        error: err.public
          ? err.message
          : err.status
            ? "Invalid request"
            : "Storage error. Try again.",
      });
  });
  return app;
}
if (import.meta.main) {
  const mongo = new MongoClient(
    process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/cloudops",
    { serverSelectionTimeoutMS: 5000 },
  );
  try {
    const app = await createApp(mongo.db());
    app.listen(process.env.PORT || 3000, "127.0.0.1", () =>
      console.log("CloudOps ready"),
    );
  } catch {
    console.error("Check MongoDB connectivity and MONGODB_URI");
    await mongo.close();
    process.exitCode = 1;
  }
}
