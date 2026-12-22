import { useEffect, useState } from 'react';
import {
  Globe,
  Copy,
  Share2,
  Download,
  FileArchive,
  QrCode,
  RefreshCw,
  EyeOff,
  ExternalLink,
  Loader2,
  AlertTriangle,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '@/services/api';
import { useToast } from '@/components/Toast';
import type { PublishStatusData } from '@/types';

export function PublishedInvitationsPage() {
  const { success, error: toastError } = useToast();
  const [items, setItems] = useState<PublishStatusData[]>([]);
  const [loading, setLoading] = useState(true);

  // Update / Edit Publish Settings modal
  const [editing, setEditing] = useState<PublishStatusData | null>(null);
  const [editSlug, setEditSlug] = useState('');
  const [editBaseUrl, setEditBaseUrl] = useState('');
  const [editNoindex, setEditNoindex] = useState(false);
  const [editOgImg, setEditOgImg] = useState('');
  const [editUseRootUrl, setEditUseRootUrl] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

  // QR Modal
  const [qrTarget, setQrTarget] = useState<PublishStatusData | null>(null);
  const [qrFg, setQrFg] = useState('#0F4C5C');
  const [qrBg, setQrBg] = useState('#FFFFFF');
  const [qrFrame, setQrFrame] = useState(true);

  // WhatsApp Share Modal
  const [waTarget, setWaTarget] = useState<PublishStatusData | null>(null);
  const [waMessage, setWaMessage] = useState('');

  const loadPublished = async () => {
    setLoading(true);
    try {
      const res = await api.listPublishedInvitations();
      setItems(res);
    } catch (err) {
      toastError('Failed to load published invitations', err instanceof Error ? err.message : '');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPublished();
  }, []);

  const openEditModal = (item: PublishStatusData) => {
    setEditing(item);
    setEditSlug(item.publish_slug || '');
    setEditBaseUrl(item.public_base_url || '');
    setEditNoindex(item.noindex);
    setEditOgImg(item.og_image_url || '');
    setEditUseRootUrl(item.use_root_url ?? true);
  };

  const handleUpdatePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setIsUpdating(true);
    try {
      await api.publishProject(editing.project_id, editBaseUrl.trim() || undefined, editUseRootUrl, {
        slug: editSlug.trim() || undefined,
        noindex: editNoindex,
        og_image_url: editOgImg.trim() || undefined,
      });
      success('Published invitation updated', 'Slug & hosting settings saved.');
      setEditing(null);
      await loadPublished();
    } catch (err) {
      toastError('Update failed', err instanceof Error ? err.message : 'Check slug format');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleUnpublish = async (item: PublishStatusData) => {
    if (!confirm(`Unpublish "${item.title}"? Guests will no longer be able to access the live route.`)) return;
    try {
      await api.unpublishProject(item.project_id);
      success('Unpublished', `${item.title} is now unpublished.`);
      await loadPublished();
    } catch (err) {
      toastError('Failed to unpublish', err instanceof Error ? err.message : '');
    }
  };

  const handleRemoveUrl = async (item: PublishStatusData) => {
    if (!confirm(`Remove the hosted public URL from "${item.title}"?`)) return;
    try {
      await api.removePublicUrl(item.project_id);
      success('Public URL removed', `Hosted URL cleared for ${item.title}.`);
      await loadPublished();
    } catch (err) {
      toastError('Failed to remove URL', err instanceof Error ? err.message : '');
    }
  };

  const openWhatsAppModal = (item: PublishStatusData) => {
    setWaTarget(item);
    const link = item.public_url || '(Deploy your exported HTML/ZIP online and set your Public URL first)';
    setWaMessage(
      `With immense joy, we invite you to celebrate ${item.title}.\n\n` +
        `View our wedding invitation:\n${link}\n\n` +
        `With love & blessings`
    );
  };

  const qrQuery = (format: 'png' | 'svg', size = 600) =>
    `/api/projects/${qrTarget?.project_id}/qr-code?format=${format}&fg=${encodeURIComponent(qrFg)}&bg=${encodeURIComponent(qrBg)}&size=${size}&frame=${qrFrame}`;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-semibold text-burgundy-950">Published Invitations</h1>
        <p className="text-sm text-champagne-600 mt-1">
          Manage live slugs, static ZIP/HTML exports, WhatsApp sharing, and QR codes.
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-antique-gold-950" />
        </div>
      ) : items.length === 0 ? (
        <div className="card p-12 text-center space-y-2">
          <Globe className="w-12 h-12 text-champagne-400 mx-auto" />
          <h2 className="font-heading text-xl text-burgundy-950">No published invitations yet</h2>
          <p className="text-xs text-champagne-600">
            Open any project in <strong>Website Studio</strong> and click <strong>Publish</strong> to generate a slug and export package.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {items.map((item) => (
            <article key={item.project_id} className="card p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-heading text-2xl font-semibold text-burgundy-950">{item.title}</h2>
                  <p className="text-xs text-champagne-600 capitalize">
                    Template: {item.template_id.replace(/-/g, ' ')} · v{item.published_version}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                    item.is_published
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-champagne-100 text-dark-brown-700'
                  }`}
                >
                  {item.is_published ? 'Published' : 'Unpublished'}
                </span>
              </div>

              {item.public_url ? (
                <div className="p-3 rounded-lg bg-burgundy-50 border border-burgundy-100 text-xs flex items-center justify-between gap-2">
                  <span className="font-mono text-burgundy-950 truncate">{item.public_url}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(item.public_url!);
                        success('Copied', 'Public URL copied to clipboard.');
                      }}
                      className="btn-ghost p-1.5"
                      title="Copy public link"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleRemoveUrl(item)}
                      className="btn-ghost p-1.5 text-red-600 hover:text-red-700 hover:bg-red-50"
                      title="Remove public URL"
                      aria-label="Remove public URL"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>
                    No verified public domain configured. Local preview: <code>{item.local_preview_path}</code>. Export the ZIP/HTML to Netlify Drop or Vercel and set your Public URL.
                  </span>
                </div>
              )}

              <div className="text-xs text-champagne-600 flex flex-wrap gap-4">
                <span>Published: {item.published_at ? new Date(item.published_at).toLocaleDateString() : '—'}</span>
                <span>Updated: {item.last_published_update_at ? new Date(item.last_published_update_at).toLocaleString() : '—'}</span>
                <span>SEO: {item.noindex ? 'Private (noindex)' : 'Indexable'}</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-champagne-100">
                {item.local_preview_path && item.is_published && (
                  <a
                    href={item.public_url || item.local_preview_path}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary text-xs py-2 px-3"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open Live
                  </a>
                )}
                <button onClick={() => openWhatsAppModal(item)} className="btn-secondary text-xs py-2 px-3">
                  <Share2 className="w-3.5 h-3.5" />
                  WhatsApp
                </button>
                <button
                  onClick={() => setQrTarget(item)}
                  disabled={!item.hosting_configured}
                  title={item.hosting_configured ? 'Generate QR code' : 'Requires verified public URL'}
                  className="btn-secondary text-xs py-2 px-3 disabled:opacity-40"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  QR Code
                </button>
                <a
                  href={`/api/projects/${item.project_id}/export?format=zip`}
                  className="btn-ghost text-xs py-2 px-3 border border-champagne-200"
                >
                  <FileArchive className="w-3.5 h-3.5" />
                  ZIP
                </a>
                <a
                  href={`/api/projects/${item.project_id}/export?format=html`}
                  className="btn-ghost text-xs py-2 px-3 border border-champagne-200"
                >
                  <Download className="w-3.5 h-3.5" />
                  HTML
                </a>
                <button
                  onClick={() => openEditModal(item)}
                  className="btn-ghost text-xs py-2 px-3 border border-champagne-200"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Update
                </button>
                {item.is_published && (
                  <button
                    onClick={() => handleUnpublish(item)}
                    className="btn-ghost text-xs py-2 px-3 text-red-600 hover:bg-red-50"
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    Unpublish
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Update Publish Settings Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleUpdatePublish} className="bg-white rounded-2xl border border-champagne-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-xl font-semibold text-burgundy-950">Publish Settings</h3>
              <button type="button" onClick={() => setEditing(null)} className="p-1"><X className="w-5 h-5" /></button>
            </div>
            <div>
              <label className="label-field text-xs">Custom Slug</label>
              <input className="input-field py-2 text-sm" value={editSlug} onChange={(e) => setEditSlug(e.target.value)} />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="label-field text-xs mb-0">Hosted Public Base URL</label>
                {editBaseUrl && (
                  <button
                    type="button"
                    onClick={() => setEditBaseUrl('')}
                    className="text-[11px] font-medium text-red-600 hover:text-red-700"
                  >
                    Remove URL
                  </button>
                )}
              </div>
              <input
                type="url"
                className="input-field py-2 text-sm"
                placeholder="https://your-site.netlify.app"
                value={editBaseUrl}
                onChange={(e) => setEditBaseUrl(e.target.value)}
              />
            </div>
            <div>
              <label className="label-field text-xs">Social Preview Image URL (Open Graph)</label>
              <input
                type="url"
                className="input-field py-2 text-sm"
                placeholder="https://.../couple.jpg"
                value={editOgImg}
                onChange={(e) => setEditOgImg(e.target.value)}
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input type="checkbox" checked={editNoindex} onChange={(e) => setEditNoindex(e.target.checked)} />
              Discourage search engine indexing (noindex)
            </label>
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input type="checkbox" checked={editUseRootUrl} onChange={(e) => setEditUseRootUrl(e.target.checked)} />
              Use root URL (https://your-site.com) instead of /invite/&lt;slug&gt;
            </label>
            <div className="flex gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="btn-secondary flex-1 py-2 text-xs">Cancel</button>
              <button type="submit" disabled={isUpdating} className="btn-primary flex-1 py-2 text-xs">
                {isUpdating ? 'Updating...' : 'Save & Update'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* QR Code Generator Modal */}
      {qrTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-2xl border border-champagne-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-xl font-semibold text-burgundy-950">Invitation QR Code</h3>
              <button onClick={() => setQrTarget(null)} className="p-1"><X className="w-5 h-5" /></button>
            </div>

            <div className="flex justify-center p-4 bg-ivory-50 rounded-xl border border-champagne-200">
              <img src={qrQuery('png', 400)} alt="Invitation QR Code" className="w-52 h-52 object-contain" />
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="label-field text-xs">Foreground</label>
                <input type="color" value={qrFg} onChange={(e) => setQrFg(e.target.value)} className="w-full h-9 rounded border" />
              </div>
              <div>
                <label className="label-field text-xs">Background</label>
                <input type="color" value={qrBg} onChange={(e) => setQrBg(e.target.value)} className="w-full h-9 rounded border" />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input type="checkbox" checked={qrFrame} onChange={(e) => setQrFrame(e.target.checked)} />
              Include antique gold decorative frame
            </label>

            <div className="grid grid-cols-2 gap-2">
              <a href={qrQuery('png', 1200)} download className="btn-primary py-2 text-xs text-center">
                Download High-Res PNG
              </a>
              <a href={qrQuery('svg')} download className="btn-secondary py-2 text-xs text-center">
                Download SVG
              </a>
            </div>
            {qrTarget.public_url && (
              <a
                href={qrTarget.public_url}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-center text-xs text-burgundy-950 underline"
              >
                Test QR destination: {qrTarget.public_url}
              </a>
            )}
          </div>
        </div>
      )}

      {/* WhatsApp Share Modal */}
      {waTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-2xl border border-champagne-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-xl font-semibold text-burgundy-950">Share on WhatsApp</h3>
              <button onClick={() => setWaTarget(null)} className="p-1"><X className="w-5 h-5" /></button>
            </div>
            <textarea
              rows={6}
              className="input-field text-xs"
              value={waMessage}
              onChange={(e) => setWaMessage(e.target.value)}
            />
            <div className="flex gap-2">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(waMessage);
                  success('Copied', 'Message copied to clipboard.');
                }}
                className="btn-secondary flex-1 py-2 text-xs"
              >
                Copy Message
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(waMessage)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary flex-1 py-2 text-xs text-center"
              >
                Open WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
