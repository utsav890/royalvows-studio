import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Play, Pause, Download, Loader2, AlertCircle, RotateCcw, Film, CheckCircle, XCircle } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { api } from '@/services/api';
import { useProject, useProjects } from '@/hooks/useProjects';
import { formatDate } from '@/lib/utils';
import type { Project, RenderJob } from '@/types';

export function RenderPage() {
  const { id: paramId } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const { data: projectsData } = useProjects(1, 50);
  const id = paramId || projectsData?.items?.[0]?.id || '';
  const { data: project, isLoading, error } = useProject(id);
  const reelDurationFromUrl = searchParams.get('reelDuration');
  const [renderJob, setRenderJob] = useState<RenderJob | null>(null);
  const [renderHistory, setRenderHistory] = useState<RenderJob[]>([]);
  const [isRendering, setIsRendering] = useState(false);
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (project) {
      fetchRenderHistory();
    }
  }, [project]);

  const fetchRenderHistory = async () => {
    if (!id) return;
    try {
      const history = await api.getProjectRenders(id);
      setRenderHistory(history);
      // Check for active render job
      const activeJob = history.find(job => 
        ['queued', 'preparing', 'rendering', 'encoding'].includes(job.status)
      );
      if (activeJob) {
        setRenderJob(activeJob);
        pollRenderStatus(activeJob.id);
      } else if (history.length > 0) {
        setRenderJob(history[0]);
      }
    } catch (err) {
      console.error('Failed to fetch render history:', err);
    }
  };

  const pollRenderStatus = async (jobId: string) => {
    try {
      const job = await api.getRenderJob(jobId);
      setRenderJob(job);
      
      if (['queued', 'preparing', 'rendering', 'encoding'].includes(job.status)) {
        setTimeout(() => pollRenderStatus(jobId), 3000);
      } else if (job.status === 'completed') {
        setIsRendering(false);
        fetchRenderHistory();
      } else if (job.status === 'failed') {
        setIsRendering(false);
        setErrorMessage(job.error_message || 'Rendering failed');
        fetchRenderHistory();
      }
    } catch (err) {
      console.error('Failed to poll render status:', err);
      setIsRendering(false);
    }
  };

  const handleStartRender = async () => {
    if (!id) return;
    setIsRendering(true);
    setErrorMessage(null);
    try {
      const job = await api.startRender(id);
      setRenderJob(job);
      pollRenderStatus(job.id);
    } catch (err) {
      setIsRendering(false);
      setErrorMessage(err instanceof Error ? err.message : 'Failed to start render');
    }
  };

  const handleDownload = async (jobId: string) => {
    try {
      const blob = await api.downloadRender(jobId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `royalvows-${project?.bride_name}-${project?.groom_name}-${Date.now()}.mp4`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Failed to download:', err);
      alert('Failed to download video');
    }
  };

  const handleRetry = () => {
    setErrorMessage(null);
    handleStartRender();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-antique-gold-950 animate-spin" aria-hidden="true" />
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" aria-hidden="true" />
        <h2 className="font-heading text-xl text-burgundy-950 mb-2">Project not found</h2>
        <NavLink to="/" className="btn-primary inline-flex">
          <ArrowLeft className="w-4 h-4 mr-1" aria-hidden="true" />
          Back to Dashboard
        </NavLink>
      </div>
    );
  }

  const currentJob = renderJob;
  const isActive = currentJob && ['queued', 'preparing', 'rendering', 'encoding'].includes(currentJob.status);
  const isCompleted = currentJob?.status === 'completed';
  const isFailed = currentJob?.status === 'failed';

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8">
        <NavLink to="/" className="btn-ghost mb-4 inline-flex">
          <ArrowLeft className="w-4 h-4 mr-1" aria-hidden="true" />
          Back to Dashboard
        </NavLink>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-heading text-3xl font-semibold text-burgundy-950">Render Video</h1>
            <p className="text-champagne-600 mt-1">{project.bride_name} & {project.groom_name} · {project.template_id}</p>
          </div>
          <NavLink to={`/projects/${id}/edit`} className="btn-secondary">
            Edit Details
          </NavLink>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Preview Panel */}
        <div className="card-premium overflow-hidden">
          <div className="rv-render-preview relative bg-burgundy-50">
            {project.template_id === 'royal-burgundy' && (
              <RoyalBurgundyPreview 
                project={project} 
                playing={previewPlaying}
              />
            )}
            
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setPreviewPlaying(!previewPlaying)}
                    className="p-2 bg-white/20 rounded-full hover:bg-white/30 text-white transition-colors"
                    aria-label={previewPlaying ? 'Pause' : 'Play'}
                  >
                    {previewPlaying ? (
                      <Pause className="w-5 h-5" aria-hidden="true" />
                    ) : (
                      <Play className="w-5 h-5" aria-hidden="true" />
                    )}
                  </button>
                  <span className="text-sm text-white/80 font-mono">0:00 / 0:55</span>
                </div>
                <button
                  onClick={() => { /* fullscreen */ }}
                  className="p-2 bg-white/20 rounded-full hover:bg-white/30 text-white transition-colors"
                  aria-label="Fullscreen"
                >
                  <Film className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
          
          <div className="p-4 border-t border-champagne-100">
            <h3 className="font-heading font-medium text-burgundy-950">Preview</h3>
            <p className="text-sm text-champagne-600 mt-1">Review your invitation before rendering</p>
          </div>
        </div>

        {/* Render Panel */}
        <div className="card-premium p-6 space-y-6">
          <h2 className="font-heading text-xl font-semibold text-burgundy-950">Generate Video</h2>
          
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-champagne-600">Resolution</span>
              <span className="font-medium text-dark-brown-900">1080 × 1920 (Vertical)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-champagne-600">Frame Rate</span>
              <span className="font-medium text-dark-brown-900">30 FPS</span>
            </div>
            <div className="flex justify-between">
              <span className="text-champagne-600">Duration</span>
              <span className="font-medium text-dark-brown-900">
                {reelDurationFromUrl ? `~${reelDurationFromUrl} seconds` : '~55 seconds'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-champagne-600">Format</span>
              <span className="font-medium text-dark-brown-900">MP4 (H.264/AAC)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-champagne-600">Template</span>
              <span className="font-medium text-dark-brown-900">Royal Burgundy</span>
            </div>
          </div>

          <div className="p-4 bg-champagne-50 rounded-lg border border-champagne-100">
            <h4 className="font-heading font-medium text-burgundy-950 mb-2">Estimated Render Time</h4>
            <p className="text-champagne-600 text-sm">2-5 minutes depending on system performance</p>
          </div>

          {/* Render Button / Progress */}
          {isActive && currentJob && (
            <RenderProgress job={currentJob} />
          )}

          {isCompleted && currentJob && (
            <RenderComplete 
              onDownload={() => handleDownload(currentJob.id)} 
              onNewRender={handleStartRender}
            />
          )}

          {isFailed && (
            <RenderFailed 
              error={errorMessage || currentJob?.error_message || 'Unknown error'} 
              onRetry={handleRetry}
            />
          )}

          {!isActive && !isCompleted && !isFailed && (
            <button
              onClick={handleStartRender}
              disabled={isRendering}
              className="btn-primary w-full py-4 text-lg"
            >
              <Film className="w-5 h-5 mr-2" aria-hidden="true" />
              Generate Video
            </button>
          )}

          {/* Render History */}
          {renderHistory.length > 0 && (
            <div className="pt-6 border-t border-champagne-100">
              <h3 className="font-heading font-medium text-burgundy-950 mb-4">Render History</h3>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {renderHistory.map((job) => (
                  <RenderHistoryItem key={job.id} job={job} onDownload={() => handleDownload(job.id)} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function RenderProgress({ job }: { job: RenderJob }) {
  const statusLabels: Record<string, string> = {
    queued: 'Queued',
    preparing: 'Preparing assets...',
    rendering: 'Rendering frames...',
    encoding: 'Encoding video...',
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="font-medium text-burgundy-950">{statusLabels[job.status] || job.status}</span>
        <span className="text-sm text-champagne-600 font-mono">{job.progress}%</span>
      </div>
      <div className="h-2 bg-champagne-200 rounded-full overflow-hidden">
        <div
          className="h-full bg-antique-gold-950 transition-all duration-300"
          style={{ width: `${job.progress}%` }}
        />
      </div>
      <p className="text-sm text-champagne-500 text-center">
        This may take a few minutes. Please don't close this page.
      </p>
    </div>
  );
}

function RenderComplete({ onDownload, onNewRender }: { onDownload: () => void; onNewRender: () => void }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
        <CheckCircle className="w-6 h-6 text-emerald-600 flex-shrink-0" aria-hidden="true" />
        <div>
          <p className="font-medium text-emerald-800">Video rendered successfully!</p>
          <p className="text-sm text-emerald-600">Ready for download</p>
        </div>
      </div>
      <div className="flex gap-3">
        <button onClick={onDownload} className="btn-primary flex-1">
          <Download className="w-4 h-4 mr-1" aria-hidden="true" />
          Download MP4
        </button>
        <button onClick={onNewRender} className="btn-secondary flex-1">
          <RotateCcw className="w-4 h-4 mr-1" aria-hidden="true" />
          Render Again
        </button>
      </div>
    </div>
  );
}

function RenderFailed({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
        <XCircle className="w-6 h-6 text-red-600 flex-shrink-0" aria-hidden="true" />
        <div>
          <p className="font-medium text-red-800">Rendering failed</p>
          <p className="text-sm text-red-600">{error}</p>
        </div>
      </div>
      <button onClick={onRetry} className="btn-primary w-full">
        <RotateCcw className="w-4 h-4 mr-1" aria-hidden="true" />
        Try Again
      </button>
    </div>
  );
}

function RenderHistoryItem({ job, onDownload }: { job: RenderJob; onDownload: () => void }) {
  const statusColors: Record<string, string> = {
    completed: 'bg-emerald-100 text-emerald-700',
    failed: 'bg-red-100 text-red-700',
    rendering: 'bg-antique-gold-100 text-antique-gold-700',
  };

  return (
    <div className="flex items-center justify-between p-3 bg-white border border-champagne-100 rounded-lg">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-burgundy-100 rounded-lg flex items-center justify-center">
          <Film className="w-4 h-4 text-burgundy-700" aria-hidden="true" />
        </div>
        <div>
          <p className="font-medium text-dark-brown-900 text-sm">Render #{job.id.slice(-6)}</p>
          <p className="text-xs text-champagne-500">{new Date(job.created_at).toLocaleString()}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className={`px-2 py-1 text-xs rounded-full ${statusColors[job.status] || 'bg-gray-100 text-gray-700'}`}>
          {job.status}
        </span>
        {job.status === 'completed' && (
          <button onClick={onDownload} className="btn-ghost p-1" aria-label="Download">
            <Download className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

// Preview component with animated playback timer and visual motion
function RoyalBurgundyPreview({ project, playing }: { project: Project; playing: boolean }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!playing) {
      setElapsed(0);
      return;
    }
    const start = Date.now();
    const id = setInterval(() => {
      const now = Math.floor((Date.now() - start) / 1000);
      if (now >= 55) {
        setElapsed(55);
        clearInterval(id);
      } else {
        setElapsed(now);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [playing]);

  const pad = (n: number) => String(Math.floor(n)).padStart(2, '0');
  const minutes = pad(elapsed / 60);
  const seconds = pad(elapsed % 60);

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <div className={`text-center p-8 ${playing ? 'animate-pulse' : ''}`}>
        <div className={`w-20 h-20 mx-auto mb-4 bg-burgundy-950 rounded-full flex items-center justify-center transition-all duration-300 ${playing ? 'scale-110 rotate-12' : ''}`}>
          <span className={`text-3xl text-antique-gold-950 ${playing ? 'animate-spin' : ''}`}>👑</span>
        </div>
        <h3 className="font-heading text-2xl font-semibold text-burgundy-950 mb-2">
          {project.bride_name} & {project.groom_name}
        </h3>
        <p className="text-champagne-600">{formatDate(project.wedding_date)}</p>
        <p className="text-champagne-600">{project.venue_name}</p>
        <p className={`text-sm text-champagne-500 mt-4 ${playing ? 'animate-bounce' : ''}`}>
          {playing ? '▶ Playing preview...' : '▶ Click to preview'}
        </p>
        <div className="mt-6 flex items-center gap-2 text-xs font-mono text-burgundy-700">
          <span>{minutes}:{seconds}</span>
          <span>/ 0:55</span>
        </div>
      </div>
    </div>
  );
}