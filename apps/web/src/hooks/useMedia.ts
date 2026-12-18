import { useCallback, useState } from 'react';
import { api } from '@/services/api';
import type { Media } from '@/types';

export function useMediaUpload(projectId: string) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const uploadMedia = useCallback(async (file: File, mediaType: Media['media_type']): Promise<Media | null> => {
    if (!projectId) {
      console.error('No project ID available for upload');
      return null;
    }

    setUploading(true);
    setProgress(0);

    try {
      // Simulate progress for better UX
      const progressInterval = setInterval(() => {
        setProgress(prev => Math.min(prev + 10, 90));
      }, 100);

      const media = await api.uploadMedia(projectId, file, mediaType);
      
      clearInterval(progressInterval);
      setProgress(100);
      
      return media;
    } catch (err) {
      console.error('Media upload failed:', err);
      return null;
    } finally {
      setUploading(false);
      setTimeout(() => setProgress(0), 500);
    }
  }, [projectId]);

  return { uploadMedia, uploading, progress };
}

export function useProjectMedia(projectId: string) {
  const [media, setMedia] = useState<Media[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchMedia = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const data = await api.getProjectMedia(projectId);
      setMedia(data);
    } catch (err) {
      console.error('Failed to fetch media:', err);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  const deleteMedia = useCallback(async (mediaId: string) => {
    if (!projectId) return;
    try {
      await api.deleteMedia(projectId, mediaId);
      setMedia(prev => prev.filter(m => m.id !== mediaId));
    } catch (err) {
      console.error('Failed to delete media:', err);
    }
  }, [projectId]);

  return { media, loading, fetchMedia, deleteMedia };
}