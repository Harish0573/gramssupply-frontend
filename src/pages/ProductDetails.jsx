import FeedProductCard from "../components/FeedProductCard";
import React, { useEffect, useState, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";

import {
  ShoppingCart,
  Heart,
  Share2,
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  ArrowLeft,
  Truck,
  ShieldCheck,
  Package
} from "lucide-react";

import {
  isWished,
  toggleWishlist
} from "../utils/wishlist";

import {
  fetchProducts,
  fetchProduct,
  cartEntry,
  sameCartItem,
  formatPrice
} from "../utils/catalog";

import "./ProductDetails.css";

function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  // Desktop layout detection
  const desktopQuery =
    "(min-width: 769px) and (hover: hover) and (pointer: fine)";

  const [desktopLayout, setDesktopLayout] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia(desktopQuery).matches
  );

  useEffect(() => {
    const media = window.matchMedia(desktopQuery);

    const update = () => {
      setDesktopLayout(media.matches);
    };

    update();
    media.addEventListener("change", update);

    return () => {
      media.removeEventListener("change", update);
    };
  }, []);

  // Product states
  const [catalogue, setCatalogue] = useState([]);
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);

  const [pin, setPin] = useState(
    () => localStorage.getItem("jr_pincode") || ""
  );

  const [pinSaved, setPinSaved] = useState(pin);
  const [notice, setNotice] = useState("");

  // Gallery states
  const [activeImage, setActiveImage] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [wished, setWished] = useState(false);
  const [query, setQuery] = useState("");

  const touchStart = useRef(null);
  const [cartCount, setCartCount] = useState(0);

  // Fetch all products
  useEffect(() => {
    let live = true;

    fetchProducts().then(rows => {
      if (live) setCatalogue(rows);
    });

    return () => {
      live = false;
    };
  }, []);

  // Update cart count
  useEffect(() => {
    const update = () => {
      try {
        const cart = JSON.parse(
          localStorage.getItem("jr_cart") || "[]"
        );

        setCartCount(
          cart.reduce(
            (n, p) => n + Number(p.quantity || 0),
            0
          )
        );
      } catch {
        setCartCount(0);
      }
    };

    update();
    window.addEventListener("cart-updated", update);

    return () => {
      window.removeEventListener("cart-updated", update);
    };
  }, []);

  // Reset product gallery
  useEffect(() => {
    setActiveImage(0);
    setZoom(false);
    setWished(isWished(id));
  }, [id]);

  // Close image zoom
  useEffect(() => {
    if (!zoom) return;

    const close = e => {
      if (e.key === "Escape") {
        setZoom(false);
      }
    };

    window.addEventListener("keydown", close);

    return () => {
      window.removeEventListener("keydown", close);
    };
  }, [zoom]);

  // Product header
  const header = (
    <header className="pd-header">

      <button
        aria-label="Go back"
        onClick={() =>
          window.history.state?.idx > 0
            ? navigate(-1)
            : navigate("/products")
        }
      >
        <ArrowLeft />
      </button>

      <form
        onSubmit={e => {
          e.preventDefault();

          navigate(
            `/products?search=${encodeURIComponent(query)}`
          );
        }}
      >
        <Search size={19} />

        <input
          aria-label="Search products"
          placeholder="Search for products"
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
      </form>

      <Link
        to="/cart"
        aria-label={`Cart, ${cartCount} items`}
      >
        <ShoppingCart />
        <b>{cartCount}</b>
      </Link>

    </header>
  );

  // Fetch selected product
  useEffect(() => {
    let alive = true;

    setLoading(true);
    setActiveImage(0);
    setZoom(false);
    setNotice("");

    window.scrollTo(0, 0);

    fetchProduct(id).then(p => {
      if (!alive) return;

      setProduct(p);

      if (p) {
        try {
          const old = JSON.parse(
            localStorage.getItem("jr_recent_products") || "[]"
          );

          localStorage.setItem(
            "jr_recent_products",
            JSON.stringify([
              String(p.id),
              ...old.filter(x => String(x) !== String(p.id))
            ].slice(0, 12))
          );
        } catch {}
      }

      setLoading(false);
    });

    return () => {
      alive = false;
    };
  }, [id]);

  // Add to cart
  const addToCart = () => {
    const cart = JSON.parse(
      localStorage.getItem("jr_cart") || "[]"
    );

    const existing = cart.find(
      item => sameCartItem(item, product)
    );

    if (existing) {
      existing.quantity =
        Number(existing.quantity || 0) + 1;
    } else {
      cart.push(cartEntry(product));
    }

    localStorage.setItem(
      "jr_cart",
      JSON.stringify(cart)
    );

    window.dispatchEvent(
      new Event("cart-updated")
    );

    setNotice("Product added to cart");
  };

  // Buy now
  const buyNow = () => {
    localStorage.setItem(
      "jr_buynow",
      JSON.stringify([cartEntry(product)])
    );

    navigate("/checkout?buy=1");
  };

  // Loading screen
  if (loading) {
    return (
      <>
        {header}

        <h2 style={{ padding: "40px 24px" }}>
          Loading product...
        </h2>
      </>
    );
  }

  // Product not found
  if (!product) {
    return (
      <>
        {header}

        <h2>Product not found</h2>

        <Link to="/products">
          Back to Products
        </Link>
      </>
    );
  }

  // Product variants
  const variants = product.variantGroup
    ? [
        product,
        ...catalogue.filter(
          p =>
            String(p.id) !== String(product.id) &&
            p.variantGroup === product.variantGroup &&
            p.categoryId === product.categoryId
        )
      ]
    : [product];

  // Multiple product images
  const gallery = [
    ...new Set([
      product.image,

      ...[
        product.images,
        product.imageUrls,
        product.gallery
      ]
        .flatMap(v => Array.isArray(v) ? v : [])
        .map(v =>
          typeof v === "string"
            ? v
            : v?.url || v?.imageUrl || v?.image
        )
    ].filter(
      v => typeof v === "string" && v.trim()
    ))
  ];

  if (!gallery.length) {
    gallery.push(
      "https://placehold.co/600x450?text=Product+Image"
    );
  }

  const current =
    gallery[Math.min(activeImage, gallery.length - 1)];

  const move = step => {
    setActiveImage(
      i => (i + step + gallery.length) % gallery.length
    );
  };

  // Share product
  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: product.name,
          url: window.location.href
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(
          window.location.href
        );

        alert("Product link copied");
      } else {
        window.prompt(
          "Copy product link",
          window.location.href
        );
      }
    } catch (e) {
      if (e.name !== "AbortError") {
        window.prompt(
          "Copy product link",
          window.location.href
        );
      }
    }
  };

  // Price calculation
  const numericPrice = Number(product.price) || 0;
  const hasValidPrice = numericPrice > 0;

  const mrp = Number(
    product.mrp || product.originalPrice || 0
  );

  const discount =
    hasValidPrice && mrp > numericPrice
      ? Math.round((1 - numericPrice / mrp) * 100)
      : 0;

  // Similar products
  const others = catalogue.filter(
    p => String(p.id) !== String(product.id)
  );

  const category =
    product.categoryName ||
    product.category ||
    "Institutional supplies";

  const similar = others.filter(
    p => (p.categoryName || p.category) === category
  );

  const sameBrand =
    product.brand && product.brand !== "GramSupply"
      ? others.filter(p => p.brand === product.brand)
      : [];

  const near = hasValidPrice
    ? others.filter(
        p =>
          Number(p.price) > 0 &&
          Math.abs(Number(p.price) - numericPrice)
            <= numericPrice * 0.35
      ).sort(
        (a, b) =>
          Math.abs(a.price - numericPrice) -
          Math.abs(b.price - numericPrice)
      )
    : [];

  const complement = others.filter(
    p => !similar.includes(p) && Number(p.price) > 0
  ).slice(0, 3);

  // ==========================================
  // NEW DYNAMIC BREADCRUMB NAVIGATION
  // ==========================================

  const breadcrumb = (
    <nav
      className="pd-breadcrumb"
      aria-label="Breadcrumb"
    >

      <Link to="/">
        Home
      </Link>

      <span
        className="pd-breadcrumb-separator"
        aria-hidden="true"
      >
        /
      </span>

      <Link
        to={`/products?category=${encodeURIComponent(category)}`}
      >
        {category}
      </Link>

      {product.brand && (
        <>
          <span
            className="pd-breadcrumb-separator"
            aria-hidden="true"
          >
            /
          </span>

          <span className="pd-breadcrumb-brand">
            {product.brand}
          </span>
        </>
      )}

      <span
        className="pd-breadcrumb-separator"
        aria-hidden="true"
      >
        /
      </span>

      <span
        className="pd-breadcrumb-current"
        aria-current="page"
      >
        {product.name}
      </span>

    </nav>
  );

  // Recommendation section
  const section = (title, rows) =>
    rows.length > 0 && (
      <section className="pd-panel">

        <h2>{title}</h2>

        <div className="pd-rail">
          {rows.slice(0, 8).map(p => (
            <FeedProductCard
              key={p.id}
              product={p}
              showWishlist={false}
            />
          ))}
        </div>

      </section>
    );

  // Bulk order enquiry
  const quote = () => {
    navigate(
      `/enquiry?product=${encodeURIComponent(product.id)}`
    );
  };

  // Buy together
  const combo = p => {
    localStorage.setItem(
      "jr_buynow",
      JSON.stringify([
        cartEntry(product),
        cartEntry(p)
      ])
    );

    navigate("/checkout?buy=1");
  };

  // ==========================================
  // DESKTOP BOTTOM STICKY PURCHASE BUTTONS
  // ==========================================

  const desktopPurchaseActions = (
    <div className="pd-desktop-actions">

      <button
        type="button"
        className="pd-desktop-cart"
        onClick={addToCart}
      >
        Add to cart
      </button>

      <button
        type="button"
        className="pd-desktop-buy"
        onClick={hasValidPrice ? buyNow : quote}
      >
        {hasValidPrice ? "Buy now" : "Get a quote"}
      </button>

      <button
        type="button"
        className="pd-desktop-bulk"
        onClick={quote}
      >
        Bulk order
      </button>

    </div>
  );

  // ==========================================
  // PRODUCT SUMMARY
  // ==========================================

  const productSummary = (
    <div className="pd-summary">

      <Link
        className="pd-blue"
        to={`/products?category=${encodeURIComponent(category)}`}
      >
        {category}
      </Link>

      <h1>{product.name}</h1>

      {product.brand && (
        <p>
          Brand: {product.brand}
          {product.model ? ` · ${product.model}` : ""}
        </p>
      )}

      {/* Color and model variants */}

      {variants.length > 1 && (
        <section className="pd-variants">

          <h2>Choose color / model</h2>

          <div>
            {variants.map(v => (
              <Link
                key={v.id}
                to={`/product/${v.id}`}
                aria-current={
                  String(v.id) === String(product.id)
                    ? "true"
                    : undefined
                }
              >
                {v.image && (
                  <img
                    src={v.image}
                    alt=""
                    loading="lazy"
                  />
                )}

                <span>
                  {[v.color, v.model]
                    .filter(Boolean)
                    .join(" · ") || v.name}
                </span>

              </Link>
            ))}
          </div>

        </section>
      )}

      {product.color && (
        <p>Color: {product.color}</p>
      )}

      {/* Product price */}

      <div className="pd-price">

        {discount > 0 && (
          <>
            <strong className="pd-green">
              ↓{discount}%
            </strong>

            <del>{formatPrice(mrp)}</del>
          </>
        )}

        <strong>
          {hasValidPrice
            ? formatPrice(numericPrice)
            : "Price on request"}
        </strong>

      </div>

      <p>
        {product.availability || "Availability on request"}
      </p>

      {/* Purchase benefits */}

      <div className="pd-offers">

        <h2>Purchase benefits</h2>

        <div className="pd-offer-card">

          <Package />

          <div>
            <strong>Bulk order enquiry</strong>

            <p>
              Request a quotation for institutional quantities.
            </p>
          </div>

          <button onClick={quote}>
            Enquire
          </button>

        </div>

        <div className="pd-offer-card">

          <ShieldCheck />

          <div>
            <strong>Purchase support</strong>

            <p>
              Confirm installation, payment and warranty
              terms with the supplier.
            </p>
          </div>

        </div>

      </div>

      {/* Delivery details */}

      <section className="pd-panel">

        <h2>Delivery details</h2>

        <form
          className="pd-pin"
          onSubmit={e => {
            e.preventDefault();

            localStorage.setItem("jr_pincode", pin);
            setPinSaved(pin);
          }}
        >
          <input
            aria-label="Delivery PIN code"
            placeholder="Enter PIN code"
            value={pin}
            onChange={e =>
              setPin(
                e.target.value.replace(/\D/g, "").slice(0, 6)
              )
            }
            pattern="[0-9]{6}"
            required
            inputMode="numeric"
          />

          <button>Save</button>

        </form>

        {pinSaved && (
          <p>Deliver to: {pinSaved}</p>
        )}

        <div className="pd-line">

          <Truck size={20} />

          {product.delivery ||
            "Delivery date and charges to be confirmed by supplier"}

        </div>

      </section>

    </div>
  );

  // ==========================================
  // COMPLETE PRODUCT DETAILS
  // ==========================================

  const completeDetails = (
    <>

      {/* Warranty and return policy */}

      <section className="pd-panel">

        <h2>Shop with peace of mind</h2>

        <div className="pd-line">
          <ShieldCheck size={22} />

          {product.warranty ||
            "Warranty terms to be confirmed with supplier"}
        </div>

        <div className="pd-line">
          <Package size={22} />

          {product.returnPolicy ||
            "Return eligibility subject to supplier terms"}
        </div>

      </section>

      {/* Product highlights */}

      <details className="pd-panel" open>

        <summary>Product highlights</summary>

        <p>
          {product.description ||
            `${product.name} is listed in our ${category} catalogue for institutional procurement.`}
        </p>

        <ul>
          {(product.highlights?.length
            ? product.highlights
            : [
                `Explore ${category} supplies for your project.`,
                "Confirm model, dimensions and suitability before ordering.",
                "Request a quotation for bulk requirements."
              ]
          ).map((v, i) => (
            <li key={i}>{v}</li>
          ))}
        </ul>

      </details>

      {/* All specifications */}

      <details className="pd-panel" open>

        <summary>All details</summary>

        <dl>
          {(product.specifications?.length
            ? product.specifications
            : [
                {
                  label: "Product",
                  value: product.name
                },
                {
                  label: "Category",
                  value: category
                },
                {
                  label: "Model",
                  value: product.model || "Confirm with supplier"
                }
              ]
          ).map((v, i) => (
            <div key={i}>
              <dt>{v.label}</dt>
              <dd>{v.value}</dd>
            </div>
          ))}
        </dl>

      </details>

    </>
  );

  // Ratings and questions

  const feedbackDetails = (
    <>

      <details className="pd-panel" open>

        <summary>Ratings and reviews</summary>

        <p>No verified reviews available for display.</p>

      </details>

      <details className="pd-panel">

        <summary>Questions and Answers</summary>

        <p>Need more information about this product?</p>

        <button
          className="pd-blue"
          onClick={quote}
        >
          Ask a question
        </button>

      </details>

    </>
  );

  // ==========================================
  // MAIN PRODUCT PAGE
  // ==========================================

  return (
    <div className="pd-shop">

      {header}

      <main className="pd-content">

        {/* NEW: Breadcrumb for all screen sizes */}

        {breadcrumb}

        {/* Sticky product section */}

        <div className="pd-main-grid">

          {/* LEFT SIDE STICKY PRODUCT GALLERY */}

          <div className="pd-gallery">

            <div
              className="pd-stage"

              onTouchStart={e => {
                touchStart.current =
                  e.touches[0].clientX;
              }}

              onTouchEnd={e => {
                if (touchStart.current !== null) {

                  const d =
                    e.changedTouches[0].clientX -
                    touchStart.current;

                  if (Math.abs(d) > 45) {
                    move(d < 0 ? 1 : -1);
                  }

                  touchStart.current = null;
                }
              }}
            >

              <button
                className="pd-image-button"
                onClick={() => setZoom(true)}
                aria-label="Enlarge product image"
              >
                <img
                  src={current}
                  alt={product.name}
                />
              </button>

              {/* Wishlist and share */}

              <div className="pd-tools">

                <button
                  aria-label="Toggle wishlist"
                  aria-pressed={wished}
                  onClick={() =>
                    setWished(
                      toggleWishlist({
                        id: product.id,
                        name: product.name,
                        image: product.image,
                        price: product.price,
                        categoryName: category
                      })
                    )
                  }
                >
                  <Heart
                    fill={wished ? "#e53935" : "none"}
                  />
                </button>

                <button
                  aria-label="Share product"
                  onClick={share}
                >
                  <Share2 />
                </button>

              </div>

              {/* Gallery arrows */}

              {gallery.length > 1 && (
                <>
                  <button
                    className="pd-prev"
                    onClick={() => move(-1)}
                    aria-label="Previous image"
                  >
                    <ChevronLeft />
                  </button>

                  <button
                    className="pd-next"
                    onClick={() => move(1)}
                    aria-label="Next image"
                  >
                    <ChevronRight />
                  </button>
                </>
              )}

            </div>

            {/* Multiple image thumbnails */}

            {gallery.length > 1 && (
              <>

                <div className="pd-dots">

                  {gallery.map((url, i) => (
                    <button
                      key={url}
                      aria-label={`Image ${i + 1}`}
                      aria-current={activeImage === i}
                      onClick={() => setActiveImage(i)}
                    />
                  ))}

                </div>

                <div className="pd-thumbs">

                  {gallery.map((url, i) => (
                    <button
                      key={url}
                      aria-label={`View ${i + 1}`}
                      aria-pressed={activeImage === i}
                      onClick={() => setActiveImage(i)}
                    >
                      <img
                        src={url}
                        alt={`View ${i + 1}`}
                      />
                    </button>
                  ))}

                </div>

              </>
            )}

            {/* Full screen image zoom */}

            {zoom && (
              <div
                className="pd-zoom"
                role="dialog"
                aria-modal="true"
                onClick={() => setZoom(false)}
              >
                <button aria-label="Close image">
                  <X />
                </button>

                <img
                  src={current}
                  alt={product.name}
                />

              </div>
            )}

          </div>

          {/* ===================================
              RIGHT SIDE PRODUCT DETAILS
          =================================== */}

          {desktopLayout ? (

            <div className="pd-detail-column">

              {productSummary}

              {completeDetails}

              {feedbackDetails}

              {/* Bottom sticky purchase buttons */}

              {desktopPurchaseActions}

            </div>

          ) : (

            productSummary

          )}

        </div>

        {/* END OF STICKY PRODUCT SECTION */}

        {/* Original mobile details */}

        {!desktopLayout && completeDetails}

        {/* FULL WIDTH SIMILAR PRODUCTS */}

        {section("Similar Products", similar)}

        {/* Explore together */}

        {hasValidPrice && complement.length > 0 && (
          <section className="pd-panel">

            <h2>Explore together</h2>

            <div className="pd-rail pd-combos">

              {complement.map(p => (
                <article key={p.id}>

                  <small>{product.name} +</small>

                  <img
                    src={p.image}
                    alt={p.name}
                  />

                  <p>{p.name}</p>

                  <strong>
                    {formatPrice(
                      numericPrice + Number(p.price)
                    )}
                    {" "}for 2 items
                  </strong>

                  <button onClick={() => combo(p)}>
                    Buy together
                  </button>

                </article>
              ))}

            </div>

          </section>
        )}

        {section(
          `Similar from ${product.brand}`,
          sameBrand
        )}

        {section(
          "Similar Products in this Price Range",
          near
        )}

        {!desktopLayout && feedbackDetails}

        {section(
          "You May Also Like",
          others.filter(p => !similar.includes(p))
        )}

      </main>

      {/* Add to cart notification */}

      {notice && (
        <div className="pd-notice" role="status">

          {notice}

          <button
            onClick={() => setNotice("")}
            aria-label="Dismiss"
          >
            ×
          </button>

        </div>
      )}

      {/* ===================================
          MOBILE FIXED BOTTOM PURCHASE BAR
      =================================== */}

      {!desktopLayout && (
        <div className="pd-fixed-actions">

          <button
            onClick={addToCart}
            aria-label="Add to cart"
          >
            <ShoppingCart size={22} />
          </button>

          <button onClick={quote}>
            Bulk order

            <small>Request quotation</small>
          </button>

          <button onClick={hasValidPrice ? buyNow : quote}>

            {hasValidPrice ? "Buy now" : "Get a quote"}

            {hasValidPrice && (
              <small>
                {formatPrice(numericPrice)}
              </small>
            )}

          </button>

        </div>
      )}

    </div>
  );
}

export default ProductDetails;