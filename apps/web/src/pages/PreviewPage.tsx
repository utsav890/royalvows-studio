import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Loader2, AlertCircle, RotateCcw, Monitor, Smartphone, Tablet, Maximize2, Minimize2 } from 'lucide-react';
import { api } from '@/services/api';
import { buildInitialWebsiteState } from '@/website/defaults';
import { RoyalBurgundyWebsite } from '@/website/RoyalBurgundyWebsite';
import type { Project, WebsiteThemeConfig, WebsiteContentConfig } from '@/types';

type DeviceMode = 'desktop' | 'tablet' | 'mobile';

export function PreviewPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [device, setDevice] = useState<DeviceMode>('desktop');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [data, setData] = useState<{ project: Project; events: any[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<WebsiteThemeConfig | null>(null);
  const [content, setContent] = useState<WebsiteContentConfig | null>(null);

  useEffect(() => {
    if (!projectId) return;
    setLoading(true);
    Promise.all([api.getProject(projectId), api.getProjectEvents(projectId)])
      .then(([projectRes, eventsRes]) => {
        const { theme: t, content: c } = buildInitialWebsiteState(projectRes, eventsRes);
        setTheme(t);
        setContent(c);
        setData({ project: projectRes, events: eventsRes });
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Project not found');
      })
      .finally(() => setLoading(false));
  }, [projectId]);

  const frameWidth =
    device === 'mobile' ? 'w-[390px] max-w-full' : device === 'tablet' ? 'w-[768px] max-w-full' : 'w-full max-w-5xl';

  if (loading) {
    return (
      <div className="min-h-screen bg-ivory-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-antique-gold-950 animate-spin" />
      </div>
    );
  }

  if (error || !data || !theme || !content) {
    return (
      <div className="min-h-screen bg-ivory-50 flex flex-col items-center justify-center p-6 text-center">
        <AlertCircle className="w-12 h-12 text-red-500 mb-3" />
        <h1 className="font-heading text-2xl text-burgundy-950 mb-1">Preview Unavailable</h1>
        <p className="text-sm text-champagne-600">{error || 'This project could not be loaded.'}</p>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen bg-ivory-50 flex flex-col ${isFullscreen ? 'fixed inset-0 z-50' : ''}`}
      style={{ backgroundColor: theme.backgroundColor }}
    >
      {!isFullscreen && (
        <header className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-white border-b border-champagne-200 shadow-sm shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-heading text-base font-semibold tracking-wide text-burgundy-950 truncate">
              Preview · {data.project.title}
            </span>
          </div>
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-champagne-100 border border-champagne-300">
            {([
              { id: 'desktop' as const, label: 'Desktop', Icon: Monitor },
              { id: 'tablet' as const, label: 'Tablet', Icon: Tablet },
              { id: 'mobile' as const, label: 'Mobile', Icon: Smartphone },
            ]).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setDevice(id)}
                title={`${label} frame`}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                  device === id
                    ? 'bg-burgundy-950 text-white'
                    : 'text-dark-brown-700 hover:text-burgundy-950'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{label}</span>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsFullscreen(true)}
              className="p-1.5 rounded-lg bg-champagne-100 hover:bg-champagne-200 text-dark-brown-700"
              title="Fullscreen preview"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </header>
      )}

      {isFullscreen && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsFullscreen(false)}
            className="p-2 rounded-lg bg-white/90 backdrop-blur shadow-lg text-dark-brown-700 hover:bg-champagne-100"
            title="Exit fullscreen"
          >
            <Minimize2 className="w-4 h-4" />
          </button>
        </div>
      )}

      <div
        className={`flex-1 overflow-y-auto overflow-x-clip flex justify-center ${isFullscreen ? 'p-0' : 'p-4 sm:p-6'}`}
      >
        <div
          className={`${frameWidth} transition-all duration-300 mx-auto ${
            device === 'mobile'
              ? 'rounded-[2rem] border-[6px] border-dark-brown-900 shadow-2xl overflow-hidden bg-white h-fit'
              : device === 'tablet'
                ? 'rounded-2xl border-4 border-dark-brown-900 shadow-2xl overflow-hidden bg-white h-fit'
                : 'rounded-xl shadow-2xl overflow-hidden bg-white h-fit'
          }`}
        >
          <RoyalBurgundyWebsite
            project={data.project}
            theme={theme}
            content={content}
            isPreview
            isMobilePreview={device === 'mobile'}
          />
        </div>
      </div>

      {!isFullscreen && (
        <footer className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-white border-t border-champagne-200 shrink-0">
          <div className="flex items-center gap-1.5 text-xs text-champagne-600">
            <span>Shareable preview link — refresh to reload</span>
          </div>
          <div className="flex items-center gap-1.5">
            <a
              href={`/preview/${projectId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary py-1.5 px-2.5 text-xs shrink-0 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1" />
              Open in New Tab
            </a>
          </div>
        </footer>
      )}
    </div>
  );
}