import React, {useEffect, useState} from 'react';
import {Link} from 'react-router-dom';
import {Heart} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {isWished,toggleWishlist} from '../utils/wishlist';
import {formatPrice} from '../utils/catalog';
import './FeedProductCard.css';
export default function FeedProductCard({product:p, showWishlist=true}) {
 const {t}=useTranslation();
 const [saved,setSaved]=useState(()=>isWished(p.id));
 useEffect(()=>{const sync=()=>setSaved(isWished(p.id));sync();window.addEventListener('wishlist-updated',sync);return()=>window.removeEventListener('wishlist-updated',sync)},[p.id]);
 const image=p.imageUrl||p.image;
 const price=Number(p.price);
 const mrp=Number(p.mrp||p.originalPrice||0);
 const discount=price>0&&mrp>price?Math.round((1-price/mrp)*100):0;
 return <article className="feed-card"><Link className="feed-link" to={'/product/'+p.id}><div className="feed-image"><img loading="lazy" src={image} alt={p.name}/></div><span className="feed-name">{t(p.name)}</span><strong className="feed-price">{price>0?formatPrice(price):t('Get a quote')}</strong>{discount>0&&<span className="feed-offer"><del>{formatPrice(mrp)}</del> {discount}% off</span>}</Link>{showWishlist&&<button type="button" className="feed-heart" aria-label={`${saved?'Remove':'Save'} ${p.name}`} onClick={()=>setSaved(toggleWishlist({id:p.id,name:p.name,image,price:p.price,categoryName:p.categoryName}))}><Heart size={18} fill={saved?'currentColor':'none'}/></button>}</article>;
}
