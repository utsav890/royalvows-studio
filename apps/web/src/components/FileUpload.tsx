import { useState, useCallback, useRef, useEffect } from 'react';
import { Upload, X, FileText } from 'lucide-react';
import clsx from 'clsx';
import { createObjectUrl, revokeObjectUrl } from '@/lib/utils';

interface FileUploadProps {
  accept?: string;
  onFileSelect: (file: File | null) => void;
  placeholder?: string;
  multiple?: boolean;
  maxSize?: number;
  validTypes?: string[];
  previewFile?: File | null;
}

export function FileUpload({ 
  accept = 'image/*',
  onFileSelect,
  placeholder = 'Click or drag to upload',
  multiple = false,
  maxSize = 10 * 1024 * 1024,
  validTypes = ['image/jpeg', 'image/png', 'image/webp'],
  previewFile = null,
}: FileUploadProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [isDragActive, setIsDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle preview file
  useEffect(() => {
    if (previewFile && !multiple) {
      setFiles([previewFile]);
      if (previewFile.type.startsWith('image/')) {
        setPreviewUrls([createObjectUrl(previewFile)]);
      }
    }
  }, [previewFile, multiple]);

  const validateFile = useCallback((file: File): boolean => {
    if (!validTypes.includes(file.type)) {
      setError(`Invalid file type. Allowed: ${validTypes.join(', ')}`);
      return false;
    }
    if (file.size > maxSize) {
      setError(`File too large. Maximum size: ${(maxSize / 1024 / 1024).toFixed(1)}MB`);
      return false;
    }
    setError(null);
    return true;
  }, [validTypes, maxSize]);

  const handleFiles = useCallback((newFiles: FileList | File[]) => {
    const fileArray = Array.from(newFiles);
    const validFiles = fileArray.filter(validateFile);
    
    if (multiple) {
      setFiles(prev => [...prev, ...validFiles]);
      validFiles.forEach(file => {
        if (file.type.startsWith('image/')) {
          setPreviewUrls(prev => [...prev, createObjectUrl(file)]);
        }
      });
    } else if (validFiles.length > 0) {
      setFiles([validFiles[0]]);
      if (validFiles[0].type.startsWith('image/')) {
        setPreviewUrls([createObjectUrl(validFiles[0])]);
      }
    }
    
    validFiles.forEach(onFileSelect);
  }, [multiple, validateFile, onFileSelect]);

  const removeFile = useCallback((index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
    setPreviewUrls(prev => {
      const url = prev[index];
      revokeObjectUrl(url);
      return prev.filter((_, i) => i !== index);
    });
    if (!multiple) {
      onFileSelect(null);
    }
  }, [multiple, onFileSelect]);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  }, [handleFiles]);

  const handleClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files);
    }
    // Reset input value to allow selecting the same file again
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [handleFiles]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      previewUrls.forEach(revokeObjectUrl);
    };
  }, [previewUrls]);

  // If there's a preview file but no files in state, show the preview
  const hasFile = files.length > 0 || previewFile !== null;
  const displayFile = files[0] || previewFile;
  const displayPreviewUrl = previewUrls[0] || (previewFile && previewFile.type.startsWith('image/') ? createObjectUrl(previewFile) : null);

  return (
    <div className="relative">
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleChange}
        className="sr-only"
        id="file-upload"
        aria-describedby="file-upload-hint"
      />

      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={handleClick}
        className={clsx(
          'relative border-2 rounded-xl p-6 text-center transition-all duration-200 cursor-pointer',
          isDragActive
            ? 'border-burgundy-950 bg-burgundy-50'
            : hasFile ? 'border-antique-gold-300 bg-antique-gold-50' : 'border-champagne-200 hover:border-antique-gold-300 hover:bg-champagne-50'
        )}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && handleClick()}
        aria-label="File upload area"
      >
        <Upload className={clsx(
          'w-10 h-10 mx-auto mb-3 transition-colors',
          isDragActive ? 'text-burgundy-950' : hasFile ? 'text-antique-gold-950' : 'text-champagne-400'
        )} aria-hidden="true" />
        <p className={clsx(
          'font-body font-medium',
          isDragActive ? 'text-burgundy-950' : hasFile ? 'text-burgundy-950' : 'text-dark-brown-700'
        )}>
          {isDragActive ? 'Drop files here' : hasFile ? 'File selected ✓' : placeholder}
        </p>
        <p id="file-upload-hint" className="text-sm text-champagne-500 mt-1">
          {multiple ? 'Multiple files allowed' : 'Single file'} · Max {(maxSize / 1024 / 1024).toFixed(1)}MB
        </p>
      </div>

      {error && (
        <p className="mt-2 text-sm text-red-500 flex items-center gap-1" role="alert">
          <span className="w-4 h-4 flex-shrink-0">⚠</span>
          {error}
        </p>
      )}

      {hasFile && (
        <div className="mt-4 space-y-2" role="list" aria-label="Uploaded files">
          {(!multiple && displayFile) ? (
            <div key="preview" className="flex items-center gap-3 p-3 bg-white border border-champagne-200 rounded-lg" role="listitem">
              {displayPreviewUrl && displayFile.type.startsWith('image/') ? (
                <img 
                  src={displayPreviewUrl} 
                  alt={`${displayFile.name} preview`}
                  className="w-12 h-12 object-cover rounded-lg"
                />
              ) : (
                <div className="w-12 h-12 rounded-lg bg-champagne-100 flex items-center justify-center">
                  <FileText className="w-6 h-6 text-champagne-500" aria-hidden="true" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="font-medium text-dark-brown-900 truncate">{displayFile.name}</p>
                <p className="text-sm text-champagne-500">{(displayFile.size / 1024).toFixed(1)} KB</p>
              </div>
              <button
                type="button"
                onClick={() => removeFile(0)}
                className="btn-ghost text-red-600 hover:bg-red-50 p-1"
                aria-label={`Remove ${displayFile.name}`}
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            files.map((file, index) => (
              <div key={index} className="flex items-center gap-3 p-3 bg-white border border-champagne-200 rounded-lg" role="listitem">
                {previewUrls[index] && file.type.startsWith('image/') ? (
                  <img 
                    src={previewUrls[index]} 
                    alt={`${file.name} preview`}
                    className="w-12 h-12 object-cover rounded-lg"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-lg bg-champagne-100 flex items-center justify-center">
                    <FileText className="w-6 h-6 text-champagne-500" aria-hidden="true" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-dark-brown-900 truncate">{file.name}</p>
                  <p className="text-sm text-champagne-500">{(file.size / 1024).toFixed(1)} KB</p>
                </div>
                <button
                  type="button"
                  onClick={() => removeFile(index)}
                  className="btn-ghost text-red-600 hover:bg-red-50 p-1"
                  aria-label={`Remove ${file.name}`}
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}