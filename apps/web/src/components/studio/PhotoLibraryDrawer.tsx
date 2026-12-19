import { useMemo, useState } from 'react';
import { Upload, Search, Trash2, Plus, User, Heart, Users, Info } from 'lucide-react';
import type { UploadedPhotoAsset } from '@/types';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']);
const MAX_SIZE_BYTES = 10 * 1024 * 1024;
const FOLDERS: Array<'All' | UploadedPhotoAsset['folder']> = ['All', 'Couple', 'Events', 'Venue', 'General'];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function readDimensions(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve({ width: 0, height: 0 });
    img.src = dataUrl;
  });
}

interface PhotoLibraryDrawerProps {
  photos: UploadedPhotoAsset[];
  groomPhotoUrl?: string;
  bridePhotoUrl?: string;
  couplePhotoUrl?: string;
  optimizeImage: (file: File, maxDim?: number) => Promise<string>;
  onAddPhotos: (assets: UploadedPhotoAsset[]) => void;
  onDeletePhoto: (id: string) => void;
  onSetGroomPhoto: (url: string) => void;
  onSetBridePhoto: (url: string) => void;
  onSetCouplePhoto: (url: string) => void;
  onInsertOnCanvas: (asset: UploadedPhotoAsset) => void;
  onError: (title: string, msg: string) => void;
}

export function PhotoLibraryDrawer({
  photos,
  groomPhotoUrl,
  bridePhotoUrl,
  couplePhotoUrl,
  optimizeImage,
  onAddPhotos,
  onDeletePhoto,
  onSetGroomPhoto,
  onSetBridePhoto,
  onSetCouplePhoto,
  onInsertOnCanvas,
  onError,
}: PhotoLibraryDrawerProps) {
  const [search, setSearch] = useState('');
  const [folder, setFolder] = useState<'All' | UploadedPhotoAsset['folder']>('All');
  const [uploadFolder, setUploadFolder] = useState<UploadedPhotoAsset['folder']>('Couple');
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const created: UploadedPhotoAsset[] = [];
    for (const file of Array.from(fileList)) {
      if (!ALLOWED_TYPES.has(file.type)) {
        onError('Unsupported file', `"${file.name}" must be JPEG, PNG, WebP, or SVG.`);
        continue;
      }
      if (file.size > MAX_SIZE_BYTES) {
        onError('File too large', `"${file.name}" exceeds the 10 MB limit.`);
        continue;
      }
      const dataUrl = await optimizeImage(file, 1200);
      const { width, height } = await readDimensions(dataUrl);
      created.push({
        id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name.replace(/\.[^.]+$/, ''),
        dataUrl,
        folder: uploadFolder,
        width,
        height,
        sizeBytes: file.size,
        createdAt: new Date().toISOString(),
      });
    }
    if (created.length > 0) onAddPhotos(created);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return photos.filter((p) => {
      const okFolder = folder === 'All' || p.folder === folder;
      const okSearch = !q || p.name.toLowerCase().includes(q) || p.folder.toLowerCase().includes(q);
      return okFolder && okSearch;
    });
  }, [photos, search, folder]);

  const inUseUrls = useMemo(
    () => new Set([groomPhotoUrl, bridePhotoUrl, couplePhotoUrl].filter(Boolean) as string[]),
    [groomPhotoUrl, bridePhotoUrl, couplePhotoUrl]
  );

  return (
    <div className="space-y-3">
      {/* Multi-upload dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`p-3 rounded-xl border-2 border-dashed text-center transition-colors ${
          isDragging ? 'border-burgundy-950 bg-burgundy-50' : 'border-champagne-300 bg-champagne-50/50'
        }`}
      >
        <Upload className="w-5 h-5 mx-auto text-burgundy-800 mb-1" />
        <p className="text-[11px] font-semibold text-burgundy-950">Drop photos or browse</p>
        <p className="text-[10px] text-champagne-600 mb-2">JPEG, PNG, WebP, SVG · max 10 MB each</p>
        <div className="flex items-center justify-center gap-2">
          <select
            className="input-field py-1 px-2 text-[10px] w-auto"
            value={uploadFolder}
            onChange={(e) => setUploadFolder(e.target.value as UploadedPhotoAsset['folder'])}
            aria-label="Upload folder"
          >
            <option value="Couple">Folder: Couple</option>
            <option value="Events">Folder: Events</option>
            <option value="Venue">Folder: Venue</option>
            <option value="General">Folder: General</option>
          </select>
          <label className="btn-primary py-1 px-2.5 text-[10px] cursor-pointer">
            Choose Files
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/svg+xml"
              multiple
              className="hidden"
              onChange={(e) => {
                handleFiles(e.target.files);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </div>

      {/* Honest Background Removal notice */}
      <div className="p-2.5 rounded-xl border border-amber-200 bg-amber-50/70 flex items-start gap-2 text-[10px] text-amber-900">
        <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        <span>
          <strong>Background Removal:</strong> Not configured in this environment. Original uploaded images are preserved non-destructively.
        </span>
      </div>

      {/* Search & Folders */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-champagne-600 absolute left-2.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          className="input-field pl-8 py-1.5 text-xs"
          placeholder="Search uploaded photos..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="flex flex-wrap gap-1">
        {FOLDERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFolder(f)}
            className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
              folder === f ? 'bg-burgundy-950 text-white' : 'bg-champagne-100 text-dark-brown-700 hover:bg-champagne-200'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Photo Grid */}
      {filtered.length === 0 ? (
        <p className="text-[11px] text-center text-champagne-600 py-4 border border-dashed border-champagne-200 rounded-xl">
          No photos uploaded yet in this folder.
        </p>
      ) : (
        <div className="space-y-2">
          {filtered.map((asset) => {
            const isUsed = inUseUrls.has(asset.dataUrl);
            return (
              <div key={asset.id} className="p-2 rounded-xl border border-champagne-200 bg-white space-y-1.5">
                <div className="flex items-center gap-2">
                  <img
                    src={asset.dataUrl}
                    alt={asset.name}
                    className="w-12 h-12 rounded-lg object-cover border border-champagne-200 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-burgundy-950 truncate">{asset.name}</p>
                    <p className="text-[10px] text-champagne-600">
                      {asset.folder} · {asset.width > 0 ? `${asset.width}×${asset.height}` : 'image'} · {formatBytes(asset.sizeBytes)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isUsed}
                    title={isUsed ? 'In use by portrait slot' : 'Delete unused upload'}
                    onClick={() => {
                      if (window.confirm(`Delete "${asset.name}" from Photo Library?`)) {
                        onDeletePhoto(asset.id);
                      }
                    }}
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 disabled:opacity-30"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  <button
                    type="button"
                    onClick={() => onSetGroomPhoto(asset.dataUrl)}
                    className="inline-flex items-center justify-center gap-0.5 py-1 rounded bg-champagne-100 hover:bg-burgundy-50 text-[10px] font-medium text-burgundy-950"
                  >
                    <User className="w-2.5 h-2.5" />
                    Groom
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetBridePhoto(asset.dataUrl)}
                    className="inline-flex items-center justify-center gap-0.5 py-1 rounded bg-champagne-100 hover:bg-burgundy-50 text-[10px] font-medium text-burgundy-950"
                  >
                    <Heart className="w-2.5 h-2.5" />
                    Bride
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetCouplePhoto(asset.dataUrl)}
                    className="inline-flex items-center justify-center gap-0.5 py-1 rounded bg-champagne-100 hover:bg-burgundy-50 text-[10px] font-medium text-burgundy-950"
                  >
                    <Users className="w-2.5 h-2.5" />
                    Couple
                  </button>
                  <button
                    type="button"
                    onClick={() => onInsertOnCanvas(asset)}
                    className="inline-flex items-center justify-center gap-0.5 py-1 rounded bg-burgundy-950 text-white text-[10px] font-medium hover:bg-burgundy-900"
                  >
                    <Plus className="w-2.5 h-2.5" />
                    Canvas
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
