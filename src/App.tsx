import { useState, useEffect, useMemo } from 'react';
import { formatInTimeZone } from 'date-fns-tz';
import {
  LayoutDashboard, ListOrdered, Wrench, CheckCircle2, Car as CarIcon,
  ClipboardList, Search, Plus, Sun, Moon, List, LayoutGrid,
  AlertCircle, XCircle, TrendingUp, Timer, History, Star,
  Settings2, User, Clock, X, ChevronLeft,
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { AnimatePresence, motion } from 'motion/react';
import { WorkOrder, Car, WorkOrderStatus } from './types';

// ─── Helpers ────────────────────────────────────────────────────────────────

const PH_TZ = 'Asia/Manila';
const formatPH = (date: string | Date | null | undefined, fmt = 'MMM dd, yyyy') => {
  if (!date) return '—';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '—';
  return formatInTimeZone(d, PH_TZ, fmt);
};
const MCARS_IMG_BASE = 'https://portal.mcars.ph/upload/car/';
const DEFAULT_CAR_IMG = '/logo/default.png';
const getCarImageUrl = (f: string) => f ? `${MCARS_IMG_BASE}${f}` : DEFAULT_CAR_IMG;
const isNewArrival = (d: string) => Date.now() - new Date(d).getTime() <= 48 * 3600 * 1000;
const fmtDuration = (s: number) => `${Math.floor(s/3600)}h ${Math.floor((s%3600)/60)}m ${s%60}s`;

// ─── Sub-components ──────────────────────────────────────────────────────────

const LiveTimer = ({ startTime }: { startTime: string }) => {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const start = new Date(startTime).getTime();
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(id);
  }, [startTime]);
  return <span className="font-mono font-bold text-brand-red">{fmtDuration(elapsed)}</span>;
};

const StatusBadge = ({ status }: { status: WorkOrderStatus }) => {
  const s: Record<WorkOrderStatus, string> = {
    QUEUED:    'bg-blue-400/20 text-blue-400 border border-blue-400/30',
    PRIORITY:  'bg-yellow-400/20 text-yellow-400 border border-yellow-400/30',
    ONGOING:   'bg-brand-red/20 text-brand-red border border-brand-red/30',
    COMPLETED: 'bg-green-400/20 text-green-400 border border-green-400/30',
    CANCELLED: 'bg-red-400/20 text-red-400 border border-red-400/30',
  };
  return <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${s[status]}`}>{status}</span>;
};

function CarTags({ car, arrivalDate, priority }: { car?: Car; arrivalDate?: string; priority?: boolean | number }) {
  const isNew = arrivalDate && isNewArrival(arrivalDate);
  const isPriority = !!priority;
  return (
    <>
      {car?.term && <span className="absolute top-2 left-2 bg-brand-red text-white text-xs font-bold px-2.5 py-1 rounded-lg uppercase tracking-wide shadow-lg z-10">{car.term}</span>}
      {car?.transmission && <span className="badge-white-icon absolute top-2 right-2 bg-blue-600 text-white text-xs font-bold px-2.5 py-1 rounded-lg uppercase tracking-wide shadow-lg flex items-center gap-1 z-10"><Settings2 className="w-2.5 h-2.5" style={{ color: '#fff' }} />{car.transmission}</span>}
      {isPriority && <span className="absolute bottom-2 right-2 bg-yellow-400 text-black text-xs font-bold px-2.5 py-1 rounded-lg uppercase shadow-lg flex items-center gap-1 z-10"><AlertCircle className="w-2.5 h-2.5 !text-black" />Priority</span>}
      {isNew && <span className="absolute bottom-2 left-2 bg-green-500 text-white text-xs font-bold px-2.5 py-1 rounded-lg uppercase shadow-lg flex items-center gap-1 z-10"><Star className="w-2.5 h-2.5 !text-white fill-white" />New Arrival</span>}
    </>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-white/30 gap-3">
      <Wrench className="w-10 h-10" />
      <p className="text-sm">{message}</p>
    </div>
  );
}

function NavItem({ active, onClick, icon, label, badge, collapsed }: {
  active: boolean; onClick: () => void; icon: React.ReactNode;
  label: string; badge?: number; collapsed?: boolean;
}) {
  return (
    <button onClick={onClick} title={label}
      className={`nav-item relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-bold text-sm transition-all overflow-hidden ${collapsed ? 'justify-center' : ''} ${active ? 'active' : ''}`}>
      {/* icon wrapper — position relative so badge dot sits on it */}
      <span className="relative shrink-0 flex items-center justify-center">
        {icon}
        {collapsed && badge !== undefined && badge > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-0.5 rounded-full bg-brand-red text-white text-[9px] font-bold flex items-center justify-center leading-none">
            {badge > 99 ? '99+' : badge}
          </span>
        )}
      </span>
      {!collapsed && <span className="flex-1 text-left truncate">{label}</span>}
      {!collapsed && badge !== undefined && badge > 0 && (
        <span className={`text-[11px] px-2 py-0.5 rounded-full font-bold shrink-0 ${active ? 'bg-white/20 text-white' : 'bg-brand-red/20 text-brand-red'}`}>
          {badge}
        </span>
      )}
    </button>
  );
}

function StatCard({ label, value, icon }: { label: string; value: number | string; icon: React.ReactNode; isTime?: boolean }) {
  return (
    <div className="glass-card p-3 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-1">
        <span className="text-[10px] text-white/50 font-bold leading-tight">{label}</span>
        <span className="shrink-0 [&>svg]:w-3.5 [&>svg]:h-3.5">{icon}</span>
      </div>
      <p className="text-lg font-bold leading-tight truncate">{value}</p>
    </div>
  );
}

const ViewToggle = ({ listView, setView }: { listView: 'list' | 'grid'; setView: (v: 'list' | 'grid') => void }) => (
  <div className="flex gap-1 bg-white/5 rounded-lg p-1">
    <button onClick={() => setView('list')} className={`p-1.5 rounded-md transition-colors ${listView === 'list' ? 'bg-brand-red text-white' : 'text-white/40 hover:text-white/70'}`}><List className="w-4 h-4" /></button>
    <button onClick={() => setView('grid')} className={`p-1.5 rounded-md transition-colors ${listView === 'grid' ? 'bg-brand-red text-white' : 'text-white/40 hover:text-white/70'}`}><LayoutGrid className="w-4 h-4" /></button>
  </div>
);

// ─── Main App ────────────────────────────────────────────────────────────────

type Tab = 'dashboard' | 'queue' | 'ongoing' | 'completed' | 'cars' | 'audit';

export default function App() {
  const [dark, setDark] = useState(() => localStorage.getItem('theme') !== 'light');
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 768);
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [jobs, setJobs] = useState<WorkOrder[]>([]);
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [carSearch, setCarSearch] = useState('');
  const [termFilter, setTermFilter] = useState<'all' | 'Cash' | 'Assume'>('all');
  const [completedTermFilter, setCompletedTermFilter] = useState<'all' | 'Cash' | 'Assume'>('all');
  const [queueTermFilter, setQueueTermFilter] = useState<'all' | 'Cash' | 'Assume'>('all');
  const [ongoingTermFilter, setOngoingTermFilter] = useState<'all' | 'Cash' | 'Assume'>('all');
  const [carView, setCarView] = useState<'list' | 'grid'>('grid');
  const [queueView, setQueueView] = useState<'list' | 'grid'>('grid');
  const [ongoingView, setOngoingView] = useState<'list' | 'grid'>('grid');
  const [activeJobsView, setActiveJobsView] = useState<'list' | 'grid'>('grid');
  const [completionsView, setCompletionsView] = useState<'list' | 'grid'>('grid');
  const [auditFilter, setAuditFilter] = useState('all');
  const [auditSearch, setAuditSearch] = useState('');

  // Modals
  const [newOrderOpen, setNewOrderOpen] = useState(false);
  const [newOrderCar, setNewOrderCar] = useState<Car | null>(null);
  const [newOrderDesc, setNewOrderDesc] = useState('');
  const [assignOpen, setAssignOpen] = useState<WorkOrder | null>(null);
  const [completeOpen, setCompleteOpen] = useState<WorkOrder | null>(null);
  const [priorityOpen, setPriorityOpen] = useState<WorkOrder | null>(null);
  const [cancelOpen, setCancelOpen] = useState<WorkOrder | null>(null);
  const [priorityReason, setPriorityReason] = useState('');

  useEffect(() => {
    document.documentElement.classList.toggle('light', !dark);
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  }, [dark]);

  const fetchData = async () => {
    const [jobsRes, carsRes] = await Promise.allSettled([
      fetch('/api/jobs').then(r => r.json()),
      fetch('/api/cars').then(r => r.json()),
    ]);
    if (jobsRes.status === 'fulfilled' && Array.isArray(jobsRes.value)) setJobs(jobsRes.value);
    if (carsRes.status === 'fulfilled' && Array.isArray(carsRes.value)) setCars(carsRes.value);
    setLoading(false);
  };

  useEffect(() => { fetchData(); const id = setInterval(fetchData, 10000); return () => clearInterval(id); }, []);

  const handleUpdateJob = async (id: number, updates: Partial<WorkOrder>) => {
    await fetch(`/api/jobs/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updates) });
    fetchData();
  };

  const handleCreateOrder = async () => {
    if (!newOrderCar) { toast.error('Please select a car'); return; }
    const snapshot = { ...newOrderCar, arrivalDate: newOrderCar.arrivalDate.slice(0, 10) };
    await fetch('/api/jobs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ car: snapshot, description: '' }) });
    toast.success('Paint job created');
    setNewOrderOpen(false); setNewOrderCar(null); setNewOrderDesc('');
    fetchData();
  };

  const stats = useMemo(() => {
    const completed = jobs.filter(j => j.status === 'COMPLETED' && j.duration_seconds);
    const fastest = completed.length ? Math.min(...completed.map(j => j.duration_seconds!)) : 0;
    const longest = completed.length ? Math.max(...completed.map(j => j.duration_seconds!)) : 0;
    return {
      queued: jobs.filter(j => j.status === 'QUEUED' || j.status === 'PRIORITY').length,
      ongoing: jobs.filter(j => j.status === 'ONGOING').length,
      completed: jobs.filter(j => j.status === 'COMPLETED').length,
      priority: jobs.filter(j => j.status === 'PRIORITY').length,
      cancelled: jobs.filter(j => j.status === 'CANCELLED').length,
      fastestTime: fastest,
      longestTime: longest,
    };
  }, [jobs]);

  const carsInQueue = useMemo(() => new Set(
    jobs.filter(j => ['QUEUED','PRIORITY','ONGOING'].includes(j.status)).map(j => j.car_id)
  ), [jobs]);

  const filteredCars = useMemo(() => {
    const q = carSearch.toLowerCase();
    return cars
      .filter(c => c.status !== 'Sold')
      .filter(c => termFilter === 'all' || c.term === termFilter)
      .filter(c => !q || c.name.toLowerCase().includes(q) || c.brand.toLowerCase().includes(q) || c.color.toLowerCase().includes(q) || c.plateNo.toLowerCase().includes(q))
      .sort((a, b) => { const an = isNewArrival(a.arrivalDate), bn = isNewArrival(b.arrivalDate); if (an !== bn) return an ? -1 : 1; return new Date(b.arrivalDate).getTime() - new Date(a.arrivalDate).getTime(); });
  }, [cars, carSearch, termFilter]);

  const filteredJobs = useMemo(() =>
    jobs.filter(j => !searchQuery || j.car_name.toLowerCase().includes(searchQuery.toLowerCase()) || (j.painter_name || '').toLowerCase().includes(searchQuery.toLowerCase())),
  [jobs, searchQuery]);

  const auditLogs = useMemo(() => {
    const entries: any[] = [];
    jobs.forEach(j => {
      if (j.created_at) entries.push({ id: `${j.id}-c`, ts: j.created_at, action: 'Paint Job Created', car: j.car_name, plate: j.car_plate, status: 'QUEUED', details: `Paint requested: ${j.description}` });
      if (j.start_time) entries.push({ id: `${j.id}-a`, ts: j.start_time, action: 'Paint Job Accepted', car: j.car_name, plate: j.car_plate, status: 'ONGOING', details: `Accepted by painter: ${j.painter_name}` });
      if (j.end_time) entries.push({ id: `${j.id}-d`, ts: j.end_time, action: 'Paint Job Completed', car: j.car_name, plate: j.car_plate, status: 'COMPLETED', details: `Completed by ${j.painter_name}. Notes: ${j.notes || 'No notes provided'}` });
      if (j.status === 'CANCELLED') entries.push({ id: `${j.id}-x`, ts: j.created_at, action: 'Paint Job Cancelled', car: j.car_name, plate: j.car_plate, status: 'CANCELLED', details: 'Paint job was cancelled' });
      if (j.priority_reason) entries.push({ id: `${j.id}-p`, ts: j.created_at, action: 'Priority Set', car: j.car_name, plate: j.car_plate, status: 'PRIORITY', details: `Priority reason: ${j.priority_reason}` });
    });
    return entries
      .filter(l => auditFilter === 'all' || l.action === auditFilter)
      .filter(l => !auditSearch || [l.car, l.plate, l.details, l.action].some((v: string) => v?.toLowerCase().includes(auditSearch.toLowerCase())))
      .sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime());
  }, [jobs, auditFilter, auditSearch]);

  const navItems = [
    { id: 'dashboard' as Tab, icon: <LayoutDashboard size={20} />, label: 'Dashboard' },
    { id: 'queue' as Tab, icon: <ListOrdered size={20} />, label: 'Paint Job Queue', badge: stats.queued },
    { id: 'ongoing' as Tab, icon: <Wrench size={20} />, label: 'Ongoing Paint', badge: stats.ongoing },
    { id: 'completed' as Tab, icon: <CheckCircle2 size={20} />, label: 'Completed Paint', badge: stats.completed },
    { id: 'cars' as Tab, icon: <CarIcon size={20} />, label: 'Available Cars', badge: cars.length },
    { id: 'audit' as Tab, icon: <ClipboardList size={20} />, label: 'Audit Logs', badge: auditLogs.length },
  ];

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#1a1a1a' }}>
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 rounded-full border-4 border-white/10 animate-spin border-t-brand-red" />
        <p className="text-sm font-mono text-white/40">Syncing with mcars.ph...</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col md:flex-row">

      {/* ── Mobile overlay backdrop ── */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/60 z-30 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* ── Sidebar ── */}
      <aside
        className={`
          fixed md:relative z-40 md:z-auto
          border-r border-white/10
          flex flex-col flex-shrink-0
          transition-all duration-300 ease-in-out
          w-64
          ${sidebarOpen ? 'translate-x-0 md:w-64' : '-translate-x-full md:translate-x-0 md:w-16'}
        `}
        style={{ height: '100dvh', backgroundColor: dark ? '#111111' : '#ffffff', overflow: 'hidden' }}
      >
        {/* inner div always fills the aside exactly — no independent width */}
        <div className="flex flex-col p-3 h-full w-full overflow-hidden">
          {/* Logo */}
          <div className="flex items-center justify-center shrink-0 mb-6 px-1">
            {sidebarOpen
              ? <img src={dark ? '/logo/mcars.png' : '/logo/nav.png'} alt="MCARS Logo" className="w-36 rounded-xl object-contain" />
              : <img src="/logo/icon.png" alt="MCARS" className="w-8 h-8 rounded-xl object-contain" />}
          </div>

          {/* Nav — vertical scroll only, no horizontal bleed */}
          <nav className="flex flex-col gap-1 flex-1 overflow-y-auto overflow-x-hidden min-h-0">
            {navItems.map(({ id, icon, label, badge }) => (
              <NavItem key={id} active={activeTab === id} onClick={() => { setActiveTab(id); if (window.innerWidth < 768) setSidebarOpen(false); }} icon={icon} label={label} badge={badge} collapsed={!sidebarOpen} />
            ))}
          </nav>

          {/* Bottom — always pinned, never clipped */}
          <div className="shrink-0 space-y-2 pt-3" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
            <button onClick={() => setDark(d => !d)}
              className={`w-full flex items-center gap-2 p-3 rounded-xl transition-colors ${!sidebarOpen ? 'justify-center' : ''}`}
              style={{ backgroundColor: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)', color: dark ? 'rgba(255,255,255,0.7)' : '#374151' }}
              title={dark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}>
              {dark ? <Sun size={18} className="shrink-0" /> : <Moon size={18} className="shrink-0" />}
              {sidebarOpen && <span className="text-sm font-bold truncate">{dark ? 'Light Mode' : 'Dark Mode'}</span>}
            </button>
            <button onClick={() => { setNewOrderOpen(true); if (window.innerWidth < 768) setSidebarOpen(false); }}
              className={`w-full flex items-center gap-2 rounded-xl font-bold justify-center bg-brand-red hover:bg-brand-red-dark text-white transition-all active:scale-95 ${sidebarOpen ? 'py-3 px-3' : 'p-3'}`}
              title="New Paint Job">
              <Plus size={18} className="shrink-0 !text-white" />
              {sidebarOpen && <span className="truncate">New Paint Job</span>}
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main Content ── */}
      <main className="flex-1 min-h-screen md:h-screen overflow-y-auto p-4 md:p-8 transition-all duration-300" style={{ backgroundColor: dark ? '#1a1a1a' : '#f3f4f6' }}>
        {/* Header */}
        <header className="flex items-center justify-between gap-3 mb-6">
          <button onClick={() => setSidebarOpen(prev => !prev)}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/50 hover:text-white transition-colors shrink-0"
            title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}>
            <List size={20} />
          </button>
          {activeTab !== 'dashboard' && (
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" size={18} />
              <input
                type="text"
                placeholder={activeTab === 'cars' ? 'Search cars...' : activeTab === 'audit' ? 'Search logs...' : 'Search...'}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-2 pl-10 pr-4 focus:outline-none focus:border-brand-red transition-colors"
                value={activeTab === 'cars' ? carSearch : activeTab === 'audit' ? auditSearch : searchQuery}
                onChange={e => activeTab === 'cars' ? setCarSearch(e.target.value) : activeTab === 'audit' ? setAuditSearch(e.target.value) : setSearchQuery(e.target.value)}
              />
            </div>
          )}
          {/* Mobile new order button */}
          <button onClick={() => setNewOrderOpen(true)} className="md:hidden p-2 rounded-xl bg-brand-red text-white shrink-0">
            <Plus size={20} className="!text-white" />
          </button>
        </header>

        {/* Tab Content */}
        <AnimatePresence mode="wait">

          {/* DASHBOARD */}
          {activeTab === 'dashboard' && (
            <motion.div key="dashboard" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-8">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 md:gap-4">
                <StatCard label="In Queue"         value={stats.queued}                      icon={<ListOrdered  className="text-blue-400" />} />
                <StatCard label="Ongoing"           value={stats.ongoing}                     icon={<Wrench       className="text-brand-red" />} />
                <StatCard label="Completed"         value={stats.completed}                   icon={<CheckCircle2 className="text-green-400" />} />
                <StatCard label="Priority"          value={stats.priority}                    icon={<AlertCircle  className="text-yellow-400" />} />
                <StatCard label="Cancelled"         value={stats.cancelled}                   icon={<XCircle      className="text-red-400" />} />
                <StatCard label="Fastest Paint Job" value={fmtDuration(stats.fastestTime)}    icon={<TrendingUp   className="text-purple-400" />} />
                <StatCard label="Longest Paint Job" value={fmtDuration(stats.longestTime)}    icon={<Timer        className="text-orange-400" />} />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Active Repairs */}
                <div className="glass-card p-4 md:p-6 flex flex-col" style={{ height: 'clamp(400px, 50vh, 680px)' }}>
                  <div className="flex justify-between items-center mb-4 md:mb-6">
                    <h3 className="font-bold text-base md:text-lg flex items-center gap-2"><Timer size={20} className="text-brand-red" />Active Paint Jobs</h3>
                    <div className="flex items-center gap-2">
                      <ViewToggle listView={activeJobsView} setView={setActiveJobsView} />
                      <button onClick={() => setActiveTab('ongoing')} className="text-xs text-brand-red hover:underline">View All</button>
                    </div>
                  </div>
                  <div className={activeJobsView === 'grid' ? 'grid grid-cols-2 sm:grid-cols-3 gap-3' : 'space-y-3'}>
                    {jobs.filter(j => j.status === 'ONGOING').map(job => {
                      const matchedCar = cars.find(c => c.plateNo === job.car_plate);
                      const imgUrl = getCarImageUrl(job.car_image || matchedCar?.image || '');
                      return activeJobsView === 'grid' ? (
                        <div key={job.id} className="glass-card p-2 flex flex-col rounded-xl border border-brand-red/20">
                          <div className="relative mb-2"><img src={imgUrl} className="w-full h-20 object-cover rounded-lg" referrerPolicy="no-referrer" /></div>
                          <p className="font-bold text-[10px] uppercase leading-tight line-clamp-2">{job.car_name}</p>
                          <p className="text-[10px] text-brand-red font-bold mt-0.5"><LiveTimer startTime={job.start_time!} /></p>
                          <button onClick={() => setCompleteOpen(job)} className="btn-primary w-full py-1 rounded-lg text-[10px] mt-1.5">Complete</button>
                        </div>
                      ) : (
                        <div key={job.id} className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/5">
                          <img src={imgUrl} className="w-10 h-10 rounded-lg object-cover shrink-0" referrerPolicy="no-referrer" />
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-sm truncate">{job.car_name}</p>
                            <p className="text-xs text-white/50">{job.painter_name}</p>
                          </div>
                          <LiveTimer startTime={job.start_time!} />
                        </div>
                      );
                    })}
                    {stats.ongoing === 0 && <EmptyState message="No active paint jobs." />}
                  </div>
                </div>                {/* Recent Completions */}
                <div className="glass-card p-4 md:p-6 flex flex-col" style={{ height: 'clamp(400px, 50vh, 680px)' }}>
                  <div className="flex justify-between items-center mb-4 md:mb-6">
                    <h3 className="font-bold text-base md:text-lg flex items-center gap-2"><History size={20} className="text-brand-red" />Recent Completions</h3>
                    <div className="flex items-center gap-2">
                      <ViewToggle listView={completionsView} setView={setCompletionsView} />
                      <button onClick={() => setActiveTab('completed')} className="text-xs text-brand-red hover:underline">View All</button>
                    </div>
                  </div>
                  <div className={`flex-1 overflow-y-auto pr-1 ${completionsView === 'grid' ? 'grid grid-cols-2 sm:grid-cols-3 gap-3 content-start' : 'space-y-3'}`}>
                    {jobs.filter(j => j.status === 'COMPLETED').sort((a,b) => new Date(b.end_time!).getTime() - new Date(a.end_time!).getTime()).slice(0, 9).map(job => {
                      const matchedCar = cars.find(c => c.plateNo === job.car_plate);
                      const imgUrl = getCarImageUrl(job.car_image || matchedCar?.image || '');
                      return completionsView === 'grid' ? (
                        <div key={job.id} className="glass-card p-2 flex flex-col gap-1.5 rounded-xl border border-white/5">
                          <img src={imgUrl} className="w-full h-20 object-cover rounded-lg" referrerPolicy="no-referrer" />
                          <p className="font-bold text-[10px] uppercase leading-tight line-clamp-2">{job.car_name}</p>
                          <p className="text-[9px] text-white/50 truncate">{job.painter_name} · {fmtDuration(job.duration_seconds!)}</p>
                        </div>
                      ) : (
                        <div key={job.id} className="flex items-center gap-4 p-3 rounded-xl bg-white/5 border border-white/5">
                          <img src={imgUrl} className="w-12 h-12 rounded-lg object-cover shrink-0" referrerPolicy="no-referrer" />
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-sm uppercase truncate">{job.car_name} {job.car_plate ? `(${job.car_plate})` : ''}</p>
                            <p className="text-xs text-white/50">{job.painter_name} · {fmtDuration(job.duration_seconds!)}</p>
                          </div>
                          <CheckCircle2 size={16} className="text-green-400 shrink-0" />
                        </div>
                      );
                    })}
                    {stats.completed === 0 && <EmptyState message="No completed paint jobs yet." />}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* QUEUE */}
          {activeTab === 'queue' && (
            <motion.div key="queue" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-xl font-bold">Paint Job Queue</h3>
                <div className="flex flex-wrap items-center gap-2">
                  {(['all', 'Cash', 'Assume'] as const).map(t => {
                    const isActive = queueTermFilter === t;
                    const activeStyle = isActive && t === 'all'
                      ? (dark ? { backgroundColor: 'rgba(255,255,255,0.15)', borderColor: 'rgba(255,255,255,0.35)', color: '#fff' }
                               : { backgroundColor: '#e5e7eb', borderColor: '#d1d5db', color: '#E90100' })
                      : {};
                    return (
                      <button key={t} onClick={() => setQueueTermFilter(t)}
                        className={`text-xs font-bold px-3 py-1.5 rounded-full border transition-all ${
                          isActive
                            ? t !== 'all' ? 'bg-brand-red/20 border-brand-red/40 text-brand-red' : ''
                            : dark ? 'bg-white/5 border-white/10 text-white/50 hover:text-white hover:border-white/30'
                                   : 'bg-transparent border-gray-300 text-gray-500 hover:text-gray-800 hover:border-gray-500'
                        }`}
                        style={activeStyle}>
                        {t === 'all' ? 'All' : t}
                      </button>
                    );
                  })}
                  <div className="w-px h-5 bg-white/10" />
                  <span className="flex items-center gap-1 text-xs text-yellow-400 bg-yellow-400/10 px-2 py-1 rounded-full border border-yellow-400/20"><AlertCircle size={12} /> Priority</span>
                  <span className="flex items-center gap-1 text-xs text-blue-400 bg-blue-400/10 px-2 py-1 rounded-full border border-blue-400/20"><Clock size={12} /> Regular</span>
                  <div className="ml-1"><ViewToggle listView={queueView} setView={setQueueView} /></div>
                </div>
              </div>
              <div className={queueView === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4' : 'grid grid-cols-1 gap-4'}>
                {filteredJobs
                  .filter(j => {
                    if (j.status !== 'QUEUED' && j.status !== 'PRIORITY') return false;
                    if (queueTermFilter === 'all') return true;
                    const matched = cars.find(c => c.plateNo === j.car_plate);
                    return matched?.term === queueTermFilter;
                  })
                  .sort((a, b) => (b.priority ? 1 : 0) - (a.priority ? 1 : 0)).map(job => {
                  const isPriority = job.status === 'PRIORITY';
                  const matchedCar = cars.find(c => c.plateNo === job.car_plate);
                  const imgUrl = getCarImageUrl(job.car_image || matchedCar?.image || '');
                  return queueView === 'grid' ? (
                    <div key={job.id} className={`glass-card p-4 flex flex-col gap-3 rounded-2xl border-l-4 transition-all ${isPriority ? 'border-l-yellow-400' : 'border-l-blue-400'}`}>
                      <div className="relative overflow-hidden rounded-xl">
                        <img src={imgUrl} className="w-full h-64 rounded-xl object-cover" referrerPolicy="no-referrer" />
                        <CarTags car={matchedCar} arrivalDate={job.car_arrival_date} priority={job.priority} />
                      </div>
                      <div className="flex justify-between items-start gap-2">
                        <p className="font-bold text-sm uppercase leading-tight">{job.car_name}{job.car_plate ? ` (${job.car_plate})` : ''}</p>
                        <StatusBadge status={job.status} />
                      </div>
                      <div className="text-xs text-white/50 space-y-1">
                        <p>Arrived: {formatPH(job.car_arrival_date)}</p>
                        <p>Requested: {formatPH(job.created_at)}</p>
                        <p className="text-white/70 font-bold">{job.description || ''}</p>
                      </div>
                      {isPriority && job.priority_reason && <p className="text-xs text-yellow-400 bg-yellow-400/10 px-2 py-1 rounded-lg">{job.priority_reason}</p>}
                      <div className="grid grid-cols-3 gap-2 mt-auto pt-2">
                        <button onClick={() => setAssignOpen(job)} className="btn-primary py-2 rounded-lg text-xs">Accept</button>
                        <button onClick={() => setPriorityOpen(job)} className={`py-2 rounded-lg text-xs font-bold border transition-colors flex items-center justify-center gap-1 ${isPriority ? 'border-yellow-400/30 text-yellow-400 hover:bg-yellow-400/10' : 'border-white/10 text-white/50 hover:text-white hover:border-white/30'}`}>
                          <AlertCircle size={12} /> Priority
                        </button>
                        <button onClick={() => setCancelOpen(job)} className="py-2 rounded-lg text-xs font-bold border border-red-500/20 text-red-400 hover:bg-red-500/10 transition-colors flex items-center justify-center gap-1">
                          <XCircle size={12} /> Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div key={job.id} className={`glass-card p-4 flex items-center gap-4 rounded-2xl border-l-4 ${isPriority ? 'border-l-yellow-400' : 'border-l-blue-400'}`}>
                      <img src={imgUrl} className="w-16 h-16 rounded-xl object-cover shrink-0" referrerPolicy="no-referrer" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-bold text-sm uppercase truncate">{job.car_name}{job.car_plate ? ` (${job.car_plate})` : ''}</p>
                          <StatusBadge status={job.status} />
                        </div>
                        <p className="text-xs text-white/50">Arrived: {formatPH(job.car_arrival_date)} · Requested: {formatPH(job.created_at)}</p>
                        <p className="text-xs text-white/70 font-bold mt-1 truncate">{job.description}</p>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button onClick={() => setAssignOpen(job)} className="btn-primary w-20 py-2 rounded-lg text-xs">Accept</button>
                        <button onClick={() => setPriorityOpen(job)} className={`w-20 py-2 rounded-lg text-xs font-bold border transition-colors flex items-center justify-center gap-1 ${isPriority ? 'border-yellow-400/30 text-yellow-400 hover:bg-yellow-400/10' : 'border-white/10 text-white/50 hover:text-white hover:border-white/30'}`}>
                          <AlertCircle size={12} /> Priority
                        </button>
                        <button onClick={() => setCancelOpen(job)} className="w-20 py-2 rounded-lg text-xs font-bold border border-red-500/20 text-red-400 hover:bg-red-500/10 transition-colors flex items-center justify-center gap-1">
                          <XCircle size={12} /> Cancel
                        </button>
                      </div>
                    </div>
                  );
                })}
                {stats.queued === 0 && <EmptyState message="Queue is empty. Add a new paint job to begin." />}              </div>
            </motion.div>
          )}

          {/* ONGOING */}
          {activeTab === 'ongoing' && (
            <motion.div key="ongoing" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-xl font-bold">Ongoing Paint Jobs</h3>
                <div className="flex flex-wrap items-center gap-2">
                  {(['all', 'Cash', 'Assume'] as const).map(t => {
                    const isActive = ongoingTermFilter === t;
                    const activeStyle = isActive && t === 'all'
                      ? (dark ? { backgroundColor: 'rgba(255,255,255,0.15)', borderColor: 'rgba(255,255,255,0.35)', color: '#fff' }
                               : { backgroundColor: '#e5e7eb', borderColor: '#d1d5db', color: '#E90100' })
                      : {};
                    return (
                      <button key={t} onClick={() => setOngoingTermFilter(t)}
                        className={`text-xs font-bold px-3 py-1.5 rounded-full border transition-all ${
                          isActive
                            ? t !== 'all' ? 'bg-brand-red/20 border-brand-red/40 text-brand-red' : ''
                            : dark ? 'bg-white/5 border-white/10 text-white/50 hover:text-white hover:border-white/30'
                                   : 'bg-transparent border-gray-300 text-gray-500 hover:text-gray-800 hover:border-gray-500'
                        }`}
                        style={activeStyle}>
                        {t === 'all' ? 'All' : t}
                      </button>
                    );
                  })}
                  <div className="w-px h-5 bg-white/10" />
                  <ViewToggle listView={ongoingView} setView={setOngoingView} />
                </div>
              </div>
              {ongoingView === 'grid' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
                  {filteredJobs
                    .filter(j => {
                      if (j.status !== 'ONGOING') return false;
                      if (ongoingTermFilter === 'all') return true;
                      const matched = cars.find(c => c.plateNo === j.car_plate);
                      return matched?.term === ongoingTermFilter;
                    })
                    .map(job => {
                    const matchedCar = cars.find(c => c.plateNo === job.car_plate);
                    const imgUrl = getCarImageUrl(job.car_image || matchedCar?.image || '');
                    return (
                      <div key={job.id} className="glass-card p-5 flex flex-col rounded-2xl border-l-4 border-l-brand-red">
                        <div className="relative mb-4">
                          <img src={imgUrl} className="w-full h-52 rounded-xl object-cover" referrerPolicy="no-referrer" />
                          <CarTags car={matchedCar} arrivalDate={job.car_arrival_date} priority={job.priority} />
                        </div>
                        <div className="flex-1 flex flex-col gap-3">
                          <div>
                            <p className="font-bold text-sm uppercase">{job.car_name}{job.car_plate ? ` (${job.car_plate})` : ''}</p>
                            <p className="text-xs text-white/50 mt-1">{job.description}</p>
                          </div>
                          <div className="text-xs space-y-1">
                            <div className="flex items-center gap-2 text-white/70"><User size={12} /><span className="font-bold">{job.painter_name}</span></div>
                            <div className="flex items-center gap-2 text-white/70"><Clock size={12} /><span>Started: {formatPH(job.start_time!, 'hh:mm aa')}</span></div>
                            <div className="flex items-center gap-2 text-brand-red font-bold"><Timer size={12} /><LiveTimer startTime={job.start_time!} /></div>
                          </div>
                        </div>
                        <button onClick={() => setCompleteOpen(job)} className="btn-primary w-full py-2 rounded-xl text-sm flex items-center justify-center gap-2 mt-4">
                          <CheckCircle2 size={16} /> Complete Paint Job
                        </button>
                      </div>
                    );
                  })}
                  {stats.ongoing === 0 && <div className="col-span-full"><EmptyState message="No vehicles currently being painted." /></div>}
                </div>
              ) : (
                <div className="glass-card overflow-hidden">
                  <div className="overflow-auto h-[80vh]">
                    <table className="w-full text-left">
                      <thead className="sticky top-0 z-10"><tr className="bg-brand-dark border-b border-white/10">
                        <th className="p-4 font-bold text-sm w-[35%]">Vehicle</th>
                        <th className="p-4 font-bold text-sm w-[20%]">Paint Issue</th>
                        <th className="p-4 font-bold text-sm w-[15%]">Painter</th>
                        <th className="p-4 font-bold text-sm w-[15%]">Start Time</th>
                        <th className="p-4 font-bold text-sm w-[10%]">Duration</th>
                        <th className="p-4 font-bold text-sm w-[5%]">Action</th>
                      </tr></thead>
                      <tbody className="divide-y divide-white/5">
                        {filteredJobs.filter(j => {
                          if (j.status !== 'ONGOING') return false;
                          if (ongoingTermFilter === 'all') return true;
                          const matched = cars.find(c => c.plateNo === j.car_plate);
                          return matched?.term === ongoingTermFilter;
                        }).map(job => {
                          const matchedCar = cars.find(c => c.plateNo === job.car_plate);
                          return (
                            <tr key={job.id} className="hover:bg-white/5 transition-colors">
                              <td className="p-4 w-[35%]"><div className="flex items-center gap-3"><img src={getCarImageUrl(job.car_image || matchedCar?.image || '')} className="w-10 h-10 rounded-lg object-cover shrink-0" referrerPolicy="no-referrer" /><span className="font-bold text-sm uppercase">{job.car_name}{job.car_plate ? ` (${job.car_plate})` : ''}</span></div></td>
                              <td className="p-4 text-sm text-white/70 w-[20%] truncate max-w-0">{job.description}</td>
                              <td className="p-4 text-sm font-bold w-[15%]">{job.painter_name || '—'}</td>
                              <td className="p-4 text-sm font-mono text-white/70 w-[15%]">{formatPH(job.start_time!, 'hh:mm aa')}</td>
                              <td className="p-4 text-sm text-brand-red font-bold w-[10%]"><LiveTimer startTime={job.start_time!} /></td>
                              <td className="p-4 w-[5%]"><button onClick={() => setCompleteOpen(job)} className="btn-primary px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 whitespace-nowrap"><CheckCircle2 size={13} /> Complete</button></td>
                            </tr>
                          );
                        })}
                        {stats.ongoing === 0 && <tr><td colSpan={6} className="p-12"><EmptyState message="No vehicles currently being painted." /></td></tr>}                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* COMPLETED */}
          {activeTab === 'completed' && (
            <motion.div key="completed" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-xl font-bold">Completed Paint Jobs</h3>
                <div className="flex items-center gap-2 flex-wrap">
                  {(['all', 'Cash', 'Assume'] as const).map(t => {
                    const isActive = completedTermFilter === t;
                    const activeStyle = isActive && t === 'all'
                      ? (dark
                        ? { backgroundColor: 'rgba(255,255,255,0.15)', borderColor: 'rgba(255,255,255,0.35)', color: '#fff' }
                        : { backgroundColor: '#e5e7eb', borderColor: '#d1d5db', color: '#E90100' })
                      : {};
                    return (
                      <button key={t} onClick={() => setCompletedTermFilter(t)}
                        className={`text-xs font-bold px-3 py-1.5 rounded-full border transition-all ${
                          isActive
                            ? t !== 'all' ? 'bg-brand-red/20 border-brand-red/40 text-brand-red' : ''
                            : dark
                              ? 'bg-white/5 border-white/10 text-white/50 hover:text-white hover:border-white/30'
                              : 'bg-transparent border-gray-300 text-gray-500 hover:text-gray-800 hover:border-gray-500'
                        }`}
                        style={activeStyle}>
                        {t === 'all' ? 'All' : t}
                      </button>
                    );
                  })}
                  <span className="text-xs text-white/40 font-bold">
                    {jobs.filter(j => {
                      if (j.status !== 'COMPLETED') return false;
                      if (completedTermFilter === 'all') return true;
                      const matched = cars.find(c => c.plateNo === j.car_plate);
                      return matched?.term === completedTermFilter;
                    }).length} jobs
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredJobs
                  .filter(j => {
                    if (j.status !== 'COMPLETED') return false;
                    if (completedTermFilter === 'all') return true;
                    const matched = cars.find(c => c.plateNo === j.car_plate);
                    return matched?.term === completedTermFilter;
                  })
                  .sort((a, b) => new Date(b.end_time!).getTime() - new Date(a.end_time!).getTime())
                  .map(job => {
                    const matchedCar = cars.find(c => c.plateNo === job.car_plate);
                    return (
                      <div key={job.id} className="glass-card p-4 flex flex-col gap-3 rounded-xl border-l-4 border-l-green-400">
                        <div className="relative">
                          <img src={getCarImageUrl(job.car_image || matchedCar?.image || '')} className="w-full h-52 object-cover rounded-lg" referrerPolicy="no-referrer" />
                          <CarTags car={matchedCar} arrivalDate={job.car_arrival_date} />
                        </div>
                        <div>
                          <p className="font-bold text-sm uppercase">{job.car_name}{job.car_plate ? ` (${job.car_plate})` : ''}</p>
                          <p className="text-xs text-white/50 mt-1">{job.description}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-1 text-xs">
                          <div><span className="text-white/60">Painter</span><p className="font-bold">{job.painter_name || '—'}</p></div>
                          <div><span className="text-white/60">Duration</span><p className="font-bold text-green-400">{fmtDuration(job.duration_seconds!)}</p></div>
                          <div><span className="text-white/60">Completed</span><p className="font-bold">{formatPH(job.end_time!)}</p></div>
                          <div><span className="text-white/60">Arrival</span><p className="font-bold">{formatPH(job.car_arrival_date)}</p></div>
                        </div>
                        {job.notes && <p className="text-xs text-white/50 border-t border-white/10 pt-2">{job.notes}</p>}
                      </div>
                    );
                  })}
                {jobs.filter(j => j.status === 'COMPLETED').length === 0 && (
                  <div className="col-span-full"><EmptyState message="No completed paint jobs yet." /></div>
                )}
              </div>
            </motion.div>
          )}

          {/* CARS */}
          {activeTab === 'cars' && (
            <motion.div key="cars" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
              {/* Header row */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-xl font-bold">Available Cars</h3>
                <div className="flex items-center gap-2 flex-wrap">
                  {/* Term filter pills */}
                  {(['all', 'Cash', 'Assume'] as const).map(t => {
                    const isActive = termFilter === t;
                    let activeStyle = {};
                    let activeClass = '';
                    if (isActive) {
                      if (t === 'Cash') {
                        activeClass = 'bg-brand-red/20 border-brand-red/40 text-brand-red';
                      } else if (t === 'Assume') {
                        activeClass = 'bg-brand-red/20 border-brand-red/40 text-brand-red';
                      } else {
                        // "All" — use inline style so it works in both dark and light mode
                        activeStyle = dark
                          ? { backgroundColor: 'rgba(255,255,255,0.15)', borderColor: 'rgba(255,255,255,0.35)', color: '#fff' }
                          : { backgroundColor: '#e5e7eb', borderColor: '#d1d5db', color: '#E90100' };
                      }
                    }
                    return (
                      <button key={t} onClick={() => setTermFilter(t)}
                        className={`text-xs font-bold px-3 py-1.5 rounded-full border transition-all ${
                          isActive
                            ? activeClass
                            : dark
                              ? 'bg-white/5 border-white/10 text-white/50 hover:text-white hover:border-white/30'
                              : 'bg-transparent border-gray-300 text-gray-500 hover:text-gray-800 hover:border-gray-500'
                        }`}
                        style={activeStyle}>
                        {t === 'all' ? 'All' : t}
                      </button>
                    );
                  })}
                  <div className="w-px h-5 bg-white/10" />
                  <ViewToggle listView={carView} setView={setCarView} />
                </div>
              </div>

              {/* Count label */}
              <p className="text-xs text-white/40 font-bold">
                {filteredCars.length} car{filteredCars.length !== 1 ? 's' : ''} found
                {termFilter !== 'all' ? ` · ${termFilter} only` : ''}
              </p>

              {carView === 'grid' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
                  {filteredCars.length > 0 ? filteredCars.map(car => (
                    <div key={car.id} className="glass-card rounded-2xl overflow-hidden hover:border-brand-red/50 transition-all flex flex-col">
                      <div className="relative">
                        <img src={getCarImageUrl(car.image)} className="w-full h-48 object-cover" referrerPolicy="no-referrer" />
                        {/* Term badge */}
                        {car.term && (
                          <span className={`absolute top-2 left-2 text-white text-xs font-bold px-2.5 py-1 rounded-lg uppercase tracking-wide shadow-lg bg-brand-red`}>
                            {car.term}
                          </span>
                        )}
                        {car.transmission && (
                          <span className="badge-white-icon absolute top-2 right-2 bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded-lg uppercase flex items-center gap-1">
                            <Settings2 size={10} style={{ color: '#fff' }} />{car.transmission}
                          </span>
                        )}
                        {isNewArrival(car.arrivalDate) && (
                          <span className="absolute bottom-2 left-2 bg-green-500 text-white text-xs font-bold px-2.5 py-1 rounded-lg uppercase shadow-lg flex items-center gap-1">
                            <Star size={10} className="!text-white fill-white" />New Arrival
                          </span>
                        )}
                      </div>
                      <div className="p-4 flex flex-col gap-2 flex-1">
                        <h3 className="font-bold text-sm uppercase leading-tight">{car.name}{car.plateNo ? ` (${car.plateNo})` : ''}</h3>
                        <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                          <div>
                            <p className="text-white/40 font-bold">Year</p>
                            <p className="font-bold">{car.year || '—'}</p>
                          </div>
                          <div>
                            <p className="text-white/40 font-bold">Color</p>
                            <p className="font-bold truncate">{car.color || '—'}</p>
                          </div>
                        </div>
                        <p className="text-[11px] text-white/40 mt-auto pt-1 border-t border-white/5">
                          Arrived: {formatPH(car.arrivalDate)}
                        </p>
                      </div>
                    </div>
                  )) : <div className="col-span-full"><EmptyState message="No cars found matching your search." /></div>}
                </div>
              ) : (
                <div className="glass-card overflow-hidden">
                  <div className="overflow-auto h-[80vh]">
                    <table className="w-full text-left">
                      <thead className="sticky top-0 z-10">
                        <tr className="bg-brand-dark border-b border-white/10">
                          <th className="p-4 font-bold text-sm">Vehicle</th>
                          <th className="p-4 font-bold text-sm">Year</th>
                          <th className="p-4 font-bold text-sm">Color</th>
                          <th className="p-4 font-bold text-sm">Plate No.</th>
                          <th className="p-4 font-bold text-sm">Term</th>
                          <th className="p-4 font-bold text-sm">Date Arrived</th>
                          <th className="p-4 font-bold text-sm">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {filteredCars.length > 0 ? filteredCars.map(car => (
                          <tr key={car.id} className="hover:bg-white/5 transition-colors">
                            <td className="p-4">
                              <div className="flex items-center gap-3">
                                <img src={getCarImageUrl(car.image)} className="w-10 h-10 rounded-lg object-cover shrink-0" referrerPolicy="no-referrer" />
                                <span className="font-bold text-sm uppercase">{car.name}</span>
                              </div>
                            </td>
                            <td className="p-4 text-sm text-white/70">{car.year}</td>
                            <td className="p-4 text-sm text-white/70">{car.color || '—'}</td>
                            <td className="p-4 text-sm font-bold">{car.plateNo || '—'}</td>
                            <td className="p-4 text-sm">
                              {car.term
                                ? <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-brand-red/20 text-brand-red">{car.term}</span>
                                : '—'}
                            </td>
                            <td className="p-4 text-sm text-white/70">{formatPH(car.arrivalDate)}</td>
                            <td className="p-4 text-sm capitalize text-white/70">{car.status || '—'}</td>
                          </tr>
                        )) : (
                          <tr><td colSpan={7} className="p-12"><EmptyState message="No cars found matching your search." /></td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* AUDIT LOGS */}
          {activeTab === 'audit' && (
            <motion.div key="audit" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                <h3 className="text-xl font-bold">Audit Logs</h3>
                <div className="flex flex-wrap items-center gap-2">
                  {(['all', 'Paint Job Created', 'Paint Job Accepted', 'Paint Job Completed', 'Paint Job Cancelled', 'Priority Set'] as const).map(f => (
                    <button key={f} onClick={() => setAuditFilter(f)}
                      className={`text-xs font-bold px-3 py-1.5 rounded-full border transition-colors ${auditFilter === f
                        ? f === 'Paint Job Cancelled' ? 'bg-red-400/20 border-red-400/40 text-red-400'
                        : f === 'Paint Job Completed' ? 'bg-green-400/20 border-green-400/40 text-green-400'
                        : f === 'Paint Job Created' ? 'bg-blue-400/20 border-blue-400/40 text-blue-400'
                        : f === 'Priority Set' ? 'bg-yellow-400/20 border-yellow-400/40 text-yellow-400'
                        : f === 'Paint Job Accepted' ? 'bg-brand-red/20 border-brand-red/40 text-brand-red'
                        : 'bg-white/10 border-white/20 text-white'
                        : 'bg-white/5 border-white/10 text-white/50 hover:text-white hover:border-white/30'}`}>
                      {f === 'all' ? 'All' : f.replace('Paint Job ', '')}
                    </button>
                  ))}
                  <p className="text-xs text-white/40">{auditLogs.length} entries</p>
                </div>
              </div>
              <div className="glass-card overflow-hidden">
                <div className="overflow-auto h-[80vh]">
                  <table className="w-full text-left">
                    <thead className="sticky top-0 z-10"><tr className="bg-brand-dark border-b border-white/10">
                      <th className="p-4 font-bold text-sm w-[18%]">Timestamp</th>
                      <th className="p-4 font-bold text-sm w-[18%]">Action</th>
                      <th className="p-4 font-bold text-sm w-[20%]">Vehicle</th>
                      <th className="p-4 font-bold text-sm w-[10%]">Plate No.</th>
                      <th className="p-4 font-bold text-sm w-[10%]">Status</th>
                      <th className="p-4 font-bold text-sm w-[24%]">Details</th>
                    </tr></thead>
                    <tbody className="divide-y divide-white/5">
                      {auditLogs.length === 0
                        ? <tr><td colSpan={6} className="p-12"><EmptyState message="No logs match your filter." /></td></tr>
                        : auditLogs.map(log => {
                          const ac = log.action === 'Work Order Cancelled' ? 'text-red-400' : log.action === 'Work Order Completed' ? 'text-green-400' : log.action === 'Work Order Created' ? 'text-blue-400' : log.action === 'Priority Set' ? 'text-yellow-400' : 'text-white/70';
                          const sc = log.status === 'COMPLETED' ? 'bg-green-400/20 text-green-400' : log.status === 'CANCELLED' ? 'bg-red-400/20 text-red-400' : log.status === 'ONGOING' ? 'bg-brand-red/20 text-brand-red' : log.status === 'PRIORITY' ? 'bg-yellow-400/20 text-yellow-400' : log.status === 'QUEUED' ? 'bg-blue-400/20 text-blue-400' : 'bg-white/10 text-white/50';
                          return (
                            <tr key={log.id} className="hover:bg-white/5 transition-colors">
                              <td className="p-4 text-xs font-mono text-white/50 w-[18%]">{formatPH(log.ts, 'MMM dd, yyyy hh:mm aa')}</td>
                              <td className={`p-4 text-xs font-bold w-[18%] ${ac}`}>{log.action}</td>
                              <td className="p-4 text-sm font-bold uppercase w-[20%]">{log.car || '—'}</td>
                              <td className="p-4 text-sm w-[10%] text-white/70">{log.plate || '—'}</td>
                              <td className="p-4 w-[10%]">{log.status && <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${sc}`}>{log.status}</span>}</td>
                              <td className="p-4 text-xs text-white/60 w-[24%]">{log.details}</td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* ── MODALS ── */}

      {/* New Work Order */}
      <AnimatePresence mode="wait">
        {newOrderOpen && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.2 }} className="modal-card w-full max-w-lg p-8 relative max-h-[90vh] overflow-y-auto">
              <button type="button" onClick={() => { setNewOrderOpen(false); setNewOrderCar(null); setNewOrderDesc(''); }} className="absolute top-4 right-4 text-white/50 hover:text-white"><XCircle size={24} /></button>
              <h3 className="text-2xl font-bold mb-6">New Paint Job Request</h3>
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-bold mb-4 text-white/70">Select Vehicle</label>
                  <div className="mb-4 relative"><Search size={18} className="absolute left-3 top-3 text-white/40" /><input type="text" placeholder="Search by car name, brand, or color..." className="w-full bg-white/5 border border-white/10 rounded-xl py-2 pl-10 pr-4 focus:outline-none focus:border-brand-red text-sm" value={carSearch} onChange={e => setCarSearch(e.target.value)} /></div>
                  <div className="mb-4 flex gap-2">
                    {(['all','Cash','Assume'] as const).map(t => <button key={t} type="button" onClick={() => setTermFilter(t)} className={`flex-1 py-2 px-3 rounded-lg text-sm font-bold transition-all ${termFilter === t ? 'bg-brand-red text-white' : 'bg-white/5 text-white/70 hover:bg-white/10'}`}>{t === 'all' ? 'All' : t}</button>)}
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {filteredCars.filter(c => !carsInQueue.has(c.id)).map(car => (
                      <button key={car.id} type="button" onClick={() => setNewOrderCar(car)}
                        className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left ${newOrderCar?.id === car.id ? 'border-brand-red bg-brand-red/10' : 'border-white/10 bg-white/5 hover:border-white/30'}`}>
                        <img src={getCarImageUrl(car.image)} className="w-12 h-12 rounded-lg object-cover shrink-0" referrerPolicy="no-referrer" />
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-sm uppercase truncate">{car.name}</p>
                          <p className="text-xs text-white/50">{car.plateNo} · Arrived: {formatPH(car.arrivalDate)}</p>
                        </div>
                        {newOrderCar?.id === car.id && <CheckCircle2 size={18} className="text-brand-red shrink-0" />}
                      </button>
                    ))}
                    {filteredCars.filter(c => !carsInQueue.has(c.id)).length === 0 && <p className="text-center text-white/40 text-sm py-4">No vehicles found.</p>}
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => { setNewOrderOpen(false); setNewOrderCar(null); setNewOrderDesc(''); }} className="flex-1 py-3 rounded-xl bg-white/5 hover:bg-white/10 font-bold transition-colors">Cancel</button>
                  <button type="button" disabled={!newOrderCar} onClick={handleCreateOrder} className="flex-1 btn-primary py-3 rounded-xl disabled:opacity-40">Add to Queue</button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Assign Mechanic */}
      <AnimatePresence mode="wait">
        {assignOpen && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="modal-card w-full max-w-sm p-8 relative">
              <button type="button" onClick={() => setAssignOpen(null)} className="absolute top-4 right-4 text-white/50 hover:text-white"><XCircle size={24} /></button>
              <h3 className="text-xl font-bold mb-2">Accept Paint Job</h3>
              <p className="text-sm text-white/50 mb-6">Enter the painter's name to begin the paint job.</p>
              <div className="space-y-4">
                <div className="relative"><User size={18} className="absolute left-3 top-3 text-white/40" /><input type="text" id="mechanic-name" placeholder="Painter name..." className="w-full bg-white/5 border border-white/10 rounded-xl py-2 pl-10 pr-4 focus:outline-none focus:border-brand-red" autoFocus onKeyDown={e => { if (e.key === 'Enter') { const name = (e.target as HTMLInputElement).value.trim(); if (name && assignOpen) { handleUpdateJob(assignOpen.id, { status: 'ONGOING', painter_name: name, start_time: new Date().toISOString() }); toast.success(`Paint job started by ${name}`); setAssignOpen(null); setActiveTab('ongoing'); } } }} /></div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setAssignOpen(null)} className="flex-1 py-3 rounded-xl bg-white/5 hover:bg-white/10 font-bold transition-colors">Cancel</button>
                  <button type="button" onClick={() => { const input = document.getElementById('mechanic-name') as HTMLInputElement; const name = input?.value.trim(); if (name && assignOpen) { handleUpdateJob(assignOpen.id, { status: 'ONGOING', painter_name: name, start_time: new Date().toISOString() }); toast.success(`Paint job started by ${name}`); setAssignOpen(null); setActiveTab('ongoing'); } }} className="flex-1 btn-primary py-3 rounded-xl">Start Paint Job</button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Repair Notes */}
      <AnimatePresence mode="wait">
        {completeOpen && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="modal-card w-full max-w-sm p-8 relative">
              <button type="button" onClick={() => setCompleteOpen(null)} className="absolute top-4 right-4 text-white/50 hover:text-white"><XCircle size={24} /></button>
              <h3 className="text-xl font-bold mb-2">Complete Paint Job</h3>
              <p className="text-sm text-white/50 mb-6">Add paint notes or a summary of work performed.</p>
              <div className="space-y-4">
                <textarea id="repair-notes" placeholder="Paint notes / actions performed..." className="w-full bg-white/5 border border-white/10 rounded-xl p-4 focus:outline-none focus:border-brand-red resize-none text-sm" rows={4} autoFocus />
                <div className="flex gap-3">
                  <button type="button" onClick={() => setCompleteOpen(null)} className="flex-1 py-3 rounded-xl bg-white/5 hover:bg-white/10 font-bold transition-colors">Cancel</button>
                  <button type="button" onClick={() => { const notes = (document.getElementById('repair-notes') as HTMLTextAreaElement)?.value || ''; const now = new Date(); const duration = Math.floor((now.getTime() - new Date(completeOpen!.start_time!).getTime()) / 1000); handleUpdateJob(completeOpen!.id, { status: 'COMPLETED', end_time: now.toISOString(), duration_seconds: duration, notes }); toast.success('Paint job completed'); setCompleteOpen(null); setActiveTab('completed'); }} className="flex-1 btn-primary py-3 rounded-xl">Mark Complete</button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Priority */}
      <AnimatePresence mode="wait">
        {priorityOpen && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="modal-card w-full max-w-sm p-8 relative">
              <button type="button" onClick={() => setPriorityOpen(null)} className="absolute top-4 right-4 text-white/50 hover:text-white"><XCircle size={24} /></button>
              <h3 className="text-xl font-bold mb-2">Set Priority</h3>
              <p className="text-sm text-white/50 mb-6">Select the reason for prioritizing this work order.</p>
              <div className="space-y-3">
                {['Vehicle scheduled for viewing', 'Vehicle ready to be sold', 'Urgent inspection or release'].map(reason => (
                  <button key={reason} type="button" onClick={() => setPriorityReason(reason)}
                    className={`w-full p-3 rounded-xl border text-left text-sm font-bold transition-all ${priorityReason === reason ? 'border-yellow-400 bg-yellow-400/10 text-yellow-400' : 'border-white/10 bg-white/5 hover:border-white/30'}`}>{reason}</button>
                ))}
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setPriorityOpen(null)} className="flex-1 py-3 rounded-xl bg-white/5 hover:bg-white/10 font-bold transition-colors">Cancel</button>
                  <button type="button" onClick={() => { if (!priorityReason.trim() || !priorityOpen) return; handleUpdateJob(priorityOpen.id, { status: 'PRIORITY', priority: true, priority_reason: priorityReason }); toast.success('Priority set'); setPriorityOpen(null); setPriorityReason(''); }} className="flex-1 btn-primary py-3 rounded-xl">Confirm Priority</button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cancel */}
      <AnimatePresence mode="wait">
        {cancelOpen && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="modal-card w-full max-w-sm p-8 relative">
              <button type="button" onClick={() => setCancelOpen(null)} className="absolute top-4 right-4 text-white/50 hover:text-white"><XCircle size={24} /></button>
              <h3 className="text-xl font-bold mb-2">Cancel Work Order</h3>
              <p className="text-sm text-white/50 mb-6">Are you sure you want to cancel this work order? It can be re-submitted later.</p>
              <div className="flex gap-3">
                <button type="button" onClick={() => setCancelOpen(null)} className="flex-1 py-3 rounded-xl bg-white/5 hover:bg-white/10 font-bold transition-colors">Keep</button>
                <button type="button" onClick={() => { handleUpdateJob(cancelOpen!.id, { status: 'CANCELLED' }); toast.error(`Paint job cancelled for ${cancelOpen!.car_name}`); setCancelOpen(null); }} className="flex-1 py-3 rounded-xl bg-red-500/20 border border-red-500/30 text-red-400 hover:bg-red-500/30 font-bold transition-colors">Cancel Order</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Toaster />
    </div>
  );
}




