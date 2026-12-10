import {lazy,Suspense} from 'react'
import {createRoot} from 'react-dom/client'
import './styles.css'
import './products/products.css'
const LegacyApp=lazy(()=>import('./LegacyApp'))
const IdentityApp=lazy(()=>import('./IdentityApp').then(m=>({default:m.IdentityApp})))
const ProductApp=lazy(()=>import('./products/ProductApp'))
const base=import.meta.env.BASE_URL
const path=location.pathname.slice(base.length).replace(/index\.html$/,'').replace(/\/$/,'')
const params=new URLSearchParams(location.search)
const tool=params.get('tool')??''
const legacy=params.has('incoming')||!!tool&&!['id-tools','card-scan','qr-tool','email-sig','vcard-tool','avatar-opt'].includes(tool)
const cards=path==='cards'||!!tool&&['id-tools','card-scan','qr-tool','email-sig','vcard-tool','avatar-opt'].includes(tool)
createRoot(document.getElementById('root')!).render(<Suspense fallback={<p role="status" className="product-loading">…</p>}>{legacy?<LegacyApp/>:cards?<IdentityApp/>:<ProductApp product={path==='imagebatch'?'imagebatch':path==='docprep'?'docprep':path==='questionprep'?'questionprep':'hub'}/>}</Suspense>)
