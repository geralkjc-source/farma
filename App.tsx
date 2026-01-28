import React, { useState, useEffect, useMemo, useRef, ReactNode } from 'react';
import { HashRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, ShoppingCart, Package, Search, Plus, Minus, Trash2, Printer, 
  TrendingUp, AlertCircle, CheckCircle2, BrainCircuit, Settings as SettingsIcon, 
  FileText, User as UserIcon, CreditCard, LogOut, Clock, ShieldCheck, Database, 
  Users as UsersIcon, Store, Save, RefreshCw, Server, Wifi, Bluetooth, Usb, Cpu,
  CloudLightning, HardDrive, ChevronRight, X, Activity, Layers, Target
} from 'lucide-react';
import { User, UserRole, Product, Sale, PharmacySettings, DocumentType, Customer, PrinterDevice } from './types';
import { generateSmartReport } from './geminiService';

// --- CONSTANTES DE LOCALIZAÇÃO ---
const CURRENCY = 'MT';
const LOCALE = 'pt-MZ';

// --- MOCK DATA (ESTÁVEL) ---
const MOCK_PRINTERS: PrinterDevice[] = [
  { id: 'p1', name: 'EPSON-T20-BALCÃO', type: 'pos-80mm', connection: 'usb', status: 'online' },
  { id: 'p2', name: 'HP-LASER-OFFICE', type: 'a4', connection: 'network', status: 'online' },
  { id: 'p3', name: 'ZEBRA-BT-MOBILE', type: 'pos-80mm', connection: 'bluetooth', status: 'offline' },
];

const INITIAL_CUSTOMERS: Customer[] = [
  { id: 'c1', nome: 'Farmácia Central de Maputo', nuit: '400555666', endereco: 'Av. Mao Tse Tung', telefone: '841234567' },
  { id: 'c2', nome: 'Clinica Sommerschield', nuit: '400111222', endereco: 'Rua de Maputo', telefone: '820000000' },
];

const INITIAL_USERS: User[] = [
  { id: 'u1', nome: 'Admin Master', email: 'admin@pharma.co.mz', role: UserRole.ADMIN, ativo: true, created_at: new Date().toISOString() },
];

const INITIAL_PRODUCTS: Product[] = [
  { id: '1', nome: 'Paracetamol 500mg (20 Tab)', codigo_barras: '7891234567890', categoria: 'Analgésicos', preco_custo: 20, preco_venda: 50, stock_atual: 120, stock_minimo: 20, ativo: true },
  { id: '2', nome: 'Amoxicilina 250mg Suspensão', codigo_barras: '7891234567891', categoria: 'Antibióticos', preco_custo: 180, preco_venda: 350, stock_atual: 8, stock_minimo: 15, ativo: true },
  { id: '3', nome: 'Ibuprofeno 400mg (10 Tab)', codigo_barras: '7891234567892', categoria: 'Anti-inflamatórios', preco_custo: 45, preco_venda: 95, stock_atual: 55, stock_minimo: 10, ativo: true },
  { id: '4', nome: 'Vitamina C 1g Efervescente', codigo_barras: '7891234567893', categoria: 'Suplementos', preco_custo: 100, preco_venda: 250, stock_atual: 60, stock_minimo: 10, ativo: true },
  { id: '5', nome: 'Coartem 80/480 (Malária)', codigo_barras: '7891234567894', categoria: 'Antimaláricos', preco_custo: 250, preco_venda: 550, stock_atual: 3, stock_minimo: 20, ativo: true },
];

const DEFAULT_SETTINGS: PharmacySettings = {
  nome: 'PharmaFlow Moçambique',
  nuit: '400123456',
  endereco: 'Av. 24 de Julho, Maputo',
  telefone: '+258 84 000 0000',
  iva_rate: 0.16,
  selected_printer_id: 'p1',
  footer_msg: 'Obrigado. Conserve os medicamentos em local fresco.',
  cloud_sync: true
};

// --- COMPONENTES ATÔMICOS ---
const Card = ({ children, title, className = "", headerAction }: { children?: ReactNode, title?: string, className?: string, headerAction?: ReactNode }) => (
  <div className={`bg-white rounded-xl p-4 shadow-sm border border-slate-100 flex flex-col ${className}`}>
    {(title || headerAction) && (
      <div className="flex justify-between items-center mb-4">
        {title && <h3 className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">{title}</h3>}
        {headerAction}
      </div>
    )}
    <div className="flex-1">{children}</div>
  </div>
);

const Button = ({ children, variant = "primary", className = "", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ai" | "danger" | "success" }) => {
  const variants = {
    primary: "bg-emerald-600 text-white hover:bg-emerald-700",
    secondary: "bg-slate-100 text-slate-700 hover:bg-slate-200",
    ai: "bg-slate-900 text-emerald-400 border border-emerald-500/20 shadow-lg shadow-emerald-500/5",
    danger: "bg-rose-500 text-white hover:bg-rose-600",
    success: "bg-blue-600 text-white hover:bg-blue-700"
  };
  return (
    <button className={`px-4 py-2.5 rounded-lg font-bold transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 text-xs uppercase tracking-wider ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
};

const formatMT = (val: number) => `${val.toLocaleString(LOCALE, { minimumFractionDigits: 2 })} ${CURRENCY}`;

// --- IMPRESSÃO (ESTRITAMENTE CONFIGURÁVEL) ---
const DocumentPrinter = ({ sale, settings, printer }: { sale: Sale | null, settings: PharmacySettings, printer?: PrinterDevice }) => {
  if (!sale) return null;
  const isPOS = printer?.type === 'pos-80mm';
  const subtotal = (sale.total || 0) / (1 + (settings.iva_rate || 0.16));
  const iva = (sale.total || 0) - subtotal;

  return (
    <div id="print-area" className={`print-only bg-white text-black ${isPOS ? 'w-[80mm] p-2 font-mono text-[8pt]' : 'w-[210mm] p-10 font-sans'}`}>
      <div className="text-center">
        <h2 className="text-lg font-black uppercase tracking-tighter">{settings.nome}</h2>
        <p className="text-[7pt]">{settings.endereco}</p>
        <p className="text-[7pt]">NUIT: {settings.nuit}</p>
        <div className="border-t border-dashed border-black my-2"></div>
        <div className="text-left">
          <p>DOC: {sale.tipo_documento} #{sale.id}</p>
          <p>DATA: {new Date(sale.data).toLocaleString()}</p>
          <p>CLI: {sale.cliente_nome || 'CONSUMIDOR FINAL'}</p>
        </div>
        <div className="border-t border-dashed border-black my-2"></div>
        <table className="w-full text-left">
          <tbody>
            {(sale.itens || []).map((it, i) => (
              <tr key={i} className="align-top">
                <td className="py-1">{it.quantidade}x {it.nome_produto}</td>
                <td className="text-right py-1">{formatMT((it.preco_unitario || 0) * (it.quantidade || 0))}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border-t border-dashed border-black my-2 pt-1 text-right font-bold">
          <p>SUBTOTAL: {formatMT(subtotal)}</p>
          <p>IVA (16%): {formatMT(iva)}</p>
          <p className="text-base mt-1 border-t border-black pt-1">TOTAL: {formatMT(sale.total || 0)}</p>
        </div>
        <div className="mt-4 text-[7pt] uppercase italic opacity-70">
          <p>{settings.footer_msg}</p>
          <p className="mt-2">ID_HARDWARE: {printer?.name || 'GENERIC'}</p>
        </div>
      </div>
    </div>
  );
};

// --- VIEWS ---
const Dashboard = ({ sales, products }: { sales: Sale[], products: Product[] }) => {
  const [report, setReport] = useState("");
  const [loading, setLoading] = useState(false);

  const stats = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const tSales = sales.filter(s => s.data.startsWith(today));
    return {
      revenue: tSales.reduce((a, c) => a + (c.total || 0), 0),
      count: tSales.length,
      low: (products || []).filter(p => (p.stock_atual || 0) <= (p.stock_minimo || 0)).length
    };
  }, [sales, products]);

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard icon={TrendingUp} label="Receita Hoje" value={formatMT(stats.revenue)} color="emerald" />
        <StatCard icon={ShoppingCart} label="Vendas Efetuadas" value={`${stats.count} MZ`} color="blue" />
        <StatCard icon={AlertCircle} label="Alertas de Stock" value={`${stats.low} Itens`} color="rose" />
      </div>

      <Card title="Intelligence MZ • Gemini AI Analysis" headerAction={
        <Button variant="ai" onClick={async () => {
          setLoading(true);
          const res = await generateSmartReport(sales.slice(-10), products.filter(p => p.stock_atual < 10));
          setReport(res || "Erro ao processar.");
          setLoading(false);
        }} disabled={loading} className="h-8 py-0">
          {loading ? 'Analisando...' : 'Processar'}
        </Button>
      }>
        {report ? (
          <div className="p-4 bg-slate-900 text-emerald-400 rounded-lg font-mono text-[11px] leading-relaxed border border-emerald-500/20 whitespace-pre-line shadow-inner">
             {report}
          </div>
        ) : (
          <div className="py-10 text-center text-slate-300 font-bold text-[10px] uppercase tracking-[0.4em] opacity-50">
            Aguardando comandos de inteligência...
          </div>
        )}
      </Card>
    </div>
  );
};

const StatCard = ({ icon: Icon, label, value, color }: any) => (
  <Card className={`border-l-4 ${color === 'emerald' ? 'border-emerald-500' : color === 'blue' ? 'border-blue-500' : 'border-rose-500'}`}>
    <div className="flex items-center gap-3">
      <div className={`p-2 rounded-lg ${color === 'emerald' ? 'bg-emerald-50 text-emerald-600' : color === 'blue' ? 'bg-blue-50 text-blue-600' : 'bg-rose-50 text-rose-600'}`}>
        <Icon size={20}/>
      </div>
      <div>
        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
        <h3 className="text-lg font-black text-slate-800 tracking-tight">{value}</h3>
      </div>
    </div>
  </Card>
);

const POS = ({ products, onSaleComplete }: { products: Product[], onSaleComplete: (s: Sale) => void }) => {
  const [cart, setCart] = useState<{p: Product, q: number}[]>([]);
  const [search, setSearch] = useState("");
  const [cliente, setCliente] = useState({ nome: "", nuit: "" });
  const [checkoutOk, setCheckoutOk] = useState<Sale | null>(null);

  const total = cart.reduce((a, c) => a + (c.p.preco_venda * c.q), 0);
  const filtered = products.filter(p => p.nome.toLowerCase().includes(search.toLowerCase()) || p.codigo_barras.includes(search));

  const addToCart = (prod: Product) => {
    if (prod.stock_atual <= 0) return alert("Ruptura!");
    setCart(prev => {
      const ex = prev.find(i => i.p.id === prod.id);
      if (ex) return prev.map(i => i.p.id === prod.id ? {...i, q: i.q + 1} : i);
      return [...prev, { p: prod, q: 1 }];
    });
    setSearch("");
  };

  const finish = (type: DocumentType) => {
    if (cart.length === 0) return;
    const sale: Sale = {
      id: Math.random().toString(36).substr(2, 6).toUpperCase(),
      total,
      forma_pagamento: 'dinheiro',
      usuario_id: 'u1',
      data: new Date().toISOString(),
      tipo_documento: type,
      cliente_nome: cliente.nome,
      cliente_nuit: cliente.nuit,
      itens: cart.map(i => ({
        id: '', venda_id: '', produto_id: i.p.id,
        quantidade: i.q, preco_unitario: i.p.preco_venda, nome_produto: i.p.nome
      }))
    };
    onSaleComplete(sale);
    setCheckoutOk(sale);
    setCart([]);
    setCliente({ nome: "", nuit: "" });
    setTimeout(() => window.print(), 300);
  };

  return (
    <div className="flex flex-col lg:flex-row gap-4 no-print h-full">
      <div className="flex-1 space-y-4 flex flex-col min-h-0">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18}/>
          <input 
            className="w-full pl-12 pr-4 py-3 rounded-lg bg-white border-none shadow-sm text-sm font-bold focus:ring-2 ring-emerald-500/20"
            placeholder="PROCURAR ARTIGO..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
             <div className="absolute top-full left-0 w-full bg-white mt-1 rounded-lg shadow-xl z-20 border border-slate-100 overflow-hidden">
                {filtered.slice(0, 5).map(p => (
                  <button key={p.id} onClick={() => addToCart(p)} className="w-full p-3 flex justify-between items-center hover:bg-slate-50 border-b border-slate-50 text-left">
                     <div>
                       <p className="font-black text-slate-800 text-xs">{p.nome}</p>
                       <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{p.categoria} • STOCK: {p.stock_atual}</p>
                     </div>
                     <p className="text-sm font-black text-emerald-600">{formatMT(p.preco_venda)}</p>
                  </button>
                ))}
             </div>
          )}
        </div>

        <Card title="Carrinho de Venda" className="flex-1">
          {cart.length === 0 ? (
            <div className="h-full flex items-center justify-center text-slate-300 font-black text-[10px] uppercase tracking-[0.3em] opacity-30 italic">Vazio</div>
          ) : (
            <div className="space-y-1">
               {cart.map(i => (
                 <div key={i.p.id} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg group">
                    <div className="flex-1 min-w-0 pr-2">
                       <p className="text-xs font-black text-slate-800 truncate">{i.p.nome}</p>
                       <p className="text-[8px] font-bold text-slate-400 uppercase">{formatMT(i.p.preco_venda)}/un</p>
                    </div>
                    <div className="flex items-center gap-2 mr-4">
                       <button onClick={() => setCart(cart.map(it => it.p.id === i.p.id ? {...it, q: Math.max(1, it.q - 1)} : it))} className="p-1 bg-white rounded shadow-sm"><Minus size={12}/></button>
                       <span className="text-xs font-black w-4 text-center">{i.q}</span>
                       <button onClick={() => setCart(cart.map(it => it.p.id === i.p.id ? {...it, q: Math.min(it.q + 1, it.p.stock_atual)} : it))} className="p-1 bg-white rounded shadow-sm"><Plus size={12}/></button>
                    </div>
                    <p className="text-xs font-black text-slate-800 w-20 text-right">{formatMT(i.p.preco_venda * i.q)}</p>
                    <button onClick={() => setCart(cart.filter(it => it.p.id !== i.p.id))} className="ml-2 text-rose-300 hover:text-rose-500"><Trash2 size={14}/></button>
                 </div>
               ))}
            </div>
          )}
        </Card>
      </div>

      <div className="w-full lg:w-72 space-y-4">
        <Card className="bg-slate-900 text-white border-none shadow-xl relative overflow-hidden">
           <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-full -mr-12 -mt-12 blur-2xl"/>
           <div className="relative z-10 space-y-4">
              <div>
                <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1">TOTAL A PAGAR</p>
                <p className="text-3xl font-black text-emerald-400 tracking-tighter">{formatMT(total)}</p>
              </div>
              <div className="space-y-2 pt-4 border-t border-slate-800">
                 <input className="w-full bg-slate-800 border-none rounded-lg p-2 text-[10px] text-white font-bold placeholder-slate-600" placeholder="NOME CLIENTE" value={cliente.nome} onChange={e => setCliente({...cliente, nome: e.target.value})}/>
                 <input className="w-full bg-slate-800 border-none rounded-lg p-2 text-[10px] text-white font-mono placeholder-slate-600" placeholder="NUIT CLIENTE" value={cliente.nuit} onChange={e => setCliente({...cliente, nuit: e.target.value})}/>
                 <div className="grid grid-cols-2 gap-2 mt-4">
                    <Button className="h-12" onClick={() => finish('VD')}>💰 VD</Button>
                    <Button variant="secondary" className="h-12 bg-slate-800 text-white" onClick={() => finish('FATURA')}>📄 FAT</Button>
                 </div>
              </div>
           </div>
        </Card>
      </div>

      {checkoutOk && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
           <div className="bg-white p-8 rounded-2xl max-w-xs w-full text-center shadow-2xl animate-in zoom-in-95 duration-200">
              <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4"><CheckCircle2 size={24}/></div>
              <h3 className="text-xl font-black tracking-tight mb-1">VENDA #{checkoutOk.id}</h3>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6">Processado com Sucesso</p>
              <Button className="w-full" onClick={() => setCheckoutOk(null)}>OK</Button>
           </div>
        </div>
      )}
    </div>
  );
};

// --- BACKOFFICE (RESTAURADO E OTIMIZADO) ---
const Backoffice = ({ settings, setSettings }: any) => {
  const [tab, setTab] = useState('printer');
  const selectedPrinter = MOCK_PRINTERS.find(p => p.id === settings.selected_printer_id) || MOCK_PRINTERS[0];

  return (
    <div className="flex flex-col md:flex-row gap-6 animate-in fade-in duration-300">
      <nav className="w-full md:w-56 space-y-1">
        <NavBtn active={tab === 'loja'} onClick={() => setTab('loja')} icon={Store} label="Identidade"/>
        <NavBtn active={tab === 'printer'} onClick={() => setTab('printer')} icon={Printer} label="Hardware"/>
        <NavBtn active={tab === 'nuvem'} onClick={() => setTab('nuvem')} icon={Server} label="Conectividade"/>
      </nav>

      <div className="flex-1">
        {tab === 'loja' && (
          <Card title="Identidade do Ponto de Venda">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <ConfigInp label="NOME COMERCIAL" val={settings.nome} set={v => setSettings({...settings, nome: v})} />
               <ConfigInp label="NUIT CENTRAL" val={settings.nuit} set={v => setSettings({...settings, nuit: v})} font="mono" />
               <ConfigInp label="ENDEREÇO FISCAL" val={settings.endereco} set={v => setSettings({...settings, endereco: v})} className="md:col-span-2" />
               <ConfigInp label="TELEFONE" val={settings.telefone} set={v => setSettings({...settings, telefone: v})} />
            </div>
            <div className="mt-6 flex justify-end"><Button variant="success"><Save size={14}/> Salvar</Button></div>
          </Card>
        )}

        {tab === 'printer' && (
          <div className="space-y-4">
            <Card title="Drivers de Impressão Local">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {MOCK_PRINTERS.map(p => (
                    <button key={p.id} onClick={() => setSettings({...settings, selected_printer_id: p.id})} 
                      className={`p-4 rounded-xl border-2 text-left transition-all ${settings.selected_printer_id === p.id ? 'border-emerald-500 bg-emerald-50 shadow-sm' : 'border-slate-50 bg-slate-50 opacity-60'}`}>
                      <div className="flex justify-between items-center mb-3">
                        <div className={`p-2 rounded-lg ${settings.selected_printer_id === p.id ? 'bg-emerald-600 text-white' : 'bg-white text-slate-300'}`}>
                          {p.connection === 'usb' ? <Usb size={18}/> : p.connection === 'network' ? <Wifi size={18}/> : <Bluetooth size={18}/>}
                        </div>
                        <span className={`text-[8px] font-black uppercase px-2 py-1 rounded-full ${p.status === 'online' ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-200'}`}>{p.status}</span>
                      </div>
                      <p className="font-black text-slate-800 text-xs">{p.name}</p>
                      <p className="text-[9px] font-bold text-slate-400 uppercase">{p.type === 'pos-80mm' ? 'TÉRMICA 80MM' : 'LASER A4'}</p>
                    </button>
                  ))}
               </div>
            </Card>
            <div className="p-4 bg-slate-900 rounded-xl text-white flex justify-between items-center shadow-lg">
               <div className="flex items-center gap-3">
                  <Activity className="text-emerald-400" size={20}/>
                  <div>
                    <p className="font-black text-xs">DRIVER {selectedPrinter.name} ATIVO</p>
                    <p className="text-[9px] font-bold text-slate-500 uppercase">PRONTO PARA COMANDOS LOCAIS</p>
                  </div>
               </div>
               <Button variant="ai" className="h-8 py-0 px-4" onClick={() => window.print()}>Teste</Button>
            </div>
          </div>
        )}

        {tab === 'nuvem' && (
          <Card title="Status do Data Center MZ">
             <div className="flex flex-col items-center py-10 text-center">
                <CloudLightning className="text-emerald-500 mb-4 animate-pulse" size={40}/>
                <h4 className="text-sm font-black text-slate-900 uppercase tracking-widest">Sincronização em Tempo Real</h4>
                <div className="grid grid-cols-2 gap-3 mt-8 w-full">
                   <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-left">
                      <p className="text-[7px] font-black text-slate-400 uppercase">Latência</p>
                      <p className="text-base font-black text-slate-800">24ms</p>
                   </div>
                   <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-left">
                      <p className="text-[7px] font-black text-slate-400 uppercase">Segurança</p>
                      <p className="text-base font-black text-slate-800">TLS 1.3</p>
                   </div>
                </div>
             </div>
          </Card>
        )}
      </div>
    </div>
  );
};

const NavBtn = ({ active, onClick, icon: Icon, label }: any) => (
  <button onClick={onClick} className={`w-full flex items-center gap-3 p-3 rounded-lg font-bold text-left transition-all ${active ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-50'}`}>
    <Icon size={16}/> <span className="text-[11px] uppercase tracking-wider">{label}</span>
  </button>
);

const ConfigInp = ({ label, val, set, font = "bold", className = "" }: any) => (
  <div className={`space-y-1 ${className}`}>
    <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-1">{label}</label>
    <input value={val} onChange={e => set(e.target.value)} className={`w-full p-2 bg-slate-50 border-none rounded-lg text-xs font-${font} outline-none ring-emerald-500/10 focus:ring-2`} />
  </div>
);

// --- MAIN WRAPPER ---
const MainLayout = ({ children, settings, currentSale }: any) => {
  const loc = useLocation();
  const printer = MOCK_PRINTERS.find(p => p.id === settings.selected_printer_id) || MOCK_PRINTERS[0];

  return (
    <div className="min-h-screen flex bg-slate-50 overflow-hidden text-slate-700">
      <aside className="w-16 md:w-56 bg-white border-r border-slate-100 flex flex-col no-print p-4">
        <div className="flex items-center gap-2 mb-10 px-1">
          <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center text-white"><Layers size={18}/></div>
          <div className="hidden md:block">
            <span className="text-base font-black tracking-tighter block leading-none">PharmaFlow</span>
            <span className="text-[7px] font-black text-emerald-600 uppercase tracking-widest mt-0.5">Cloud POS MZ</span>
          </div>
        </div>
        <nav className="flex-1 space-y-1">
          <SidebarLink to="/" icon={LayoutDashboard} active={loc.pathname === '/'} label="Monitor" />
          <SidebarLink to="/pos" icon={ShoppingCart} active={loc.pathname === '/pos'} label="Vendas" />
          <SidebarLink to="/stock" icon={Package} active={loc.pathname === '/stock'} label="Stock" />
          <SidebarLink to="/docs" icon={FileText} active={loc.pathname === '/docs'} label="Arquivo" />
          <SidebarLink to="/settings" icon={SettingsIcon} active={loc.pathname === '/settings'} label="Backoffice" />
        </nav>
        <div className="pt-4 border-t border-slate-50 space-y-2">
           <div className="hidden md:flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-lg">
              <div className="w-5 h-5 rounded-md bg-white flex items-center justify-center text-emerald-500 shadow-sm"><RefreshCw size={10} className="animate-spin-slow"/></div>
              <p className="text-[8px] font-black uppercase tracking-widest text-emerald-600">Sincronizado</p>
           </div>
           <button className="w-full flex items-center gap-3 px-3 py-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-all font-black text-[10px] uppercase">
             <LogOut size={14}/> <span className="hidden md:block">Sair</span>
           </button>
        </div>
      </aside>

      <main className="flex-1 p-6 md:p-8 overflow-y-auto no-print">
        <div className="max-w-6xl mx-auto">
          <header className="mb-8 flex justify-between items-end">
            <div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tighter uppercase italic leading-none">
                {loc.pathname === '/' ? 'Resumo de Gestão' : loc.pathname === '/pos' ? 'Atendimento' : loc.pathname === '/stock' ? 'Stock Central' : loc.pathname === '/docs' ? 'Arquivo Digital' : 'Configurações'}
              </h1>
              <p className="text-slate-400 font-bold uppercase text-[8px] tracking-[0.4em] mt-2">Enterprise MZ Central Console</p>
            </div>
            <div className="flex items-center gap-2 text-[9px] font-black text-slate-400 bg-white px-4 py-2 rounded-lg shadow-sm border border-slate-50 uppercase tracking-widest">
              <Clock className="text-emerald-500" size={12}/>
              <span>{new Date().toLocaleDateString(LOCALE)}</span>
            </div>
          </header>
          {children}
        </div>
      </main>

      <DocumentPrinter sale={currentSale} settings={settings} printer={printer} />
    </div>
  );
};

const SidebarLink = ({ to, icon: Icon, active, label }: any) => (
  <Link to={to} className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all font-black text-[11px] group ${active ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-50 hover:text-slate-900'}`}>
    <Icon size={18} />
    <span className="hidden md:block tracking-tight">{label}</span>
  </Link>
);

// --- APP ROOT ---
export default function App() {
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [sales, setSales] = useState<Sale[]>([]);
  const [currentPrint, setCurrentPrint] = useState<Sale | null>(null);
  const [settings, setSettings] = useState<PharmacySettings>(DEFAULT_SETTINGS);

  const handleSale = (s: Sale) => {
    setSales(prev => [...prev, s]);
    setCurrentPrint(s);
    setProducts(prev => (prev || []).map(p => {
      const it = (s.itens || []).find(i => i.produto_id === p.id);
      return it ? { ...p, stock_atual: Math.max(0, (p.stock_atual || 0) - (it.quantidade || 0)) } : p;
    }));
  };

  return (
    <HashRouter>
      <MainLayout settings={settings} currentSale={currentPrint}>
        <Routes>
          <Route path="/" element={<Dashboard sales={sales} products={products} />} />
          <Route path="/pos" element={<POS products={products} onSaleComplete={handleSale} />} />
          <Route path="/stock" element={
            <Card title="Inventário Disponível MZ" headerAction={<Button className="h-7 text-[10px] py-0"><Plus size={14}/> Novo</Button>}>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {products.map(p => (
                  <div key={p.id} className="p-3 bg-slate-50 rounded-lg border border-slate-100 flex flex-col justify-between hover:bg-white hover:shadow-md transition-all">
                    <div className="mb-2">
                      <p className="text-[11px] font-black text-slate-800 leading-tight truncate">{p.nome}</p>
                      <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest">{p.categoria}</p>
                    </div>
                    <div className="flex justify-between items-end">
                      <p className="text-emerald-600 font-black text-[10px]">{formatMT(p.preco_venda)}</p>
                      <div className="text-right">
                        <p className={`text-base font-black tracking-tighter leading-none ${p.stock_atual <= p.stock_minimo ? 'text-rose-500' : 'text-slate-800'}`}>{p.stock_atual}</p>
                        <p className="text-[7px] font-black text-slate-400 uppercase">Un</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          } />
          <Route path="/docs" element={
            <Card title="Arquivo Digital de Facturação">
               <div className="space-y-1.5">
                  {sales.length === 0 ? (
                    <div className="py-20 text-center text-slate-200 font-black text-xs uppercase tracking-[0.4em] italic opacity-30">Vazio</div>
                  ) : sales.slice().reverse().map(s => (
                    <div key={s.id} className="flex justify-between items-center p-3 hover:bg-slate-50 rounded-lg border border-transparent hover:border-slate-100 transition-all text-xs">
                       <div className="flex items-center gap-3">
                          <span className="font-black text-slate-400 text-[10px]">#{s.id}</span>
                          <p className="font-black text-slate-800">{s.cliente_nome || 'CONSUMIDOR FINAL'}</p>
                       </div>
                       <div className="flex items-center gap-4">
                          <p className="font-black text-slate-900">{formatMT(s.total)}</p>
                          <button onClick={() => { setCurrentPrint(s); setTimeout(() => window.print(), 200); }} className="text-slate-300 hover:text-emerald-600 transition-colors"><Printer size={16}/></button>
                       </div>
                    </div>
                  ))}
               </div>
            </Card>
          } />
          <Route path="/settings" element={<Backoffice settings={settings} setSettings={setSettings} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </MainLayout>
    </HashRouter>
  );
}
