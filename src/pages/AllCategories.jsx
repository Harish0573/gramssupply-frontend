import React, { useEffect, useState } from "react";

import {
  Link,
  useNavigate,
  Navigate
} from "react-router-dom";

import {
  ArrowLeft,
  Search,
  ShoppingCart,
  ShoppingBag,
  Package,
  Zap
} from "lucide-react";

import { useTranslation } from "react-i18next";
import categories from "../data/categories";
import { fetchProducts } from "../utils/catalog";
import "./AllCategories.css";

// Desktop screen detection
const desktopQuery =
  "(min-width: 600px) and (hover: hover) and (pointer: fine)";

export default function AllCategories() {

  const { t } = useTranslation();
  const navigate = useNavigate();

  // ==========================================
  // DESKTOP DETECTION
  // ==========================================

  const [isDesktop, setIsDesktop] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia(desktopQuery).matches
  );

  useEffect(() => {

    const media = window.matchMedia(desktopQuery);

    const update = () => {
      setIsDesktop(media.matches);
    };

    update();

    media.addEventListener("change", update);

    return () => {
      media.removeEventListener("change", update);
    };

  }, []);

  // Product states

  const [selected, setSelected] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch products only when categories page is needed

  useEffect(() => {

    if (isDesktop) return;

    let active = true;

    setLoading(true);

    fetchProducts()
      .then(rows => {
        if (active) setProducts(rows);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };

  }, [isDesktop]);

  // Categories back button

  const handleBack = () => {
    navigate("/", { replace: true });
  };

  // Category URL

  const categoryLink = c =>
    `/products?category=${encodeURIComponent(c.name)}`;

  // Filter products by category

  const matching = selected
    ? products.filter(
        p =>
          String(p.categoryName || p.category)
            .trim()
            .toLowerCase() ===
          selected.name.toLowerCase()
      )
    : products.slice(0, 12);

  const short = [
    "Cleaning",
    "Lighting",
    "CCTV",
    "Computers",
    "Water",
    "Furniture",
    "Playground",
    "Infrastructure",
    "Solar & Safety"
  ];

  // ==========================================
  // DESKTOP REDIRECT TO HOMEPAGE
  // ==========================================

  if (isDesktop) {
    return <Navigate to="/" replace />;
  }

  // ==========================================
  // MOBILE CATEGORIES PAGE
  // ==========================================

  return (
    <main className="ac-screen">

      {/* CATEGORY HEADER */}

      <header className="ac-header">

        <button
          type="button"
          aria-label="Back"
          onClick={handleBack}
        >
          <ArrowLeft />
        </button>

        <h1>{t("All Categories")}</h1>

        <Link
          aria-label="Search products"
          to="/products"
        >
          <Search />
        </Link>

        <Link
          aria-label="Cart"
          to="/cart"
        >
          <ShoppingCart />
        </Link>

      </header>

      <div className="ac-body">

        {/* LEFT CATEGORY SIDEBAR */}

        <aside
          className="ac-sidebar"
          aria-label="Categories"
        >

          <button
            className={!selected ? "ac-active" : ""}
            onClick={() => setSelected(null)}
            aria-pressed={!selected}
          >

            <span className="ac-side-icon">
              <ShoppingBag />
            </span>

            <span>{t("For You")}</span>

          </button>

          {categories.map((c, i) => (

            <button
              key={c.id}
              className={
                selected?.id === c.id
                  ? "ac-active"
                  : ""
              }
              aria-pressed={selected?.id === c.id}
              onClick={() => setSelected(c)}
            >

              <img src={c.image} alt="" />

              <span>{t(short[i])}</span>

            </button>

          ))}

        </aside>

        {/* RIGHT SIDE CONTENT */}

        <section
          className="ac-content"
          key={selected?.id || "all"}
        >

          {!selected ? (

            <>

              <h2>{t("Popular Store")}</h2>

              <div className="ac-grid">

                {/* Best Deals */}

                <Link to="/products?sort=discount">

                  <span className="ac-promo ac-deals">

                    <Zap />
                    Best Deals

                  </span>

                  <span>{t("Best Deals")}</span>

                </Link>

                {/* Value 365 */}

                <Link to="/products?sort=price-asc">

                  <span className="ac-promo ac-value">

                    VALUE
                    <br />
                    365

                  </span>

                  <span>Value 365</span>

                </Link>

                {/* Bulk Orders */}

                <Link to="/enquiry">

                  <span className="ac-promo ac-bulk">

                    <Package />
                    Bulk Orders

                  </span>

                  <span>{t("Bulk Orders")}</span>

                </Link>

              </div>

              {/* SHOP BY CATEGORY */}

              <h2>{t("Shop by Category")}</h2>

              <div className="ac-grid">

                {categories.map((c, i) => (

                  <Link
                    key={c.id}
                    to={categoryLink(c)}
                  >

                    <img src={c.image} alt="" />

                    <span>{t(short[i])}</span>

                  </Link>

                ))}

              </div>

            </>

          ) : (

            <>

              <h2>{t(selected.name)}</h2>

              <p className="ac-description">
                {t(selected.description)}
              </p>

              <Link
                className="ac-view"
                to={categoryLink(selected)}
              >
                {t("View all products")} →
              </Link>

            </>

          )}

          {/* FEATURED PRODUCTS */}

          <h2>
            {t(
              selected
                ? "Products"
                : "Featured Products"
            )}
          </h2>

          {loading ? (

            <p>Loading…</p>

          ) : matching.length ? (

            <div className="ac-grid">

              {matching.map(p => (

                <Link
                  key={p.id}
                  to={`/product/${encodeURIComponent(p.id)}`}
                >

                  <img
                    src={
                      p.imageUrl ||
                      p.image ||
                      selected?.image
                    }
                    alt=""
                  />

                  <span>{p.name}</span>

                </Link>

              ))}

            </div>

          ) : (

            <p>No products available in this category.</p>

          )}

        </section>

      </div>

    </main>
  );
}