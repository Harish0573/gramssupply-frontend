
import React, { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";

import {
  FileText,
  ChevronRight, Mail, MapPin, Headset, ArrowLeft,
  Globe,
  Heart,
  LogOut,
  Package,
  Receipt,
  Settings,
  UserRound
} from "lucide-react";

import { useTranslation } from "react-i18next";
import { getWishlist, syncWishlist } from "../utils/wishlist";
import { useAuth } from "../context/AuthContext";
import api, { errorMessage } from "../api/axiosConfig";
import { openReceipt } from "../utils/receipt";




import "./Account.css";

// ===== PAYMENT METHODS =====

const methodNames = {
  upi: "UPI",
  card: "Card",
  netbanking: "Net banking",
  bank: "Bank transfer / PO",
  cod: "Cash on delivery",
};

// ===== ORDER STATUS =====

const statusLabels = {
  PLACED: "Order placed",
  CONFIRMED: "Confirmed",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

// ===== PROFILE FIELDS =====

const profileFields = [
  ["name", "Full name"],
  ["organisation", "School / office / Gram Panchayat"],
  ["phone", "Mobile number"],
  ["email", "Email"],
  ["address", "Address"],
  ["city", "Village / city"],
  ["district", "District"],
  ["state", "State"],
  ["pincode", "PIN code"],
];

function Account() {

  const { user, loading, logout, updateProfile } = useAuth();
  const { t: tr, i18n } = useTranslation();
  const navigate = useNavigate();

  const [params] = useSearchParams();
  const [tab, setTab] = useState(params.get("section") === "address" ? "profile" : "overview");
  const [editing, setEditing] = useState(params.get("section") === "address" ? "address" : "");
  const [desktop, setDesktop] = useState(() => window.matchMedia("(min-width:769px), (min-width:600px) and (hover:hover) and (pointer:fine)").matches);
  useEffect(() => { const mq = window.matchMedia("(min-width:769px), (min-width:600px) and (hover:hover) and (pointer:fine)"); const change = () => setDesktop(mq.matches); mq.addEventListener("change", change); return () => mq.removeEventListener("change", change); }, []);
  useEffect(() => { if (tab === "overview") setTab("profile"); }, [tab]);
  const [openId, setOpenId] = useState(null);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");
  const [profile, setProfile] = useState(user || {});
  const [saved, setSaved] = useState(false);
  const [profileError, setProfileError] = useState("");

  const myEnq = (() => {
    try {
      return JSON.parse(
        localStorage.getItem("jr_my_enquiries") || "[]"
      );
    } catch {
      return [];
    }
  })();

  const wishCount = getWishlist().length;

  // ===== SYNC WISHLIST =====

  useEffect(() => {
    if (user) syncWishlist(user);
  }, [user]);

  // ===== FETCH CUSTOMER ORDERS =====

  useEffect(() => {

    if (!user) return;

    api
      .get("/orders/my")
      .then((res) => setOrders(res.data))
      .catch((err) =>
        setOrdersError(
          errorMessage(err, "Could not load your orders.")
        )
      )
      .finally(() => setOrdersLoading(false));

  }, [user]);

  // ===== LOAD SAVED PROFILE =====

  useEffect(() => {
    if (user) setProfile(user);
  }, [user]);

  // ===== AUTHENTICATION =====

  if (loading) return null;

  if (!user)
    return (
      <Navigate
        to="/login"
        state={{ from: "/account" }}
        replace
      />
    );

  // ===== CANCEL ORDER =====

  async function cancelOrder(orderId) {

    if (!window.confirm("Cancel this order?")) return;

    try {

      const res = await api.post(
        `/orders/${orderId}/cancel`
      );

      setOrders(
        orders.map((o) =>
          o.orderId === orderId ? res.data : o
        )
      );

    } catch (err) {
      alert(errorMessage(err));
    }
  }

  // ===== SAVE PROFILE =====

  async function saveProfile(e) {

    e.preventDefault();

    if (profile.name.trim().length < 2)
      return setProfileError("Name is required");

    if (!/^[6-9]\d{9}$/.test(profile.phone))
      return setProfileError(
        "Enter a 10 digit mobile number"
      );

    if (profile.pincode && !/^\d{6}$/.test(profile.pincode))
      return setProfileError(
        "PIN code must be 6 digits"
      );

    setProfileError("");

    try {

      await updateProfile(profile);

      setSaved(true);
      setEditing("");

      setTimeout(() => setSaved(false), 2500);

    } catch (err) {

      setProfileError(errorMessage(err));

    }
  }

  // ===== ACCOUNT PAGE =====

  return (
    <>

      <main className={`account-page acc2 gs-account-new desktop-account-layout${desktop ? " gs-account-desktop" : ""}`}>
        {<aside className="desktop-account-sidebar"><section className="desktop-account-greeting"><UserRound size={42}/><div>Hello,<strong>{user.name}</strong></div></section><nav aria-label="Account menu">
          <button className={tab === "orders" ? "selected" : ""} onClick={() => setTab("orders")}><Package/> My Orders <ChevronRight className="account-menu-arrow"/></button>
          <h3>Account Settings</h3>
          <button className={tab === "profile" && editing !== "address" ? "selected" : ""} onClick={() => {setTab("profile");setEditing("");}}><UserRound/> Profile Information <ChevronRight className="account-menu-arrow"/></button>
          <button className={tab === "profile" && editing === "address" ? "selected" : ""} onClick={() => {setTab("profile");setEditing("address");}}><MapPin/> Manage Addresses <ChevronRight className="account-menu-arrow"/></button>
          <Link to="/settings"><Globe/> Select Language <ChevronRight className="account-menu-arrow"/></Link>
          <Link to="/settings"><Settings/> Website Settings <ChevronRight className="account-menu-arrow"/></Link>
          <h3>My Activity</h3>
          <button className={tab === "enquiries" ? "selected" : ""} onClick={() => setTab("enquiries")}><Receipt/> My Enquiries <ChevronRight className="account-menu-arrow"/></button>
          <Link to="/wishlist"><Heart/> My Wishlist <ChevronRight className="account-menu-arrow"/></Link>
          <Link to="/contact"><Headset/> Help Center <ChevronRight className="account-menu-arrow"/></Link>
          <button onClick={() => {logout();navigate("/");}}><LogOut/> Logout <ChevronRight className="account-menu-arrow"/></button>
        </nav>{desktop && <section className="account-frequent"><strong>Frequently visited</strong><div><button type="button" onClick={() => setTab("orders")}>Track order</button><Link to="/contact">Help Center</Link></div></section>}</aside>}
        {false && (tab === "overview" ? <>
          <section className="gs-account-summary">
            <h1>{user.name}</h1><p>{user.email || user.phone}</p>
          </section>
          <nav className="gs-account-quick" aria-label="Account shortcuts">
            <button onClick={() => setTab("orders")}><Package /> Orders</button>
            <Link to="/wishlist"><Heart /> Wishlist</Link>
            <button onClick={() => setTab("enquiries")}><FileText /> Enquiries</button>
            <Link to="/contact"><Headset /> Help Center</Link>
          </nav>
          <section className="gs-account-email"><Mail /><div><b>{user.email ? "Your email" : "Add your email"}</b><p>{user.email || "Get latest updates of your orders"}</p></div><button onClick={() => setTab("profile")}>Update</button></section>
          <section className="gs-account-menu"><h2>Account Settings</h2>
            <button onClick={() => setTab("profile")}><UserRound /> Edit Profile <ChevronRight /></button>
            <button onClick={() => setTab("profile")}><MapPin /> Saved Addresses <ChevronRight /></button>
            <Link to="/settings"><Globe /> Select Language <ChevronRight /></Link>
            <Link to="/settings"><Settings /> Settings <ChevronRight /></Link>
            <Link to="/privacy"><FileText /> Privacy Center <ChevronRight /></Link>
          </section>
          <section className="gs-account-menu"><h2>My Activity</h2>
            <button onClick={() => setTab("orders")}><Package /> My Orders <ChevronRight /></button>
            <button onClick={() => setTab("enquiries")}><Receipt /> My Enquiries <ChevronRight /></button>
            <Link to="/wishlist"><Heart /> Saved Products <ChevronRight /></Link>
          </section>
          <button className="gs-account-logout" onClick={() => { logout(); navigate("/"); }}>Log Out</button>
        </> : <button className="gs-account-back" onClick={() => setTab("overview")}><ArrowLeft /> Account</button>)}
        {/* ===== ACCOUNT MAIN SECTION ===== */}

        {tab !== "overview" && <section className="account-main">

          {/* ===== MY ORDERS ===== */}

          {tab === "orders" && (

            <>

              <h1>My orders</h1>

              {ordersLoading ? (

                <div className="account-empty">

                  <p>Loading your orders...</p>

                </div>

              ) : ordersError ? (

                <div className="account-empty">

                  <p className="auth-error">
                    {ordersError}
                  </p>

                </div>

              ) : orders.length === 0 ? (

                <div className="account-empty">

                  <p>
                    You haven't placed any orders yet.
                  </p>

                  <Link
                    to="/products"
                    className="auth-submit"
                  >

                    Start shopping

                  </Link>

                </div>

              ) : (

                orders.map((o) => (

                  <article
                    className="order-card"
                    key={o.orderId}
                  >

                    {/* ===== ORDER HEADER ===== */}

                    <header>

                      <div>

                        <small>Order number</small>

                        <strong>{o.orderId}</strong>

                      </div>

                      <div>

                        <small>Placed on</small>

                        <strong>

                          {new Date(
                            o.placedAt
                          ).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}

                        </strong>

                      </div>

                      <div>

                        <small>Total</small>

                        <strong>

                          {o.total
                            ? `₹${o.total.toLocaleString("en-IN")}`
                            : "To be confirmed"}

                        </strong>

                      </div>

                      <span
                        className={`status ${(
                          o.status || "PLACED"
                        ).toLowerCase()}`}
                      >

                        {statusLabels[o.status] || o.status}

                      </span>

                    </header>

                    {/* ===== ORDER ITEMS ===== */}

                    <ul>

                      {o.items.map((item) => (

                        <li key={item.productId}>

                          {item.name}

                          <span>× {item.quantity}</span>

                        </li>

                      ))}

                    </ul>

                    {/* ===== ORDER ACTIONS ===== */}

                    <div className="order-actions">

                      <button
                        onClick={() =>
                          setOpenId(
                            openId === o.orderId
                              ? null
                              : o.orderId
                          )
                        }
                      >

                        {openId === o.orderId
                          ? "Hide details"
                          : "View details"}

                      </button>

                      <button
                        onClick={() => openReceipt(o)}
                      >

                        <Receipt size={16} />

                        Receipt

                      </button>

                      {o.status === "PLACED" && (

                        <button
                          className="danger"
                          onClick={() =>
                            cancelOrder(o.orderId)
                          }
                        >

                          Cancel order

                        </button>

                      )}

                    </div>

                    {/* ===== ORDER DETAILS ===== */}

                    {openId === o.orderId && (

                      <div className="order-details">

                        <p>

                          <b>Delivering to</b>

                          <br />

                          {o.customer.name},{" "}
                          {o.customer.address},{" "}
                          {o.customer.city},{" "}
                          {o.customer.district},{" "}
                          {o.customer.state} -{" "}
                          {o.customer.pincode}

                          <br />

                          Mobile: {o.customer.phone}

                        </p>

                        <p>

                          <b>Payment</b>

                          <br />

                          {methodNames[o.paymentMethod]}

                          {o.cardLast4 &&
                            ` ending ${o.cardLast4}`}

                        </p>

                      </div>

                    )}

                  </article>

                ))

              )}

            </>

          )}

          {/* ===== MY ENQUIRIES ===== */}

          {tab === "enquiries" && (

            <>

              <h1>My enquiries</h1>

              {myEnq.length === 0 ? (

                <div className="account-empty">

                  <p>
                    You haven't sent any enquiries
                    from this device yet.
                  </p>

                  <Link
                    to="/enquiry"
                    className="auth-submit"
                  >

                    Request a quote

                  </Link>

                </div>

              ) : (

                myEnq.map((q, i) => (

                  <article
                    className="order-card"
                    key={q.id || i}
                  >

                    <header>

                      <div>

                        <small>Enquiry</small>

                        <strong>
                          {q.id ? `#${q.id}` : "Sent"}
                        </strong>

                      </div>

                      <div>

                        <small>Sent on</small>

                        <strong>

                          {new Date(
                            q.createdAt
                          ).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric"
                          })}

                        </strong>

                      </div>

                      <span
                        className={`status ${(
                          q.status || "NEW"
                        ).toLowerCase()}`}
                      >

                        {q.status || "NEW"}

                      </span>

                    </header>

                    {q.message && (

                      <p className="enq-msg">

                        {q.message}

                      </p>

                    )}

                  </article>

                ))

              )}

            </>

          )}

          {/* ===== PROFILE AND ADDRESS ===== */}

          {tab === "profile" && (

            <>

              

              <form
                className="profile-form"
                onSubmit={saveProfile}
              >

                <p className="profile-meta">

                  Customer ID{" "}
                  <b>{user.customerId}</b>

                  {" · "}

                  Member since{" "}

                  {new Date(
                    user.createdAt
                  ).getFullYear()}

                </p>

                {true ? <div className="desktop-profile-fields">{[["personal","Personal Information",["name","organisation"]],["email","Email Address",["email"]],["phone","Mobile Number",["phone"]],["address","Manage Addresses",["address","city","district","state","pincode"]]].map(([key,title,fields]) => <section key={key}><h2>{title} <button type="button" onClick={() => setEditing(editing === key ? "" : key)}>{editing === key ? "Cancel edit" : "Edit"}</button></h2><div className="desktop-field-grid">{fields.map(name => <label key={name}>{profileFields.find(f=>f[0]===name)?.[1]}<input disabled={editing !== key} value={profile[name] || ""} onChange={e=>setProfile({...profile,[name]:e.target.value})}/></label>)}</div></section>)}</div> : <div className="profile-grid">

                  {profileFields.map(([name, label]) => (

                    <label
                      key={name}
                      className="wide"
                    >

                      {label}

                      <input
                        value={profile[name] || ""}
                        onChange={(e) =>
                          setProfile({
                            ...profile,
                            [name]: e.target.value
                          })
                        }
                      />

                    </label>

                  ))}

                </div>

                }
                {profileError && (

                  <p
                    className="auth-error"
                    role="alert"
                  >

                    {profileError}

                  </p>

                )}

                <button className="auth-submit">

                  Save changes

                </button>

                {saved && (

                  <span className="saved-msg">

                    Saved

                  </span>

                )}

              </form>
              {desktop && <section className="account-faq"><h2>FAQs</h2><h3>How do I update my personal information?</h3><p>Select Edit next to the relevant section, enter your details and save your changes.</p><h3>Where can I manage my delivery address?</h3><p>Choose Manage Addresses to update the address used for your institutional purchases.</p><h3>Where can I view my previous orders?</h3><p>Open My Orders to see your order history and available order status.</p><h3>How can I request account deactivation or deletion?</h3><p>Contact our support team for assistance with your account.</p><Link to="/contact">Request account deactivation or deletion</Link><div className="account-landscape" aria-hidden="true"><svg viewBox="0 0 800 110" preserveAspectRatio="none"><path fill="#ffdf16" d="M0 75 Q160 120 360 85 T800 65 V110 H0Z"/><path fill="#ffb900" d="M250 110 Q600 45 800 65 L650 110Z"/><path fill="#ffcf32" d="M600 22 L680 5 L645 55 L630 36Z"/><path fill="#eaa000" d="M630 36 L680 5 L620 47Z"/></svg></div></section>}

            </>

          )}

        </section>}

      </main>

    </>
  );
}

export default Account;