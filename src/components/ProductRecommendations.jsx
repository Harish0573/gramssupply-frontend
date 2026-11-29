import React, {useEffect, useState} from "react";
import {useTranslation} from "react-i18next";
import FeedProductCard from "./FeedProductCard";
import {fetchProducts} from "../utils/catalog";
import "./ProductRecommendations.css";
const category = p => String(p?.categoryName || p?.category || "").trim().toLowerCase();
export default function ProductRecommendations({product}) {
  const {t} = useTranslation();
  const [items,setItems] = useState([]);
  useEffect(() => { let active=true; fetchProducts().then(rows=>{if(active)setItems(rows)}).catch(()=>{}); return ()=>{active=false}; }, []);
  const unique = [...new Map(items.map(p=>[String(p.id),p])).values()].filter(p=>String(p.id)!==String(product?.id));
  const similar = product && category(product) ? unique.filter(p=>category(p)===category(product)) : [];
  const other = unique.filter(p=>!similar.includes(p));
  const sections = product ? [["Similar Products",similar.slice(0,8)],["You May Also Like",other.slice(0,8)]] : [["Recommended Products",unique.slice(0,12)]];
  return <div className="product-recommendations">{sections.filter(([,rows])=>rows.length).map(([title,rows])=><section key={title}><h2>{t(title)}</h2><div className="feed-grid">{rows.map(p=><FeedProductCard key={p.id} product={p}/>)}</div></section>)}</div>;
}
