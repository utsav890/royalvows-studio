import { useState, useRef, useEffect, useCallback } from 'react';
import {
  RotateCcw,
  RotateCw,
  Maximize2,
  Minimize2,
  FlipHorizontal,
  FlipVertical,
  X,
  Check,
  RefreshCw,
} from 'lucide-react';

interface PhotoCropEditorProps {
  imageDataUrl: string;
  onSave: (croppedDataUrl: string) => void;
  onCancel: () => void;
  aspectRatio?: number; // e.g., 3/4 for portrait, 1 for square
  initialScale?: number;
  initialRotation?: number;
  initialFlipX?: boolean;
  initialFlipY?: boolean;
}

export function PhotoCropEditor({
  imageDataUrl,
  onSave,
  onCancel,
  aspectRatio = 3 / 4,
  initialScale = 1,
  initialRotation = 0,
  initialFlipX = false,
  initialFlipY = false,
}: PhotoCropEditorProps) {
  const [scale, setScale] = useState(initialScale);
  const [rotation, setRotation] = useState(initialRotation);
  const [flipX, setFlipX] = useState(initialFlipX);
  const [flipY, setFlipY] = useState(initialFlipY);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [imageSize, setImageSize] = useState<{ width: number; height: number }>({ width: 0, height: 0 });

  const imageRef = useRef<HTMLImageElement>(null);

  // Load image dimensions
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      setImageSize({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.src = imageDataUrl;
  }, [imageDataUrl]);

  const cropWidth = 480;
  const cropHeight = cropWidth / aspectRatio;

  const handleImageLoad = useCallback(() => {
    if (imageRef.current) {
      setImageSize({
        width: imageRef.current.naturalWidth,
        height: imageRef.current.naturalHeight,
      });
    }
  }, []);

  const handlePointerDown = (e: React.PointerEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
    e.preventDefault();
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || !dragStart) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    setPanX((prev) => prev + dx / scale);
    setPanY((prev) => prev + dy / scale);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    setDragStart(null);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setScale((prev) => Math.max(0.5, Math.min(3, prev + delta)));
  };

  const resetTransform = () => {
    setScale(1);
    setRotation(0);
    setFlipX(false);
    setFlipY(false);
    setPanX(0);
    setPanY(0);
  };

  const fitToFrame = () => {
    if (imageSize.width === 0 || imageSize.height === 0) return;
    const imageAspect = imageSize.width / imageSize.height;
    const targetScale = imageAspect > aspectRatio
      ? cropHeight / imageSize.height
      : cropWidth / imageSize.width;
    setScale(targetScale * 0.95);
    setPanX(0);
    setPanY(0);
  };

  const fillFrame = () => {
    if (imageSize.width === 0 || imageSize.height === 0) return;
    const imageAspect = imageSize.width / imageSize.height;
    const targetScale = imageAspect > aspectRatio
      ? cropWidth / imageSize.width
      : cropHeight / imageSize.height;
    setScale(targetScale * 1.05);
    setPanX(0);
    setPanY(0);
  };

  const rotateLeft = () => setRotation((r) => r - 90);
  const rotateRight = () => setRotation((r) => r + 90);

  const generateCroppedImage = (): string => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;

    // Set canvas to crop dimensions
    canvas.width = cropWidth;
    canvas.height = cropHeight;

    // Fill with transparent background
    ctx.clearRect(0, 0, cropWidth, cropHeight);

    if (!imageRef.current) return imageDataUrl;

    const img = imageRef.current;
    const imgWidth = img.naturalWidth;
    const imgHeight = img.naturalHeight;

    // Calculate image position and size
    const scaledWidth = imgWidth * scale;
    const scaledHeight = imgHeight * scale;

    // Center of crop area
    const centerX = cropWidth / 2;
    const centerY = cropHeight / 2;

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
    ctx.translate(-centerX, -centerY);

    // Draw image centered on crop area with pan
    ctx.drawImage(
      img,
      centerX - scaledWidth / 2 + panX,
      centerY - scaledHeight / 2 + panY,
      scaledWidth,
      scaledHeight
    );

    ctx.restore();

    return canvas.toDataURL('image/jpeg', 0.92);
  };

  const handleSave = () => {
    const cropped = generateCroppedImage();
    onSave(cropped);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Photo Crop Editor">
      <div className="bg-white rounded-2xl border border-antique-gold-200 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-champagne-200 bg-ivory-50">
          <h2 className="font-heading text-xl font-semibold text-burgundy-950">Crop & Adjust Photo</h2>
          <div className="flex items-center gap-2">
            <button type="button" onClick={resetTransform} className="btn-secondary py-1.5 px-3 text-xs flex items-center gap-1">
              <RefreshCw className="w-3.5 h-3.5" />
              Reset
            </button>
            <button type="button" onClick={onCancel} className="p-2 rounded-lg hover:bg-champagne-100">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col items-center gap-4">
          {/* Crop Preview Area */}
          <div className="relative w-full max-w-[480px]">
            <div
              className="relative overflow-hidden rounded-xl border-2 border-burgundy-950 bg-champagne-50"
              style={{ width: `${cropWidth}px`, height: `${cropHeight}px` }}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              onWheel={handleWheel}
            >
              <img
                ref={imageRef}
                src={imageDataUrl}
                alt="Photo to crop"
                className="absolute"
                style={{
                  width: `${imageSize.width * scale}px`,
                  height: `${imageSize.height * scale}px`,
                  transform: `translate(${cropWidth / 2 - imageSize.width * scale / 2 + panX}px, ${cropHeight / 2 - imageSize.height * scale / 2 + panY}px) rotate(${rotation}deg) scaleX(${flipX ? -1 : 1}) scaleY(${flipY ? -1 : 1})`,
                  transformOrigin: 'center center',
                }}
                onLoad={handleImageLoad}
              />
              {/* Crop guide overlay */}
              <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
                {/* Rule of thirds grid */}
                <div className="absolute inset-0" style={{
                  backgroundImage: `
                    linear-gradient(to right, transparent 33.33%, rgba(255,255,255,0.1) 33.33%, rgba(255,255,255,0.1) 33.34%, transparent 33.34%),
                    linear-gradient(to right, transparent 66.66%, rgba(255,255,255,0.1) 66.66%, rgba(255,255,255,0.1) 66.67%, transparent 66.67%),
                    linear-gradient(to bottom, transparent 33.33%, rgba(255,255,255,0.1) 33.33%, rgba(255,255,255,0.1) 33.34%, transparent 33.34%),
                    linear-gradient(to bottom, transparent 66.66%, rgba(255,255,255,0.1) 66.66%, rgba(255,255,255,0.1) 66.67%, transparent 66.67%)
                  `
                }} />
              </div>
            </div>
          </div>

          {/* Transform Controls */}
          <div className="w-full max-w-[480px] space-y-3">
            {/* Rotation & Flip */}
            <div className="flex items-center justify-center gap-3 p-3 rounded-xl bg-champagne-50/50 border border-champagne-200">
              <button type="button" onClick={rotateLeft} className="btn-secondary p-2" title="Rotate Left">
                <RotateCcw className="w-4 h-4" />
              </button>
              <button type="button" onClick={rotateRight} className="btn-secondary p-2" title="Rotate Right">
                <RotateCw className="w-4 h-4" />
              </button>
              <div className="w-px h-6 bg-champagne-300" />
              <button
                type="button"
                onClick={() => setFlipX(!flipX)}
                className={`btn-secondary p-2 ${flipX ? 'bg-rv-antique-gold text-rv-deep-wine border-rv-antique-gold' : ''}`}
                title="Flip Horizontal"
              >
                <FlipHorizontal className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setFlipY(!flipY)}
                className={`btn-secondary p-2 ${flipY ? 'bg-rv-antique-gold text-rv-deep-wine border-rv-antique-gold' : ''}`}
                title="Flip Vertical"
              >
                <FlipVertical className="w-4 h-4" />
              </button>
            </div>

            {/* Zoom Controls */}
            <div className="flex items-center justify-center gap-3 p-3 rounded-xl bg-champagne-50/50 border border-champagne-200">
              <button type="button" onClick={() => setScale((s) => Math.max(0.5, s - 0.1))} className="btn-secondary p-2" title="Zoom Out">
                <Minimize2 className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono text-burgundy-950 w-16 text-center">
                {Math.round(scale * 100)}%
              </span>
              <button type="button" onClick={() => setScale((s) => Math.min(3, s + 0.1))} className="btn-secondary p-2" title="Zoom In">
                <Maximize2 className="w-4 h-4" />
              </button>
              <div className="w-px h-6 bg-champagne-300" />
              <button type="button" onClick={fitToFrame} className="btn-secondary py-1.5 px-3 text-xs" title="Fit to Frame">
                Fit
              </button>
              <button type="button" onClick={fillFrame} className="btn-secondary py-1.5 px-3 text-xs" title="Fill Frame">
                Fill
              </button>
            </div>

            {/* Pan Controls */}
            <div className="flex items-center justify-center gap-2 p-3 rounded-xl bg-champagne-50/50 border border-champagne-200">
              <button type="button" onClick={() => setPanY((y) => y - 20)} className="btn-secondary p-2" title="Pan Up">▲</button>
              <button type="button" onClick={() => setPanX((x) => x - 20)} className="btn-secondary p-2" title="Pan Left">◄</button>
              <button type="button" onClick={() => { setPanX(0); setPanY(0); }} className="btn-secondary p-2" title="Center">⌖</button>
              <button type="button" onClick={() => setPanX((x) => x + 20)} className="btn-secondary p-2" title="Pan Right">►</button>
              <button type="button" onClick={() => setPanY((y) => y + 20)} className="btn-secondary p-2" title="Pan Down">▼</button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-center gap-3 pt-2">
            <button type="button" onClick={onCancel} className="btn-secondary py-2 px-6 text-xs">
              Cancel
            </button>
            <button type="button" onClick={handleSave} className="btn-primary py-2 px-6 text-xs flex items-center gap-1">
              <Check className="w-3.5 h-3.5" />
              Apply Crop
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}