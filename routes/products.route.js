const upload = require("../config/multerConfig");
const {
  createProduct,
  updateProduct,
  getProductsBycollections,
  getProductsByCategories,
  getProductById,
  getAllProducts,
  getMostBuyProducts,
  deleteProduct,
} = require("../controllers/product.controller");
const { isAdminAuth } = require("../middlewares/auth.middleware");

const productRouter = require("express").Router();

productRouter.post(
  "/add",
  isAdminAuth,
  upload.fields([
    { name: "images", maxCount: 10 },
    { name: "guideImage", maxCount: 1 },
  ]),
  createProduct,
);
productRouter.put(
  "/update/:id",
  isAdminAuth,
  upload.fields([
    { name: "images", maxCount: 10 },
    { name: "guideImage", maxCount: 1 },
  ]),
  updateProduct,
);
productRouter.delete("/delete/:id", isAdminAuth, deleteProduct);
productRouter.get("/get-by-collection/:collectionId", getProductsBycollections);
productRouter.get("/get-by-category/:categoryId", getProductsByCategories);
productRouter.get("/get-by-id/:id", getProductById);
productRouter.get("/get-by-slug/:id", getProductById);
productRouter.get("/most-buys", getMostBuyProducts);
productRouter.get("/get-all", getAllProducts);

module.exports = { productRouter };
