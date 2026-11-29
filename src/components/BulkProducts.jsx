import React, { useState } from 'react';
import api, { errorMessage } from '../api/axiosConfig';
import './BulkProducts.css';

const headers = ['name','category','price','description','imageUrl'];
const key = v => String(v ?? '').trim().toLowerCase();
export function parseCSV(text) {
  const rows = []; let row = [], field = '', quoted = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i=0;i<text.length;i++) {
    const c=text[i];
    if(c==='"') { if(quoted && text[i+1]==='"') {field+='"';i++;} else quoted=!quoted; }
    else if(!quoted && c===',') {row.push(field);field='';}
    else if(!quoted && (c==='\n'||c==='\r')) {if(c==='\r'&&text[i+1]==='\n')i++;row.push(field);rows.push(row);row=[];field='';}
    else field+=c;
  }
  if(quoted) throw Error('Unclosed CSV quotation');
  row.push(field);rows.push(row);return rows.filter(r=>r.some(v=>String(v).trim()));
}
const imageExists = path => new Promise(resolve => {const img=new Image();img.onload=()=>resolve(true);img.onerror=()=>resolve(false);img.src=path;});
export default function BulkProducts({ categories, products, onChanged }) {
  const [rows,setRows]=useState([]), [message,setMessage]=useState(''), [busy,setBusy]=useState(false), [progress,setProgress]=useState(0);
  async function read(file) {
    if(!file)return;setBusy(true);setRows([]);setMessage('Reading catalogue…');setProgress(0);
    try {
      let data;
      if(/\.xlsx$/i.test(file.name)) {const {default: ExcelJS}=await import('exceljs');const wb=new ExcelJS.Workbook();await wb.xlsx.load(await file.arrayBuffer());data=[];wb.worksheets[0].eachRow({includeEmpty:false},r=>data.push(r.values.slice(1).map(v=>typeof v==='object'&&v!==null? v.text??v.result??'':v??'')));}
      else if(/\.csv$/i.test(file.name)) data=parseCSV(await file.text());else throw Error('Choose CSV or XLSX');
      const columns=data.shift()?.map(key)||[];if(headers.some(h=>!columns.includes(key(h))))throw Error('Required columns: '+headers.join(', '));
      if(data.length>1000)throw Error('Maximum 1,000 rows per import');
      const seen=new Set(products.map(p=>key(p.name)));const paths=new Set();const result=[];
      for(const [i,r] of data.entries()) {
        const get=h=>String(r[columns.indexOf(key(h))]??'').trim();const name=get('name'), category=categories.find(c=>key(c.name)===key(get('category'))), price=Number(get('price')), imageUrl=get('imageUrl'), description=get('description');const errors=[];
        if(name.length<2||name.length>180)errors.push('Invalid name');if(seen.has(key(name)))errors.push('Duplicate name');seen.add(key(name));
        if(!category)errors.push('Unknown category');if(!get('price')||!Number.isFinite(price)||price<=0)errors.push('Invalid price');if(description.length>2000)errors.push('Description too long');
        if(!/^\/products\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(webp|jpg|jpeg|png)$/i.test(imageUrl))errors.push('Invalid local image path');else if(paths.has(imageUrl))errors.push('Repeated image path');paths.add(imageUrl);
        const images=get("images").split("|").map(s=>s.trim()).filter(Boolean); if(images.length>12||images.some(p=>!/^\/products\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(webp|jpg|jpeg|png)$/i.test(p)))errors.push("Invalid gallery paths");
        result.push({line:i+2,body:{name,categoryId:category?.id,price,description,imageUrl,images,brand:get("brand"),model:get("model"),color:get("color"),variantGroup:get("variantGroup")},category:get('category'),errors,status:'Pending'});
      }
      for(let i=0;i<result.length;i+=20)await Promise.all(result.slice(i,i+20).map(async r=>{if(!r.errors.length&&!(await Promise.all([r.body.imageUrl,...r.body.images].map(imageExists))).every(Boolean))r.errors.push('Local image missing or unreadable');}));
      setRows(result);setMessage('Preview ready. Confirm product identity and image match before importing.');
    }catch(e){setMessage(e.message);}finally{setBusy(false);}
  }
  async function upload(){if(!window.confirm('Import valid pending products into MySQL?'))return;setBusy(true);let done=0;const next=rows.map(r=>({...r}));const pending=next.filter(r=>!r.errors.length&&r.status==='Pending');
    try {await api.post('/products/bulk',{products:pending.map(r=>r.body)});
      pending.forEach(r=>r.status='Imported');setProgress(pending.length);setRows([...next]);setMessage('Import finished. All valid rows saved.');
    }catch(e){setMessage(errorMessage(e));}finally{setBusy(false);onChanged?.();}}
  const valid=rows.filter(r=>!r.errors.length&&r.status==='Pending').length;
  return <section className="bulk-products"><h3>Bulk product upload</h3><p>Import up to 1,000 products from CSV or Excel. Copy exact product photos into public/products first.</p><a href="/catalogue-template.csv" download>Download CSV template</a><label>Choose catalogue <input type="file" accept=".csv,.xlsx" disabled={busy} onChange={e=>read(e.target.files[0])}/></label><p role="status">{message} {busy&&progress>0?`Processed ${progress}`:''}</p>{rows.length>0&&<><p>{rows.length} rows · {valid} ready · {rows.filter(r=>r.errors.length).length} invalid · {rows.filter(r=>r.status==='Imported').length} imported</p><button className="ap-add" disabled={busy||!valid} onClick={upload}>Import {valid} valid products</button><div className="bulk-preview"><table><thead><tr><th>Row</th><th>Product</th><th>Category</th><th>Price</th><th>Image path</th><th>Result</th></tr></thead><tbody>{rows.map(r=><tr key={r.line}><td>{r.line}</td><td>{r.body.name}</td><td>{r.category}</td><td>{r.body.price}</td><td>{!r.errors.length && <img loading="lazy" src={r.body.imageUrl} alt={r.body.name} width="48" height="48" style={{objectFit:"contain"}} />} {r.body.imageUrl}</td><td>{r.errors.join('; ')||r.status}</td></tr>)}</tbody></table></div></>}</section>;
}
