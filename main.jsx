import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { motion } from 'framer-motion';
import { AlertTriangle, BarChart3, Beer, CreditCard, DollarSign, Lock, Package, Plus, Receipt, RotateCcw, Save, Search, ShoppingCart, Trash2, Users } from 'lucide-react';
import './style.css';

const LOGO = '/logo-san-patricio.png';
const productosBase = [
  { id: 1, code: '780001', name: 'Pan hallulla', category: 'Panadería', stock: 45, min: 10, cost: 120, price: 250, ageRestricted: false, expiry: '2026-06-05' },
  { id: 2, code: '780002', name: 'Leche 1L', category: 'Abarrotes', stock: 22, min: 8, cost: 850, price: 1250, ageRestricted: false, expiry: '2026-06-15' },
  { id: 3, code: '780003', name: 'Cerveza Lager 470cc', category: 'Botillería', stock: 80, min: 24, cost: 650, price: 1100, ageRestricted: true, expiry: '2027-02-10' },
  { id: 4, code: '780004', name: 'Vino tinto 750cc', category: 'Botillería', stock: 18, min: 12, cost: 2300, price: 3990, ageRestricted: true, expiry: '2028-01-01' },
  { id: 5, code: '780005', name: 'Papas fritas', category: 'Snacks', stock: 9, min: 10, cost: 700, price: 1290, ageRestricted: false, expiry: '2026-08-20' }
];
const clientesBase = [{ id: 1, name: 'Cliente general', points: 0, vip: false }, { id: 2, name: 'María González', points: 320, vip: true }];
const money = v => new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(v || 0);
const load = (key, fallback) => { try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : fallback; } catch { return fallback; } };

function App() {
  const [products, setProducts] = useState(() => load('sp_products', productosBase));
  const [customers, setCustomers] = useState(() => load('sp_customers', clientesBase));
  const [cart, setCart] = useState(() => load('sp_cart', []));
  const [sales, setSales] = useState(() => load('sp_sales', []));
  const [cashMovements, setCashMovements] = useState(() => load('sp_cash', [{ type: 'Ingreso', detail: 'Apertura de caja', amount: 50000 }]));
  const [active, setActive] = useState('dashboard');
  const [query, setQuery] = useState('');
  const [payment, setPayment] = useState('Efectivo');
  const [customerId, setCustomerId] = useState(1);
  const [newProduct, setNewProduct] = useState({ code: '', name: '', category: 'Abarrotes', stock: 0, min: 5, cost: 0, price: 0, expiry: '' });

  useEffect(() => localStorage.setItem('sp_products', JSON.stringify(products)), [products]);
  useEffect(() => localStorage.setItem('sp_customers', JSON.stringify(customers)), [customers]);
  useEffect(() => localStorage.setItem('sp_cart', JSON.stringify(cart)), [cart]);
  useEffect(() => localStorage.setItem('sp_sales', JSON.stringify(sales)), [sales]);
  useEffect(() => localStorage.setItem('sp_cash', JSON.stringify(cashMovements)), [cashMovements]);

  const stats = useMemo(() => {
    const totalStock = products.reduce((a, p) => a + Number(p.stock), 0);
    const stockValue = products.reduce((a, p) => a + Number(p.stock) * Number(p.cost), 0);
    const todaySales = sales.reduce((a, s) => a + Number(s.total), 0);
    const profit = sales.reduce((a, s) => a + Number(s.profit), 0);
    const critical = products.filter(p => Number(p.stock) <= Number(p.min)).length;
    const alcoholSales = sales.reduce((a, s) => a + s.items.filter(i => i.ageRestricted).reduce((x, i) => x + i.price * i.qty, 0), 0);
    const cash = cashMovements.reduce((a, m) => m.type === 'Ingreso' ? a + Number(m.amount) : a - Number(m.amount), 0) + todaySales;
    return { totalStock, stockValue, todaySales, profit, critical, alcoholSales, cash };
  }, [products, sales, cashMovements]);

  const filteredProducts = products.filter(p => `${p.name} ${p.code} ${p.category}`.toLowerCase().includes(query.toLowerCase()));
  const cartTotal = cart.reduce((a, i) => a + i.price * i.qty, 0);
  const cartProfit = cart.reduce((a, i) => a + (i.price - i.cost) * i.qty, 0);
  const addToCart = product => {
    if (product.stock <= 0) return;
    const exists = cart.find(item => item.id === product.id);
    setCart(exists ? cart.map(item => item.id === product.id ? { ...item, qty: item.qty + 1 } : item) : [...cart, { ...product, qty: 1 }]);
  };
  const finishSale = () => {
    if (!cart.length) return;
    const customer = customers.find(c => c.id === Number(customerId)) || customers[0];
    setSales([{ id: Date.now(), date: new Date().toLocaleString('es-CL'), items: cart, total: cartTotal, profit: cartProfit, payment, customer: customer.name }, ...sales]);
    setProducts(products.map(product => { const sold = cart.find(item => item.id === product.id); return sold ? { ...product, stock: product.stock - sold.qty } : product; }));
    setCustomers(customers.map(c => c.id === customer.id && c.id !== 1 ? { ...c, points: c.points + Math.floor(cartTotal / 1000), vip: c.points + Math.floor(cartTotal / 1000) >= 300 } : c));
    setCart([]); setActive('ventas');
  };
  const addProduct = () => {
    if (!newProduct.name.trim() || !newProduct.code.trim()) return;
    setProducts([...products, { ...newProduct, id: Date.now(), stock: Number(newProduct.stock), min: Number(newProduct.min), cost: Number(newProduct.cost), price: Number(newProduct.price), ageRestricted: newProduct.category === 'Botillería' }]);
    setNewProduct({ code: '', name: '', category: 'Abarrotes', stock: 0, min: 5, cost: 0, price: 0, expiry: '' });
  };
  const resetData = () => { ['sp_products','sp_customers','sp_cart','sp_sales','sp_cash'].forEach(k => localStorage.removeItem(k)); setProducts(productosBase); setCustomers(clientesBase); setCart([]); setSales([]); setCashMovements([{ type: 'Ingreso', detail: 'Apertura de caja', amount: 50000 }]); };
  const nav = [['dashboard', BarChart3, 'Dashboard'], ['pos', ShoppingCart, 'Punto de venta'], ['inventario', Package, 'Inventario'], ['botilleria', Beer, 'Botillería +18'], ['clientes', Users, 'Clientes'], ['caja', DollarSign, 'Caja'], ['ventas', Receipt, 'Ventas']];

  return <div className="app"><div className="bg1"/><div className="bg2"/><div className="layout"><aside className="sidebar"><div className="brand"><img src={LOGO} alt="Logo San Patricio"/><h2>SAN PATRICIO</h2><p>MINIMARKET & BOTILLERÍA</p></div><nav>{nav.map(([id, Icon, label]) => <button key={id} onClick={() => setActive(id)} className={active === id ? 'active' : ''}><Icon size={20}/>{label}</button>)}</nav><div className="user"><Lock/><b>Administrador</b><small>Guardado automático activo</small></div></aside><main><header><div><h1>San Patricio Comercial</h1><p>Sistema POS, inventario, caja y botillería con logo instalado.</p></div><div className="header-actions"><button onClick={resetData} className="danger"><RotateCcw size={18}/> Reiniciar</button><span><Save size={16}/> Guardado</span></div></header><div className="mobile-nav">{nav.map(([id, Icon]) => <button key={id} onClick={() => setActive(id)}><Icon size={18}/></button>)}</div>{active === 'dashboard' && <Dashboard stats={stats} products={products} sales={sales}/>} {active === 'pos' && <POS query={query} setQuery={setQuery} products={filteredProducts} addToCart={addToCart} cart={cart} setCart={setCart} cartTotal={cartTotal} finishSale={finishSale} payment={payment} setPayment={setPayment} customers={customers} customerId={customerId} setCustomerId={setCustomerId}/>} {active === 'inventario' && <Inventory products={products} newProduct={newProduct} setNewProduct={setNewProduct} addProduct={addProduct}/>} {active === 'botilleria' && <Botilleria products={products}/>} {active === 'clientes' && <Customers customers={customers} setCustomers={setCustomers}/>} {active === 'caja' && <Cash stats={stats} cashMovements={cashMovements} setCashMovements={setCashMovements}/>} {active === 'ventas' && <Sales sales={sales}/>}</main></div></div>;
}

function Stat({ title, value, icon: Icon, note }) { return <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} className="card stat"><div><small>{title}</small><h3>{value}</h3><em>{note}</em></div><span className="icon"><Icon/></span></motion.div>; }
function Panel({ title, children }) { return <section className="card panel"><h2>{title}</h2>{children}</section>; }
function Row({ left, right, danger }) { return <div className="row"><span>{left}</span><b className={danger ? 'red' : ''}>{right}</b></div>; }
function Dashboard({ stats, products, sales }) { const low = [...products].sort((a,b)=>a.stock-b.stock).slice(0,5); return <div className="page"><div className="stats"><Stat title="Ventas hoy" value={money(stats.todaySales)} icon={ShoppingCart} note="Total vendido"/><Stat title="Caja actual" value={money(stats.cash)} icon={DollarSign} note="Apertura + ventas"/><Stat title="Productos stock" value={stats.totalStock} icon={Package} note={money(stats.stockValue)}/><Stat title="Stock crítico" value={stats.critical} icon={AlertTriangle} note="Bajo mínimo"/><Stat title="Botillería" value={money(stats.alcoholSales)} icon={Beer} note="Ventas +18"/><Stat title="Ganancia" value={money(stats.profit)} icon={BarChart3} note="Estimada"/></div><div className="grid2"><Panel title="Stock crítico">{low.map(p=><Row key={p.id} left={p.name} right={`${p.stock} un.`} danger={p.stock<=p.min}/>)}</Panel><Panel title="Últimas ventas">{sales.length ? sales.slice(0,5).map(s=><Row key={s.id} left={s.customer} right={money(s.total)}/>) : <p className="muted">Aún no hay ventas.</p>}</Panel></div></div>; }
function POS({ query, setQuery, products, addToCart, cart, setCart, cartTotal, finishSale, payment, setPayment, customers, customerId, setCustomerId }) { return <div className="pos"><div><div className="search"><Search/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar por nombre, código o categoría..."/></div><div className="products">{products.map(p=><div className="card product" key={p.id}><div><h3>{p.name}</h3><small>{p.category} · {p.code}</small></div>{p.ageRestricted && <i>+18</i>}<footer><div><strong>{money(p.price)}</strong><small>Stock: {p.stock}</small></div><button onClick={()=>addToCart(p)}><Plus/>Agregar</button></footer></div>)}</div></div><Panel title="Venta actual"><div className="cart">{cart.length ? cart.map(i=><div key={i.id} className="cart-item"><div><b>{i.name}</b><small>{i.qty} x {money(i.price)}</small></div><button onClick={()=>setCart(cart.filter(x=>x.id!==i.id))}><Trash2 size={18}/></button></div>) : <p className="muted">Carrito vacío.</p>}</div><select value={customerId} onChange={e=>setCustomerId(e.target.value)}>{customers.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select><select value={payment} onChange={e=>setPayment(e.target.value)}><option>Efectivo</option><option>Débito</option><option>Crédito</option><option>Transferencia</option></select><div className="total"><span>Total</span><b>{money(cartTotal)}</b></div><button className="finish" onClick={finishSale}><CreditCard/>Finalizar venta</button></Panel></div>; }
function Inventory({ products, newProduct, setNewProduct, addProduct }) { return <div className="page"><Panel title="Agregar producto"><div className="form"><input value={newProduct.code} onChange={e=>setNewProduct({...newProduct,code:e.target.value})} placeholder="Código"/><input value={newProduct.name} onChange={e=>setNewProduct({...newProduct,name:e.target.value})} placeholder="Nombre"/><select value={newProduct.category} onChange={e=>setNewProduct({...newProduct,category:e.target.value})}><option>Abarrotes</option><option>Panadería</option><option>Snacks</option><option>Bebidas</option><option>Botillería</option><option>Aseo</option></select><input type="date" value={newProduct.expiry} onChange={e=>setNewProduct({...newProduct,expiry:e.target.value})}/><input type="number" value={newProduct.stock} onChange={e=>setNewProduct({...newProduct,stock:e.target.value})} placeholder="Stock"/><input type="number" value={newProduct.min} onChange={e=>setNewProduct({...newProduct,min:e.target.value})} placeholder="Stock mínimo"/><input type="number" value={newProduct.cost} onChange={e=>setNewProduct({...newProduct,cost:e.target.value})} placeholder="Costo"/><input type="number" value={newProduct.price} onChange={e=>setNewProduct({...newProduct,price:e.target.value})} placeholder="Precio venta"/></div><button className="gold" onClick={addProduct}><Plus/>Guardar producto</button></Panel><Panel title="Inventario guardado">{products.map(p=><Row key={p.id} left={`${p.name} · ${p.category}`} right={`${p.stock} un. · ${money(p.price)}`} danger={p.stock<=p.min}/>)}</Panel></div>; }
function Botilleria({ products }) { return <Panel title="Control Botillería +18">{products.filter(p=>p.ageRestricted||p.category==='Botillería').map(p=><Row key={p.id} left={p.name} right={`${p.stock} un. · ${money(p.price)}`}/>)}</Panel>; }
function Customers({ customers, setCustomers }) { const [name,setName]=useState(''); const add=()=>{ if(!name.trim()) return; setCustomers([...customers,{id:Date.now(),name,points:0,vip:false}]); setName(''); }; return <Panel title="Clientes frecuentes"><div className="inline-form"><input value={name} onChange={e=>setName(e.target.value)} placeholder="Nombre cliente"/><button onClick={add}><Plus/>Agregar</button></div>{customers.map(c=><Row key={c.id} left={c.name} right={`${c.vip?'VIP':'Normal'} · ${c.points} pts`}/>)}</Panel>; }
function Cash({ stats, cashMovements, setCashMovements }) { const [m,setM]=useState({type:'Egreso',detail:'',amount:''}); const add=()=>{ if(!m.detail.trim()||!m.amount) return; setCashMovements([{...m,amount:Number(m.amount)},...cashMovements]); setM({type:'Egreso',detail:'',amount:''}); }; return <div className="grid2"><Panel title="Caja actual"><p className="cash-total">{money(stats.cash)}</p><div className="form three"><select value={m.type} onChange={e=>setM({...m,type:e.target.value})}><option>Ingreso</option><option>Egreso</option></select><input value={m.detail} onChange={e=>setM({...m,detail:e.target.value})} placeholder="Detalle"/><input value={m.amount} onChange={e=>setM({...m,amount:e.target.value})} placeholder="Monto" type="number"/></div><button className="gold" onClick={add}><Plus/>Registrar</button></Panel><Panel title="Movimientos">{cashMovements.map((m,i)=><Row key={i} left={m.detail} right={`${m.type==='Ingreso'?'+':'-'}${money(m.amount)}`} danger={m.type==='Egreso'}/>)}</Panel></div>; }
function Sales({ sales }) { return <Panel title="Historial de ventas">{sales.length ? sales.map(s=><Row key={s.id} left={`${s.date} · ${s.customer} · ${s.payment}`} right={money(s.total)}/>) : <p className="muted">Sin ventas registradas.</p>}</Panel>; }

createRoot(document.getElementById('root')).render(<App />);
