Each color/model is a separate product ID with its own price and unique name. Use the same variantGroup for related products within one category. Gallery paths are local /products/... files; upload authorized exact photographs to public/products before deployment. CSV optional images column separates paths with |. Existing rows retain their original main image. No real new catalogue or photographs are included. Restore local configuration separately. Verify admin access and checkout before publishing.

## Setup
1. Back up MySQL and keep your existing root application-local.properties (backend) and .env (frontend). These private files are excluded from these ZIPs.
2. Update both projects together. Run Spring Boot first; ddl-auto=update is already configured. Inspect products and product_images tables and GET /api/products.
3. npm install, npm run dev; confirm frontend port 8081 and backend port 8080.
4. Add the actual photos in public/products/<category>/<model>/ and then edit the product in Admin > Products. Set the main path and gallery paths (one per line).
5. For two variants use distinct names and product IDs, same category and variantGroup, actual model/color and price. Use unique variantGroup keys across product families. Each row is separately purchasable.
6. CSV images field: /products/category/model/front.webp|/products/category/model/back.webp (example paths only; not included). Upload verified images before using the CSV template. The importer creates new rows; use Edit product for existing records.
7. Redeploy frontend after copying new images to public/products. Keep production VITE_API_URL and backend DB/CORS/admin environment variables.
Stock, SKU, MRP and structured custom specifications are not implemented in this version.
