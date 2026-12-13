const test = require("node:test");
const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
const createApp = require("../app");
const { extension } = require("../routes/multer");
test("upload type comes from file bytes", () => {
  assert.equal(extension(Buffer.from("not an image")), null);
  assert.equal(extension(Buffer.from("89504e470d0a1a0a", "hex")), "png");
});
test("public forms render and private routes require login", async (t) => {
  const server = createApp({ secret: randomBytes(32).toString("hex") }).listen(
    0,
    "127.0.0.1",
  );
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => server.close());
  const send = (path, method = "GET") =>
    fetch("http://127.0.0.1:" + server.address().port + path, {
      method,
      redirect: "manual",
    });
  assert.equal((await send("/")).status, 200);
  assert.equal((await send("/login")).status, 200);
  for (const [path, method] of [
    ["/feed"],
    ["/search"],
    ["/update", "POST"],
    ["/upload", "POST"],
    ["/like/post/1", "POST"],
  ]) {
    const response = await send(path, method);
    assert.equal(response.headers.get("location"), "/login");
  }
});
