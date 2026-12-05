const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const Product = require("../models/products.model");
const Offer = require("../models/offers.model");
const { deleteProduct } = require("../controllers/product.controller");

const run = async (id) => {
  let status;
  let body;
  await deleteProduct(
    { params: { id } },
    {
      status(code) {
        status = code;
        return this;
      },
      json(data) {
        body = data;
      },
    },
  );
  return { status, body };
};

test("product deletion handles invalid IDs, missing products, offers and database failures", async (t) => {
  const id = new mongoose.Types.ObjectId().toString();
  let stored = { _id: id };
  let fail = false;
  let offerUpdate = null;

  t.mock.method(Product, "findByIdAndDelete", async (value) => {
    assert.equal(value, id);
    if (fail) throw new Error("db");
    const result = stored;
    stored = null;
    return result;
  });
  t.mock.method(Offer, "updateMany", async (filter, update) => {
    offerUpdate = { filter, update };
  });

  assert.equal((await run("bad")).status, 400);

  const deleted = await run(id);
  assert.equal(deleted.status, 200);
  assert.equal(deleted.body.success, true);
  assert.deepEqual(offerUpdate, {
    filter: { applicableProducts: id },
    update: { $pull: { applicableProducts: id } },
  });

  assert.equal((await run(id)).status, 404);

  fail = true;
  assert.equal((await run(id)).status, 500);
});

test("product write routes require admin authentication", () => {
  const routerPath = require.resolve("../routes/products.route");
  const authPath = require.resolve("../middlewares/auth.middleware");
  delete require.cache[routerPath];
  const { isAdminAuth } = require(authPath);
  const { productRouter } = require(routerPath);

  const routes = productRouter.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      path: layer.route.path,
      method: Object.keys(layer.route.methods)[0],
      handlers: layer.route.stack.map((entry) => entry.handle),
    }));

  for (const [method, path] of [
    ["post", "/add"],
    ["put", "/update/:id"],
    ["delete", "/delete/:id"],
  ]) {
    const route = routes.find((item) => item.method === method && item.path === path);
    assert.ok(route, `${method.toUpperCase()} ${path} is registered`);
    assert.equal(route.handlers[0], isAdminAuth, `${method.toUpperCase()} ${path} checks admin auth first`);
  }
});
