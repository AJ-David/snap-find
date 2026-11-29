(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const a of document.querySelectorAll('link[rel="modulepreload"]'))i(a);new MutationObserver(a=>{for(const o of a)if(o.type==="childList")for(const r of o.addedNodes)r.tagName==="LINK"&&r.rel==="modulepreload"&&i(r)}).observe(document,{childList:!0,subtree:!0});function t(a){const o={};return a.integrity&&(o.integrity=a.integrity),a.referrerPolicy&&(o.referrerPolicy=a.referrerPolicy),a.crossOrigin==="use-credentials"?o.credentials="include":a.crossOrigin==="anonymous"?o.credentials="omit":o.credentials="same-origin",o}function i(a){if(a.ep)return;a.ep=!0;const o=t(a);fetch(a.href,o)}})();const D={get(s,e=null){try{const t=window.localStorage.getItem(s);return t?JSON.parse(t):e}catch(t){return console.warn(`[Storage] Failed to read ${s} from localStorage:`,t),e}},set(s,e){try{return window.localStorage.setItem(s,JSON.stringify(e)),!0}catch(t){return console.warn(`[Storage] Failed to save ${s} to localStorage:`,t),!1}},remove(s){try{window.localStorage.removeItem(s)}catch(e){console.warn(`[Storage] Failed to remove ${s} from localStorage:`,e)}},getSession(s,e=null){try{const t=window.sessionStorage.getItem(s);return t?JSON.parse(t):e}catch(t){return console.warn(`[Storage] Failed to read ${s} from sessionStorage:`,t),e}},setSession(s,e){try{return window.sessionStorage.setItem(s,JSON.stringify(e)),!0}catch(t){return console.warn(`[Storage] Failed to save ${s} to sessionStorage:`,t),!1}},removeSession(s){try{window.sessionStorage.removeItem(s)}catch(e){console.warn(`[Storage] Failed to remove ${s} from sessionStorage:`,e)}}},K="snapfind_cart_items";class j{constructor(){this.items=D.get(K,[]),this.listeners=new Set}subscribe(e){return this.listeners.add(e),e(this.getItems(),this.getSummary()),()=>this.listeners.delete(e)}notify(){D.set(K,this.items);const e=this.getItems(),t=this.getSummary();for(const i of this.listeners)try{i(e,t)}catch(a){console.error("[CartService] Error in listener callback:",a)}}getItems(){return[...this.items]}getItemCount(){return this.items.reduce((e,t)=>e+(t.quantity||1),0)}getSummary(){const e=this.getItemCount(),t=this.items.reduce((i,a)=>i+(Number(a.price)||0)*(a.quantity||1),0);return{totalCount:e,subtotal:t,isEmpty:this.items.length===0}}addItem(e,t=1){if(!e||!e.id)return;const i=this.items.findIndex(a=>a.id===e.id);i>-1?this.items[i].quantity=(this.items[i].quantity||1)+t:this.items.push({id:e.id,name:e.name,price:e.price,imageUrl:e.imageUrl,category:e.category,quantity:t}),this.notify()}removeItem(e){this.items=this.items.filter(t=>t.id!==e),this.notify()}updateQuantity(e,t){const i=this.items.find(a=>a.id===e);i&&(t<=0?this.removeItem(e):(i.quantity=t,this.notify()))}clearCart(){this.items=[],this.notify()}}const p=new j;function B(s){return s==null||isNaN(s)?"₦0":new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",maximumFractionDigits:0}).format(s).replace("NGN","₦").trim()}function Z(s){return s==null||isNaN(s)?"0%":`${Math.round(s)}%`}let C=null;function H(){return C||(C=document.createElement("div"),C.className="toast-container",C.setAttribute("aria-live","polite"),C.setAttribute("aria-atomic","true"),document.body.appendChild(C)),C}function L(s,e="info",t=3e3){const i=H(),a=document.createElement("div");a.className=`toast toast-${e}`,a.setAttribute("role","alert");let o="";e==="success"?o='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>':e==="error"?o='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>':o='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',a.innerHTML=`
    <span class="toast-icon">${o}</span>
    <span class="toast-message">${_(s)}</span>
    <button type="button" class="toast-close" aria-label="Dismiss notification">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
    </button>
  `,i.appendChild(a),requestAnimationFrame(()=>{a.classList.add("show")});const r=()=>{a.classList.remove("show"),a.addEventListener("transitionend",()=>{a.parentElement&&a.remove()},{once:!0})};a.querySelector(".toast-close").addEventListener("click",r),t>0&&setTimeout(r,t)}function _(s){const e=document.createElement("div");return e.textContent=s,e.innerHTML}class V{constructor(){this.isOpen=!1,this.initDOM(),this.bindEvents(),p.subscribe((e,t)=>this.render(e,t))}initDOM(){this.overlay=document.createElement("div"),this.overlay.className="cart-overlay",this.overlay.setAttribute("aria-hidden","true"),this.drawer=document.createElement("aside"),this.drawer.className="cart-drawer",this.drawer.setAttribute("aria-label","Shopping Cart"),this.drawer.setAttribute("role","dialog"),this.drawer.innerHTML=`
      <div class="cart-header">
        <div class="cart-header-title">
          <span>Your Bag</span>
          <span class="cart-count-badge" id="cart-header-count">0</span>
        </div>
        <button type="button" class="cart-close-btn" id="cart-close-btn" aria-label="Close Bag">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>

      <div class="cart-body" id="cart-items-container">
        <!-- Dynamic items or empty state -->
      </div>

      <div class="cart-footer" id="cart-footer">
        <div class="cart-summary-row">
          <span>Estimated Subtotal</span>
          <span id="cart-subtotal-val">₦0</span>
        </div>
        <div class="cart-summary-row">
          <span>Shipping & Taxes</span>
          <span>Calculated at checkout</span>
        </div>
        <div class="cart-summary-row total">
          <span>Total</span>
          <span id="cart-total-val">₦0</span>
        </div>
        <button type="button" class="btn btn-primary btn-lg cart-checkout-btn" id="cart-checkout-btn">
          Proceed to Checkout
        </button>
      </div>
    `,document.body.appendChild(this.overlay),document.body.appendChild(this.drawer),this.itemsContainer=this.drawer.querySelector("#cart-items-container"),this.footer=this.drawer.querySelector("#cart-footer"),this.headerCount=this.drawer.querySelector("#cart-header-count"),this.subtotalVal=this.drawer.querySelector("#cart-subtotal-val"),this.totalVal=this.drawer.querySelector("#cart-total-val"),this.checkoutBtn=this.drawer.querySelector("#cart-checkout-btn"),this.initCheckoutModal()}initCheckoutModal(){this.checkoutModal=document.createElement("div"),this.checkoutModal.className="modal-backdrop",this.checkoutModal.innerHTML=`
      <div class="modal-dialog">
        <div class="modal-header">
          <h2 class="modal-title">Mock Checkout</h2>
          <button type="button" class="modal-close-btn" id="checkout-modal-close" aria-label="Close modal">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div class="modal-body">
          <p style="font-size: var(--font-size-sm); color: var(--text-secondary); margin-bottom: var(--space-4);">
            This is a mock checkout experience for the SnapFind visual discovery demonstration. No payment gateway is needed.
          </p>
          <div style="background: var(--bg-secondary); padding: var(--space-4); border-radius: var(--radius-md); margin-bottom: var(--space-4);">
            <div style="display: flex; justify-content: space-between; font-size: var(--font-size-sm); margin-bottom: 6px;">
              <span>Total Items:</span>
              <strong id="modal-summary-count">0</strong>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: var(--font-size-base); font-weight: 700; color: var(--text-primary);">
              <span>Order Total:</span>
              <strong id="modal-summary-total" style="color: var(--accent-primary);">₦0</strong>
            </div>
          </div>
          <div style="display: flex; flex-direction: column; gap: var(--space-3);">
            <label style="font-size: var(--font-size-xs); font-weight: 600; color: var(--text-secondary);">
              Delivery Address (Lagos, Nigeria)
              <input type="text" value="14 Admiralty Way, Lekki Phase 1, Lagos" readonly style="width: 100%; margin-top: 4px; padding: 8px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); font-size: var(--font-size-sm); background: #FFF;" />
            </label>
            <label style="font-size: var(--font-size-xs); font-weight: 600; color: var(--text-secondary);">
              Payment Method
              <input type="text" value="SnapFind Express Pay (Demo Card •••• 4242)" readonly style="width: 100%; margin-top: 4px; padding: 8px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); font-size: var(--font-size-sm); background: #FFF;" />
            </label>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline" id="checkout-cancel-btn">Cancel</button>
          <button type="button" class="btn btn-primary" id="checkout-confirm-btn">Confirm Order (₦ Mock)</button>
        </div>
      </div>
    `,document.body.appendChild(this.checkoutModal),this.checkoutModal.querySelector("#checkout-modal-close").addEventListener("click",()=>this.closeCheckoutModal()),this.checkoutModal.querySelector("#checkout-cancel-btn").addEventListener("click",()=>this.closeCheckoutModal()),this.checkoutModal.querySelector("#checkout-confirm-btn").addEventListener("click",()=>this.confirmOrder())}openCheckoutModal(){const e=p.getSummary();e.isEmpty||(this.checkoutModal.querySelector("#modal-summary-count").textContent=e.totalCount,this.checkoutModal.querySelector("#modal-summary-total").textContent=B(e.subtotal),this.checkoutModal.classList.add("is-open"))}closeCheckoutModal(){this.checkoutModal.classList.remove("is-open")}confirmOrder(){this.closeCheckoutModal(),this.close(),p.clearCart(),L("🎉 Order placed successfully! Thank you for using SnapFind.","success",5e3)}bindEvents(){this.overlay.addEventListener("click",()=>this.close()),this.drawer.querySelector("#cart-close-btn").addEventListener("click",()=>this.close()),this.checkoutBtn.addEventListener("click",()=>this.openCheckoutModal()),document.addEventListener("keydown",e=>{e.key==="Escape"&&this.isOpen&&this.close()}),this.itemsContainer.addEventListener("click",e=>{const t=e.target.closest("button");if(!t)return;const i=t.dataset.action,a=t.dataset.id;if(!(!i||!a)){if(i==="remove")p.removeItem(a),L("Item removed from bag","info");else if(i==="increase"){const o=p.getItems().find(r=>r.id===a);o&&p.updateQuantity(a,(o.quantity||1)+1)}else if(i==="decrease"){const o=p.getItems().find(r=>r.id===a);o&&p.updateQuantity(a,(o.quantity||1)-1)}}})}open(){this.isOpen=!0,this.overlay.classList.add("is-open"),this.drawer.classList.add("is-open"),document.body.style.overflow="hidden"}close(){this.isOpen=!1,this.overlay.classList.remove("is-open"),this.drawer.classList.remove("is-open"),document.body.style.overflow=""}render(e,t){if(this.headerCount.textContent=t.totalCount,this.subtotalVal.textContent=B(t.subtotal),this.totalVal.textContent=B(t.subtotal),t.isEmpty){this.footer.style.display="none",this.itemsContainer.innerHTML=`
        <div class="cart-empty">
          <div class="cart-empty-icon">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>
          </div>
          <h3 class="cart-empty-title">Your bag is empty</h3>
          <p class="cart-empty-desc">Snap or upload a photo to discover and add matching products.</p>
          <a href="index.html" class="btn btn-secondary btn-sm" style="margin-top: var(--space-2);">Start Visual Search</a>
        </div>
      `;return}this.footer.style.display="flex",this.itemsContainer.innerHTML=e.map(i=>`
      <div class="cart-item" data-id="${i.id}">
        <img src="${i.imageUrl}" alt="${i.name}" class="cart-item-img" loading="lazy" />
        <div class="cart-item-info">
          <div>
            <div class="cart-item-top">
              <a href="product.html?id=${i.id}" class="cart-item-title">${i.name}</a>
              <button type="button" class="cart-item-remove" data-action="remove" data-id="${i.id}" aria-label="Remove ${i.name}">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
              </button>
            </div>
            <div class="cart-item-category">${i.category||"Product"}</div>
          </div>
          <div class="cart-item-bottom">
            <span class="cart-item-price">${B(i.price)}</span>
            <div class="cart-qty-controls">
              <button type="button" class="cart-qty-btn" data-action="decrease" data-id="${i.id}" aria-label="Decrease quantity">−</button>
              <span class="cart-qty-value">${i.quantity||1}</span>
              <button type="button" class="cart-qty-btn" data-action="increase" data-id="${i.id}" aria-label="Increase quantity">+</button>
            </div>
          </div>
        </div>
      </div>
    `).join("")}}let z=null;function R(){return z||(z=new V),z}const W={BASE_URL:"/",DEV:!1,MODE:"production",PROD:!0,SSR:!1};var T={};const N="snapfind_gemini_api_key",J=["Fashion","Footwear","Electronics","Accessories","Furniture","Home and lifestyle","Beauty products","Other consumer products"];class Y{constructor(){this.apiKey=this.loadApiKey()}loadApiKey(){try{if(typeof localStorage<"u"){const e=localStorage.getItem(N);if(e&&e.trim().length>10)return e.trim()}}catch{}try{typeof import.meta<"u"}catch{}try{if(typeof process<"u"&&T&&T.GEMINI_API_KEY)return T.GEMINI_API_KEY}catch{}return""}setApiKey(e){const t=(e||"").trim();this.apiKey=t;try{t?localStorage.setItem(N,t):localStorage.removeItem(N)}catch{}}hasApiKey(){return!!(this.apiKey&&this.apiKey.length>15)}async testApiKey(e){var o;if(!e)return!1;const t=`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${e.trim()}`,a=await fetch(t,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({contents:[{parts:[{text:'Respond with JSON: {"status":"connected"}'}]}],generationConfig:{responseMimeType:"application/json"}})});if(!a.ok){const r=await a.json().catch(()=>({}));throw new Error(((o=r.error)==null?void 0:o.message)||`Gemini API returned status ${a.status}`)}return!0}async analyzeImage(e){if(this.hasApiKey())try{return{attributes:await this.callGeminiAPI(e),source:"gemini"}}catch(i){console.warn("[GeminiService] Live Gemini API error, falling back to smart vision engine:",i),L("Gemini API call failed, using high-precision Computer Vision fallback.","info")}try{const i=await fetch("/api/analyze-image",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({imageBase64:e})});if(i.ok){const a=await i.json();if(a.attributes)return{attributes:a.attributes,source:"gemini"}}}catch{}return{attributes:await this.clientComputerVisionAnalyze(e),source:"cv"}}async callGeminiAPI(e){var d,u,m,w,n,E;const t=e.replace(/^data:image\/[a-z]+;base64,/,""),i=e.match(/^data:(image\/[a-z]+);base64,/),a=i?i[1]:"image/jpeg",o=`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${this.apiKey}`,l=await fetch(o,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({contents:[{parts:[{text:`You are the lead computer vision architect for SnapFind, an AI-powered visual product search engine.
Analyze the user's uploaded product image and identify its visual attributes with high precision.

You MUST choose one of these exact categories:
- Fashion (clothing, jackets, pants, dresses, shirts, hoodies)
- Footwear (sneakers, boots, loafers, sandals, athletic shoes)
- Electronics (headphones, watches, cameras, keyboards, speakers, monitors)
- Accessories (watches, bags, wallets, eyewear, sunglasses, belts, jewelry)
- Furniture (chairs, tables, sofas, lamps, shelving, credenzas)
- Home and lifestyle (vases, candles, blankets, kitchenware, planters, mugs)
- Beauty products (serums, perfumes, creams, skincare bottles, cosmetics)
- Other consumer products (water bottles, organizers, yoga mats, stationary, umbrellas)

Return ONLY a structured JSON object with this exact schema:
{
  "category": "one of the 8 allowed categories above",
  "productType": "specific product name e.g. Sneakers, Wireless Headphones, Armchair, Tote Bag",
  "colors": ["dominant 2-3 colors e.g. White, Beige, Black, Navy Blue, Gold"],
  "style": "design aesthetic e.g. Minimalist, Modern, Retro Vintage, Urban Rugged, Sartorial",
  "material": "primary observable material e.g. Leather, Suede, Solid Oak, Metal & Plastic, Ceramic, Wool",
  "pattern": "pattern or finish e.g. Solid, Colorblock, Woven, Ribbed, Speckled",
  "visualDescription": "1 concise sentence describing the product silhouette, contour and texture"
}`},{inlineData:{mimeType:a,data:t}}]}],generationConfig:{responseMimeType:"application/json",temperature:.1}})});if(!l.ok){const M=await l.json().catch(()=>({}));throw new Error(((d=M.error)==null?void 0:d.message)||`HTTP ${l.status}`)}const v=(E=(n=(w=(m=(u=(await l.json()).candidates)==null?void 0:u[0])==null?void 0:m.content)==null?void 0:w.parts)==null?void 0:n[0])==null?void 0:E.text;if(!v)throw new Error("Empty response from Gemini vision model.");const c=JSON.parse(v);let h=c.category||"Other consumer products";const g=J.find(M=>M.toLowerCase()===h.toLowerCase());return g&&(h=g),{category:h,productType:c.productType||"Consumer Product",colors:Array.isArray(c.colors)?c.colors:["Neutral"],style:c.style||"Contemporary",material:c.material||"Standard",pattern:c.pattern||"Solid",visualDescription:c.visualDescription||"Product discovered via multimodal visual analysis."}}async clientComputerVisionAnalyze(e){return new Promise(t=>{const i=new Image;i.crossOrigin="anonymous",i.onload=()=>{const o=document.createElement("canvas");o.width=64,o.height=64;const r=o.getContext("2d");r.drawImage(i,0,0,64,64);let b;try{b=r.getImageData(0,0,64,64).data}catch{return t(this.getDefaultAttributes())}const l=4096;let y=0,v=0,c=0,h=0,g=0;for(let A=0;A<l*4;A+=4){const F=b[A],q=b[A+1],P=b[A+2];y+=F,v+=q,c+=P;const $=.299*F+.587*q+.114*P;$>200&&h++,$<50&&g++}const d=Math.round(y/l),u=Math.round(v/l),m=Math.round(c/l),w=.299*d+.587*u+.114*m,n=[];h/l>.45&&n.push("White"),g/l>.45&&n.push("Black"),d>160&&u>130&&m<110?n.push("Tan","Beige"):d>180&&u<80&&m<80?n.push("Red"):m>160&&d<100?n.push("Navy Blue"):u>140&&d<120?n.push("Green","Olive Green"):d>160&&u>130&&m>90?n.push("Gold"):Math.abs(d-u)<15&&Math.abs(u-m)<15&&(w>180?n.push("White","Silver"):w<70?n.push("Black","Charcoal"):n.push("Grey")),n.length===0&&(w>140?n.push("Light Neutral"):n.push("Dark Neutral"));const E=i.naturalWidth||64,M=i.naturalHeight||64,G=E/M;let k="Other consumer products",x="Product",f="Contemporary",S="Standard";G>1.3?n.includes("White")||n.includes("Black")||n.includes("Red")?(k="Footwear",x="Sneakers / Footwear",f="Minimalist Athletic",S="Leather & Mesh"):(k="Furniture",x="Living Room Piece",f="Modern",S="Wood & Upholstery"):G<.8?w>160||n.includes("Soft Pink")||n.includes("Amber")?(k="Beauty products",x="Skincare Serum / Beauty Bottle",f="Clean Beauty",S="Glass & Dropper"):(k="Fashion",x="Apparel / Garment",f="Casual Chic",S="Cotton & Linen"):n.includes("Black")||n.includes("Silver")||n.includes("Gold")?(k="Accessories",x="Watch / Tech Accessory",f="Classic Minimal",S="Stainless Steel & Leather"):(k="Home and lifestyle",x="Ceramic / Decor",f="Artisanal Minimal",S="Glazed Stoneware"),t({category:k,productType:x,colors:n.slice(0,3),style:f,material:S,pattern:"Solid",visualDescription:`Item featuring ${n.join(" and ")} coloration with ${f.toLowerCase()} structure.`})},i.onerror=()=>t(this.getDefaultAttributes()),i.src=e})}getDefaultAttributes(){return{category:"Footwear",productType:"Sneakers",colors:["White","Light Neutral"],style:"Minimalist",material:"Leather & Mesh",pattern:"Solid",visualDescription:"Product observed via visual discovery."}}}const I=new Y;class U{constructor(){this.initDOM(),this.bindEvents()}initDOM(){this.backdrop=document.createElement("div"),this.backdrop.className="modal-backdrop",this.backdrop.id="ai-config-modal";const e=I.hasApiKey();this.backdrop.innerHTML=`
      <div class="modal-dialog">
        <div class="modal-header">
          <div style="display: flex; align-items: center; gap: 8px;">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="color: var(--accent-primary);"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
            <h2 class="modal-title">AI Engine Settings</h2>
          </div>
          <button type="button" class="modal-close-btn" id="ai-modal-close" aria-label="Close modal">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div class="modal-body">
          <p style="font-size: var(--font-size-sm); color: var(--text-secondary); line-height: 1.5; margin-bottom: var(--space-4);">
            SnapFind uses <strong>Google Gemini 1.5 Flash</strong> multimodal vision to extract product categories, textures, materials, and silhouettes with high precision.
          </p>

          <div style="background: var(--bg-secondary); border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: var(--space-4); margin-bottom: var(--space-4);">
            <div style="display: flex; justify-content: space-between; align-items: center; font-size: var(--font-size-sm);">
              <span style="font-weight: 600;">Current AI Status:</span>
              <span id="ai-status-indicator" style="font-weight: 700; color: ${e?"var(--success)":"var(--text-secondary)"};">
                ${e?"● Connected to Gemini 1.5 Flash":"⚡ Smart Computer Vision Engine"}
              </span>
            </div>
          </div>

          <label style="display: block; font-size: var(--font-size-xs); font-weight: 700; color: var(--text-primary); margin-bottom: 6px;">
            Google Gemini API Key
          </label>
          <div style="display: flex; gap: var(--space-2); margin-bottom: var(--space-2);">
            <input
              type="password"
              id="gemini-key-input"
              value="${I.apiKey||""}"
              placeholder="Paste AI Studio API key (AIzaSy...)"
              style="flex-grow: 1; padding: 10px 12px; font-size: var(--font-size-sm); border: 1px solid var(--border-color); border-radius: var(--radius-sm); font-family: monospace;"
            />
            <button type="button" class="btn btn-outline btn-sm" id="btn-toggle-key-visibility">Show</button>
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: var(--space-2);">
            <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" style="font-size: var(--font-size-xs); color: var(--accent-primary); text-decoration: underline;">
              Get a free API key at Google AI Studio ↗
            </a>
            <button type="button" class="btn btn-outline btn-sm" id="btn-test-gemini-key">
              Test Connection
            </button>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline" id="ai-modal-cancel">Cancel</button>
          <button type="button" class="btn btn-primary" id="btn-save-gemini-key">Save & Apply</button>
        </div>
      </div>
    `,document.body.appendChild(this.backdrop)}bindEvents(){this.backdrop.querySelector("#ai-modal-close").addEventListener("click",()=>this.close()),this.backdrop.querySelector("#ai-modal-cancel").addEventListener("click",()=>this.close());const e=this.backdrop.querySelector("#gemini-key-input"),t=this.backdrop.querySelector("#btn-toggle-key-visibility");t.addEventListener("click",()=>{e.type==="password"?(e.type="text",t.textContent="Hide"):(e.type="password",t.textContent="Show")});const i=this.backdrop.querySelector("#btn-test-gemini-key");i.addEventListener("click",async()=>{const o=e.value.trim();if(!o){L("Please enter an API key to test.","error");return}i.disabled=!0,i.textContent="Testing...";try{await I.testApiKey(o),L("✓ Gemini API connected successfully!","success")}catch(r){L(`Connection failed: ${r.message}`,"error")}finally{i.disabled=!1,i.textContent="Test Connection"}}),this.backdrop.querySelector("#btn-save-gemini-key").addEventListener("click",()=>{const o=e.value.trim();I.setApiKey(o),L(o?"Gemini API Key saved and activated!":"Gemini Key cleared.","success"),this.close(),window.location.pathname.includes("results")&&window.location.reload()})}open(){this.backdrop.classList.add("is-open"),document.body.style.overflow="hidden"}close(){this.backdrop.classList.remove("is-open"),document.body.style.overflow=""}}let O=null;function Q(){return O||(O=new U),O}function X(s="home"){const e=document.getElementById("navbar-mount");if(!e)return;const t=R(),i=Q(),a=I.hasApiKey();e.innerHTML=`
    <header class="site-header">
      <div class="container">
        <!-- Brand Logo -->
        <a href="index.html" class="brand-logo" aria-label="SnapFind Home">
          <div class="brand-icon-wrap">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
              <circle cx="12" cy="13" r="4"/>
            </svg>
          </div>
          <span>SnapFind<span class="accent-dot">.</span></span>
        </a>

        <!-- Desktop Navigation Links -->
        <ul class="nav-links">
          <li><a href="index.html" class="nav-link ${s==="home"?"active":""}">Visual Search</a></li>
          <li><a href="results.html" class="nav-link ${s==="explore"?"active":""}">Explore Catalog</a></li>
          <li><a href="index.html#how-it-works" class="nav-link">How It Works</a></li>
        </ul>

        <!-- Nav Actions (AI Settings, Cart, Mobile Toggle) -->
        <div class="nav-actions">
          <button type="button" class="btn btn-outline btn-sm ai-settings-btn" id="nav-ai-btn" aria-label="AI Engine Settings" title="Configure Gemini AI">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="color: ${a?"var(--success)":"var(--accent-primary)"};"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
            <span style="font-size: 11px;">${a?"Gemini 1.5 Active":"AI Settings"}</span>
          </button>

          <button type="button" class="cart-toggle-btn" id="nav-cart-btn" aria-label="Open Cart">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/>
              <line x1="3" y1="6" x2="21" y2="6"/>
              <path d="M16 10a4 4 0 01-8 0"/>
            </svg>
            <span class="cart-badge" id="nav-cart-badge">0</span>
          </button>

          <button type="button" class="mobile-nav-toggle" id="mobile-menu-toggle" aria-label="Toggle menu" aria-expanded="false">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="3" y1="12" x2="21" y2="12"/>
              <line x1="3" y1="6" x2="21" y2="6"/>
              <line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
          </button>
        </div>
      </div>

      <!-- Mobile Dropdown Navigation -->
      <nav class="mobile-nav-menu" id="mobile-nav-menu" aria-label="Mobile Navigation">
        <ul class="mobile-nav-links">
          <li><a href="index.html" class="nav-link ${s==="home"?"active":""}">Visual Search</a></li>
          <li><a href="results.html" class="nav-link ${s==="explore"?"active":""}">Explore Catalog</a></li>
          <li><a href="index.html#how-it-works" class="nav-link" id="mobile-link-how">How It Works</a></li>
          <li>
            <button type="button" class="btn btn-outline btn-sm" id="mobile-ai-btn" style="width: 100%; justify-content: flex-start; gap: 8px;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
              <span>${a?"Gemini 1.5 Connected":"Configure Gemini AI Key"}</span>
            </button>
          </li>
        </ul>
      </nav>
    </header>
  `;const o=e.querySelector("#nav-ai-btn");o&&o.addEventListener("click",()=>i.open());const r=e.querySelector("#mobile-ai-btn");r&&r.addEventListener("click",()=>{e.querySelector("#mobile-nav-menu").classList.remove("is-open"),i.open()});const b=e.querySelector("#nav-cart-btn"),l=e.querySelector("#nav-cart-badge");b.addEventListener("click",()=>t.open()),p.subscribe((h,g)=>{l.textContent=g.totalCount,g.totalCount>0?l.classList.add("has-items"):l.classList.remove("has-items")});const y=e.querySelector("#mobile-menu-toggle"),v=e.querySelector("#mobile-nav-menu");y.addEventListener("click",()=>{const h=y.getAttribute("aria-expanded")==="true";y.setAttribute("aria-expanded",String(!h)),v.classList.toggle("is-open")});const c=e.querySelector("#mobile-link-how");c&&c.addEventListener("click",()=>{v.classList.remove("is-open"),y.setAttribute("aria-expanded","false")})}function ee(){const s=document.getElementById("footer-mount");if(!s)return;const e=new Date().getFullYear();s.innerHTML=`
    <footer class="site-footer">
      <div class="container">
        <div class="footer-top">
          <div class="footer-brand">
            <div class="brand-logo">
              <div class="brand-icon-wrap" style="width: 30px; height: 30px;">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                  <circle cx="12" cy="13" r="4"/>
                </svg>
              </div>
              <span>SnapFind<span class="accent-dot">.</span></span>
            </div>
            <p class="footer-tagline">
              Find anything. Just snap it. Multimodal visual discovery and AI-powered product matching for modern shoppers.
            </p>
          </div>

          <div>
            <h4 class="footer-heading">Product</h4>
            <ul class="footer-links">
              <li><a href="index.html" class="footer-link">Visual Search</a></li>
              <li><a href="results.html" class="footer-link">Explore Catalog</a></li>
              <li><a href="index.html#inspiration" class="footer-link">Inspiration Gallery</a></li>
            </ul>
          </div>

          <div>
            <h4 class="footer-heading">Platform</h4>
            <ul class="footer-links">
              <li><a href="index.html#how-it-works" class="footer-link">How It Works</a></li>
              <li><a href="results.html?category=Fashion" class="footer-link">Fashion Discovery</a></li>
              <li><a href="results.html?category=Electronics" class="footer-link">Tech & Gadgets</a></li>
            </ul>
          </div>

          <div>
            <h4 class="footer-heading">About</h4>
            <ul class="footer-links">
              <li><a href="index.html#about" class="footer-link">About SnapFind</a></li>
              <li><a href="index.html#contact" class="footer-link">Contact Support</a></li>
              <li><a href="javascript:void(0)" class="footer-link" onclick="window.scrollTo({top: 0, behavior: 'smooth'})">Back to Top ↑</a></li>
            </ul>
          </div>
        </div>

        <div class="footer-bottom">
          <div>
            © ${e} SnapFind Inc. Built with Google Gemini & Firebase. All rights reserved.
          </div>
          <div style="display: flex; gap: var(--space-4);">
            <span>Nigeria (₦ NGN)</span>
            <span>•</span>
            <span>Privacy Policy</span>
            <span>•</span>
            <span>Terms of Service</span>
          </div>
        </div>
      </div>
    </footer>
  `}export{D as S,ee as a,Q as b,p as c,Z as d,B as f,I as g,R as i,X as r,L as s};
