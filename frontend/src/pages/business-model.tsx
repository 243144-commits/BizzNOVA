import { useState, useEffect } from 'react';
import { useActiveStartup } from '@/store/active-startup';
import { api } from '@/lib/api';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Building2, TrendingUp, DollarSign, Target, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { PremiumPageShell } from '@/components/ui/premium-page-shell';

export default function BusinessModel() {
  const startupId = useActiveStartup((s) => s.startupId);
  
  const [model, setModel] = useState<any>(null);
  const [scenarios, setScenarios] = useState<any[]>([]);
  
  // Model form state
  const [modelType, setModelType] = useState('SaaS');
  const [revenueSource, setRevenueSource] = useState('');
  const [pricing, setPricing] = useState('');
  
  // Scenario form state
  const [showScenarioForm, setShowScenarioForm] = useState(false);
  const [scenarioName, setScenarioName] = useState('');
  const [customers, setCustomers] = useState(100);
  const [price, setPrice] = useState(50);
  const [growth, setGrowth] = useState(10);
  const [churn, setChurn] = useState(5);
  const [opCost, setOpCost] = useState(2000);
  const [mktCost, setMktCost] = useState(1000);

  useEffect(() => {
    if (startupId) {
      loadData();
    }
  }, [startupId]);

  const loadData = async () => {
    try {
      // Try to get model
      try {
        const res = await api.get(`/startups/${startupId}/business-model`);
        setModel(res.data);
        setModelType(res.data.model_type || 'SaaS');
        setRevenueSource(res.data.revenue_source || '');
        setPricing(res.data.pricing || '');
      } catch (e: any) {
        if (e.response?.status !== 404) throw e;
      }
      
      const scRes = await api.get(`/startups/${startupId}/revenue-scenarios`);
      setScenarios(scRes.data);
    } catch (error) {
      console.error(error);
      toast.error('Failed to load business data');
    }
  };

  const saveModel = async () => {
    if (!startupId) return;
    try {
      const res = await api.post(`/startups/${startupId}/business-model`, {
        model_type: modelType,
        revenue_source: revenueSource,
        pricing: pricing,
      });
      setModel(res.data);
      toast.success('Business model saved');
    } catch (error) {
      toast.error('Failed to save business model');
    }
  };

  const createScenario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startupId) return;
    try {
      await api.post(`/startups/${startupId}/revenue-scenarios`, {
        name: scenarioName || 'Custom Scenario',
        customers,
        price,
        monthly_growth_rate: growth,
        churn_rate: churn,
        monthly_operating_cost: opCost,
        monthly_marketing_cost: mktCost,
        months: 12
      });
      setShowScenarioForm(false);
      loadData();
      toast.success('Scenario created');
    } catch (error) {
      toast.error('Failed to create scenario');
    }
  };

  const deleteScenario = async (id: number) => {
    if (!startupId) return;
    try {
      await api.delete(`/startups/${startupId}/revenue-scenarios/${id}`);
      loadData();
      toast.success('Scenario deleted');
    } catch (error) {
      toast.error('Failed to delete scenario');
    }
  };

  if (!startupId) {
    return (
      <PremiumPageShell icon={<Building2 className="h-6 w-6" />} title="Business Model" description="Configure your model type, pricing, and simulate 12-month revenue scenarios." accent="brand">
        <div className="flex h-40 items-center justify-center text-fg-muted">
          Please select or create a startup first.
        </div>
      </PremiumPageShell>
    );
  }

  // Generate chart data based on scenarios
  const chartData = [];
  for (let m = 1; m <= 12; m++) {
    const dataPoint: any = { month: `M${m}` };
    scenarios.forEach((sc, i) => {
      // Re-calculate the specific month's revenue to plot the curve
      let currentCust = sc.customers;
      let cumRev = 0;
      let cumCost = 0;
      for (let j = 1; j <= m; j++) {
        currentCust = currentCust * (1 + sc.monthly_growth_rate/100) - (currentCust * sc.churn_rate/100);
      }
      dataPoint[`${sc.name}`] = currentCust * sc.price;
    });
    chartData.push(dataPoint);
  }

  return (
    <PremiumPageShell
      icon={<Building2 className="h-6 w-6" />}
      title="Business Model"
      description="Configure your model type, pricing, and simulate 12-month revenue scenarios."
      accent="brand"
    >
      <div className="space-y-6">

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Business Model Form */}
        <div className="col-span-1 lg:col-span-1 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl">
            <div className="flex items-center gap-3 mb-6">
              <Building2 className="w-5 h-5 text-indigo-400" />
              <h2 className="text-lg font-semibold text-white">Model Configuration</h2>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">Model Type</label>
                <select 
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-indigo-500 transition-colors"
                  value={modelType}
                  onChange={(e) => setModelType(e.target.value)}
                >
                  <option value="SaaS">SaaS (Subscription)</option>
                  <option value="Marketplace">Marketplace</option>
                  <option value="Freemium">Freemium</option>
                  <option value="E-commerce">E-commerce</option>
                  <option value="Hardware">Hardware / IoT</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">Primary Revenue Source</label>
                <input 
                  type="text"
                  placeholder="e.g. Monthly Subscriptions, Transaction Fees..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-indigo-500 transition-colors"
                  value={revenueSource}
                  onChange={(e) => setRevenueSource(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">Pricing Strategy</label>
                <input 
                  type="text"
                  placeholder="e.g. $49/mo Pro, $99/mo Teams"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-indigo-500 transition-colors"
                  value={pricing}
                  onChange={(e) => setPricing(e.target.value)}
                />
              </div>

              <button 
                onClick={saveModel}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
              >
                Save Business Model
              </button>
            </div>
          </div>
        </div>

        {/* Revenue Scenarios & Chart */}
        <div className="col-span-1 lg:col-span-2 space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                <TrendingUp className="w-5 h-5 text-emerald-400" />
                <h2 className="text-lg font-semibold text-white">12-Month Revenue Simulation</h2>
              </div>
              <button 
                onClick={() => setShowScenarioForm(!showScenarioForm)}
                className="flex items-center gap-2 text-sm bg-slate-800 hover:bg-slate-700 text-white py-1.5 px-3 rounded-lg transition-colors"
              >
                <Plus className="w-4 h-4" /> New Scenario
              </button>
            </div>
            
            {showScenarioForm && (
              <form onSubmit={createScenario} className="bg-slate-950 rounded-lg p-4 border border-slate-800 mb-6 grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="col-span-2 md:col-span-4">
                  <label className="block text-xs font-medium text-slate-500 mb-1">Scenario Name</label>
                  <input required value={scenarioName} onChange={e => setScenarioName(e.target.value)} type="text" placeholder="e.g. Optimistic Growth" className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-white text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Initial Customers</label>
                  <input required value={customers} onChange={e => setCustomers(Number(e.target.value))} type="number" className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-white text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Price ($)</label>
                  <input required value={price} onChange={e => setPrice(Number(e.target.value))} type="number" className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-white text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">MoM Growth (%)</label>
                  <input required value={growth} onChange={e => setGrowth(Number(e.target.value))} type="number" className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-white text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">MoM Churn (%)</label>
                  <input required value={churn} onChange={e => setChurn(Number(e.target.value))} type="number" className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-white text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Monthly OpEx ($)</label>
                  <input required value={opCost} onChange={e => setOpCost(Number(e.target.value))} type="number" className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-white text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Monthly CAC/Mktg ($)</label>
                  <input required value={mktCost} onChange={e => setMktCost(Number(e.target.value))} type="number" className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-white text-sm" />
                </div>
                <div className="col-span-2 flex items-end">
                  <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-1.5 px-4 rounded transition-colors text-sm">
                    Generate Projection
                  </button>
                </div>
              </form>
            )}

            {scenarios.length > 0 ? (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="month" stroke="#475569" fontSize={12} />
                    <YAxis stroke="#475569" fontSize={12} tickFormatter={(val) => `$${val/1000}k`} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#f8fafc' }}
                      itemStyle={{ color: '#f8fafc' }}
                      formatter={(value: number) => [`$${value.toFixed(0)}`, 'MRR']}
                    />
                    <Legend />
                    {scenarios.map((sc, i) => (
                      <Line 
                        key={sc.id} 
                        type="monotone" 
                        dataKey={sc.name} 
                        stroke={['#34d399', '#818cf8', '#f472b6', '#fbbf24'][i % 4]} 
                        strokeWidth={2}
                        dot={false}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-[200px] text-slate-500">
                <DollarSign className="w-12 h-12 mb-2 opacity-20" />
                <p>No scenarios created yet. Create one to see projections.</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {scenarios.map(sc => (
              <div key={sc.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl relative group">
                <button 
                  onClick={() => deleteScenario(sc.id)}
                  className="absolute top-4 right-4 text-slate-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <h3 className="font-semibold text-white mb-2 pr-8">{sc.name}</h3>
                <div className="grid grid-cols-2 gap-y-2 text-sm">
                  <div className="text-slate-400">Total Year Rev:</div>
                  <div className="text-emerald-400 font-medium text-right">${sc.annual_revenue.toLocaleString(undefined, {maximumFractionDigits: 0})}</div>
                  
                  <div className="text-slate-400">Total Costs:</div>
                  <div className="text-red-400 font-medium text-right">${sc.total_costs.toLocaleString(undefined, {maximumFractionDigits: 0})}</div>
                  
                  <div className="text-slate-400">Net Profit:</div>
                  <div className={`font-medium text-right ${sc.estimated_profit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    ${sc.estimated_profit.toLocaleString(undefined, {maximumFractionDigits: 0})}
                  </div>
                  
                  <div className="text-slate-400">Break-even:</div>
                  <div className="text-indigo-400 font-medium text-right">
                    {sc.break_even_month ? `Month ${sc.break_even_month}` : 'Not Reached'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      </div>
    </PremiumPageShell>
  );
}
