import React, { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Navbar from "../components/Navbar";
import FeedProductCard from "../components/FeedProductCard";
import categories from "../data/categories";
import { fetchProducts } from "../utils/catalog";
import "./MarketplaceHome.css";

// Promotional banner images
const promos = [
  {
    ...categories[3],
    banner: "/banners/computers.png",
  },
  {
    ...categories[5],
    banner: "/banners/furniture.png",
  },
  {
    ...categories[1],
    banner: "/banners/lighting.png",
  },
  {
    ...categories[2],
    banner: "/banners/cctv.png",
  },
];

const catLink = (c) =>
  `/products?category=${encodeURIComponent(c.name)}`;

const heroStep = (el) =>
  el.children.length > 1
    ? el.children[1].offsetLeft - el.children[0].offsetLeft
    : el.clientWidth;

const heroLast = (el) =>
  Math.ceil((el.scrollWidth - el.clientWidth) / heroStep(el));

export default function Home() {
  const { t } = useTranslation();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [slide, setSlide] = useState(0);

  const hero = useRef(null);

  // Fetch products from backend
  useEffect(() => {
    let active = true;

    fetchProducts()
      .then((p) => {
        if (active) setProducts(p);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Automatic banner sliding
  useEffect(() => {
    const timer = setInterval(() => {
      const el = hero.current;

      if (
        !el ||
        document.hidden ||
        el.matches(":hover") ||
        el.contains(document.activeElement)
      )
        return;

      const next =
        (Math.ceil(el.scrollLeft / heroStep(el) - 0.01) + 1) %
        (heroLast(el) + 1);

      el.scrollTo({
        left: next * heroStep(el),
        behavior: "smooth",
      });
    }, 6000);

    return () => clearInterval(timer);
  }, []);

  // ==========================================
  // UPDATED RECENTLY VIEWED PRODUCTS
  // Maximum 12 products, without duplicates
  // ==========================================

  let recent = [];

  try {
    const savedProducts = JSON.parse(
      localStorage.getItem("jr_recent_products") || "[]"
    );

    if (Array.isArray(savedProducts)) {
      recent = [...new Set(savedProducts.map(String))]
        .map((id) =>
          products.find((p) => String(p.id) === id)
        )
        .filter(Boolean)
        .slice(0, 12);
    }
  } catch {
    recent = [];
  }

  return (
    <>
      <Navbar />

      <main className="fk-home gs-reference-home">

        {/* PROMOTIONAL BANNERS */}

        <div className="gs-hero">

          <div
            ref={hero}
            className="gs-hero-track"
            onScroll={(e) =>
              setSlide(
                Math.ceil(
                  e.currentTarget.scrollLeft /
                    heroStep(e.currentTarget) -
                    0.01
                )
              )
            }
          >

            {promos.map((c, i) => (
              <Link
                key={c.id}
                to={catLink(c)}
                className={`gs-hero-card gs-image-banner banner-${i}`}
              >
                <img
                  src={c.banner}
                  alt={t(c.name)}
                  draggable={false}
                />
              </Link>
            ))}

          </div>

          {/* Banner navigation dots */}

          <div className="gs-hero-dots">

            {promos.map((c, i) => (
              <button
                key={c.id}
                aria-label={`Banner ${i + 1}`}
                aria-current={slide === i}
                onClick={() =>
                  hero.current?.scrollTo({
                    left: i * heroStep(hero.current),
                    behavior: "smooth",
                  })
                }
              />
            ))}

          </div>

        </div>

        {/* ===================================
            UPDATED RECENTLY VIEWED PRODUCTS
        =================================== */}

        {recent.length > 0 && (
          <section className="gs-recent">

            <h2>{t("Still looking for these?")}</h2>

            <div className="gs-recent-grid">

              {recent.map((p) => (
                <Link
                  key={p.id}
                  to={"/product/" + p.id}
                  className="gs-recent-card"
                >

                  <img
                    loading="lazy"
                    src={p.imageUrl || p.image}
                    alt={p.name}
                    draggable={false}
                  />

                  <span title={p.name}>
                    {t(p.name)}
                  </span>

                </Link>
              ))}

            </div>

          </section>
        )}

        {/* SUGGESTED PRODUCTS */}

        <section>

          <div className="fk-title">

            <h2>{t("Suggested For You")}</h2>

            <Link to="/products">
              View all ›
            </Link>

          </div>

          {loading ? (
            <p>Loading products…</p>
          ) : (
            <div className="feed-grid">

              {products.map((p) => (
                <FeedProductCard
                  key={p.id}
                  product={p}
                />
              ))}

              {!products.length && (
                <p>No products found</p>
              )}

            </div>
          )}

        </section>

      </main>
    </>
  );
}