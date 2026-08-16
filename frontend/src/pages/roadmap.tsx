import { useState, useEffect } from 'react';
import { useActiveStartup } from '@/store/active-startup';
import { api } from '@/lib/api';
import { ListTodo, GitMerge, Layout, Sparkles, CheckCircle2, Circle, AlertCircle, Plus, Trash2, Map } from 'lucide-react';
import toast from 'react-hot-toast';
import { PremiumPageShell } from '@/components/ui/premium-page-shell';
import { Button } from '@/components/ui/button';

export default function Roadmap() {
  const startupId = useActiveStartup((s) => s.startupId);
  
  const [features, setFeatures] = useState<any[]>([]);
  const [roadmaps, setRoadmaps] = useState<any[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  // New Feature Form
  const [showFeatureForm, setShowFeatureForm] = useState(false);
  const [featureName, setFeatureName] = useState('');
  const [featureDesc, setFeatureDesc] = useState('');
  const [featurePriority, setFeaturePriority] = useState('Medium');
  const [featureImpact, setFeatureImpact] = useState('Medium');

  useEffect(() => {
    if (startupId) {
      loadData();
    }
  }, [startupId]);

  const loadData = async () => {
    try {
      const fRes = await api.get(`/startups/${startupId}/features`);
      setFeatures(fRes.data);

      const rRes = await api.get(`/startups/${startupId}/roadmap`);
      setRoadmaps(rRes.data);
    } catch (error) {
      console.error(error);
      toast.error('Failed to load roadmap data');
    }
  };

  const createFeature = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startupId) return;
    try {
      await api.post(`/startups/${startupId}/features`, {
        name: featureName,
        description: featureDesc,
        priority: featurePriority,
        impact: featureImpact,
        estimated_effort: "Medium",
        status: "To Do"
      });
      setFeatureName('');
      setFeatureDesc('');
      setShowFeatureForm(false);
      loadData();
      toast.success('Feature added to backlog');
    } catch (error) {
      toast.error('Failed to add feature');
    }
  };

  const deleteFeature = async (id: number) => {
    if (!startupId) return;
    try {
      await api.delete(`/startups/${startupId}/features/${id}`);
      loadData();
      toast.success('Feature removed');
    } catch (error) {
      toast.error('Failed to remove feature');
    }
  };

  const generateRoadmap = async () => {
    if (!startupId) return;
    setIsGenerating(true);
    try {
      const res = await api.post(`/startups/${startupId}/roadmap/generate`);
      setRoadmaps(res.data);
      toast.success('AI Roadmap Generated');
    } catch (error) {
      toast.error('Failed to generate roadmap');
    } finally {
      setIsGenerating(false);
    }
  };

  if (!startupId) {
    return (
      <PremiumPageShell icon={<Map className="h-6 w-6" />} title="MVP Builder & Roadmap" description="Plan your features and generate an AI-powered execution roadmap." accent="emerald">
        <div className="flex h-40 items-center justify-center text-fg-muted">
          Please select or create a startup first.
        </div>
      </PremiumPageShell>
    );
  }

  const getPriorityColor = (p: string) => {
    switch (p.toLowerCase()) {
      case 'high': return 'text-red-400 bg-red-400/10 border-red-400/20';
      case 'medium': return 'text-amber-400 bg-amber-400/10 border-amber-400/20';
      case 'low': return 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20';
      default: return 'text-slate-400 bg-slate-800 border-slate-700';
    }
  };

  return (
    <PremiumPageShell
      icon={<Map className="h-6 w-6" />}
      title="MVP Builder & Roadmap"
      description="Plan your features and generate an AI-powered execution roadmap."
      accent="emerald"
      actions={
        <Button
          onClick={generateRoadmap}
          disabled={isGenerating}
        >
          <Sparkles className="w-4 h-4" />
          {isGenerating ? 'Generating...' : 'Generate Roadmap'}
        </Button>
      }
    >
      <div className="space-y-6">

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* MVP Features Backlog */}
        <div className="col-span-1 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                <Layout className="w-5 h-5 text-indigo-400" />
                <h2 className="text-lg font-semibold text-white">Feature Backlog</h2>
              </div>
              <button 
                onClick={() => setShowFeatureForm(!showFeatureForm)}
                className="flex items-center gap-2 text-sm bg-slate-800 hover:bg-slate-700 text-white py-1.5 px-3 rounded-lg transition-colors"
              >
                <Plus className="w-4 h-4" /> Add Feature
              </button>
            </div>

            {showFeatureForm && (
              <form onSubmit={createFeature} className="bg-slate-950 rounded-lg p-4 border border-slate-800 mb-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Feature Name</label>
                  <input required value={featureName} onChange={e => setFeatureName(e.target.value)} type="text" placeholder="e.g. User Authentication" className="w-full bg-slate-900 border border-slate-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-indigo-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Description</label>
                  <textarea value={featureDesc} onChange={e => setFeatureDesc(e.target.value)} rows={2} placeholder="Briefly describe the feature..." className="w-full bg-slate-900 border border-slate-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-indigo-500" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1">Priority</label>
                    <select value={featurePriority} onChange={e => setFeaturePriority(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-indigo-500">
                      <option>High</option>
                      <option>Medium</option>
                      <option>Low</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1">Impact</label>
                    <select value={featureImpact} onChange={e => setFeatureImpact(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-indigo-500">
                      <option>High</option>
                      <option>Medium</option>
                      <option>Low</option>
                    </select>
                  </div>
                </div>
                <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-lg transition-colors">
                  Save Feature
                </button>
              </form>
            )}

            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
              {features.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <ListTodo className="w-12 h-12 mx-auto mb-3 opacity-20" />
                  <p>Your backlog is empty. Start adding MVP features.</p>
                </div>
              ) : (
                features.map(f => (
                  <div key={f.id} className="bg-slate-950 border border-slate-800 rounded-lg p-4 group relative">
                    <button onClick={() => deleteFeature(f.id)} className="absolute top-4 right-4 text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <h3 className="font-semibold text-white mb-1 pr-8">{f.name}</h3>
                    {f.description && <p className="text-sm text-slate-400 mb-3">{f.description}</p>}
                    <div className="flex items-center gap-2 text-xs">
                      <span className={`px-2 py-1 rounded border ${getPriorityColor(f.priority)}`}>
                        Priority: {f.priority}
                      </span>
                      <span className={`px-2 py-1 rounded border ${getPriorityColor(f.impact)}`}>
                        Impact: {f.impact}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Product Roadmap */}
        <div className="col-span-1 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl h-full">
            <div className="flex items-center gap-3 mb-6">
              <GitMerge className="w-5 h-5 text-emerald-400" />
              <h2 className="text-lg font-semibold text-white">Execution Roadmap</h2>
            </div>

            {roadmaps.length === 0 ? (
              <div className="text-center py-12 text-slate-500 flex flex-col items-center">
                <AlertCircle className="w-12 h-12 mb-3 opacity-20" />
                <p>No roadmap generated yet.</p>
                <p className="text-sm mt-1">Click "Generate Roadmap" to let AI plan your execution phases.</p>
              </div>
            ) : (
              <div className="relative border-l border-slate-800 ml-3 space-y-8 pb-4">
                {roadmaps.map((phase, idx) => (
                  <div key={phase.id} className="relative pl-6">
                    <div className="absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]"></div>
                    <div className="bg-slate-950 border border-slate-800 rounded-lg p-4">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-semibold text-emerald-400">Phase {phase.phase}: {phase.name}</h3>
                        {phase.timeline && (
                          <span className="text-xs text-slate-500 bg-slate-900 px-2 py-1 rounded border border-slate-800">
                            {phase.timeline}
                          </span>
                        )}
                      </div>
                      {phase.goals && (
                        <p className="text-sm text-slate-300 mb-2">{phase.goals}</p>
                      )}
                      {phase.tasks && (
                        <div className="text-sm text-slate-400 bg-slate-900/50 p-2 rounded">
                          <span className="block text-xs font-medium text-slate-500 mb-1">Key Focus</span>
                          {phase.tasks}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
      </div>
    </PremiumPageShell>
  );
}
