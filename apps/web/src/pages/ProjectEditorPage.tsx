import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useProject, useUpdateProject } from '@/hooks/useProjects';
import { useProjectMedia, useMediaUpload } from '@/hooks/useMedia';
import { FileUpload } from '@/components/FileUpload';
import { cn } from '@/lib/utils';
import type { Media } from '@/types';

const editorSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  bride_name: z.string().min(1, 'Bride name is required'),
  groom_name: z.string().min(1, 'Groom name is required'),
  bride_family_names: z.string().optional(),
  groom_family_names: z.string().optional(),
  invitation_message: z.string().optional(),
  wedding_date: z.string().min(1, 'Wedding date is required'),
  wedding_time: z.string().min(1, 'Wedding time is required'),
  venue_name: z.string().min(1, 'Venue name is required'),
  venue_address: z.string().min(1, 'Venue address is required'),
  template_id: z.string().min(1, 'Template is required'),
  language: z.enum(['hindi', 'english', 'bilingual']),
});

type EditorFormValues = z.infer<typeof editorSchema>;

export function ProjectEditorPage() {
  const { id } = useParams<{ id: string }>();
  const { data: project, isLoading, error } = useProject(id!);
  const updateProject = useUpdateProject();
  const { media, fetchMedia, deleteMedia } = useProjectMedia(id!);
  const { uploadMedia } = useMediaUpload(id!);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isDirty },
  } = useForm<EditorFormValues>({
    resolver: zodResolver(editorSchema),
    defaultValues: {
      title: '',
      bride_name: '',
      groom_name: '',
      bride_family_names: '',
      groom_family_names: '',
      invitation_message: '',
      wedding_date: '',
      wedding_time: '',
      venue_name: '',
      venue_address: '',
      template_id: 'royal-burgundy',
      language: 'bilingual',
    },
  });

  useEffect(() => {
    if (project) {
      setValue('title', project.title);
      setValue('bride_name', project.bride_name);
      setValue('groom_name', project.groom_name);
      setValue('wedding_date', project.wedding_date);
      setValue('wedding_time', project.wedding_time);
      setValue('venue_name', project.venue_name);
      setValue('venue_address', project.venue_address);
      setValue('template_id', project.template_id);
      setValue('language', project.language);
    }
  }, [project, setValue]);

  useEffect(() => {
    fetchMedia();
  }, [fetchMedia]);

  const onSubmit = async (data: EditorFormValues) => {
    try {
      await updateProject.mutateAsync({ id: id!, data });
      alert('Project saved successfully!');
    } catch (err) {
      console.error('Failed to save project:', err);
      alert('Failed to save project');
    }
  };

  const handleMediaUpload = async (file: File | null, mediaType: Media['media_type']) => {
    if (!file) return;
    await uploadMedia(file, mediaType);
    fetchMedia();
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

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <NavLink to="/" className="btn-ghost mb-4 inline-flex">
          <ArrowLeft className="w-4 h-4 mr-1" aria-hidden="true" />
          Back to Dashboard
        </NavLink>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-heading text-3xl font-semibold text-burgundy-950">Edit Project</h1>
            <p className="text-champagne-600 mt-1">{project.bride_name} & {project.groom_name}</p>
          </div>
          <div className="flex items-center gap-3">
            <NavLink to={`/projects/${id}/render`} className="btn-primary">
              Preview & Render
            </NavLink>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        {/* Basic Info */}
        <section className="card-premium p-6 space-y-6">
          <h2 className="font-heading text-xl font-semibold text-burgundy-950">Basic Information</h2>
          
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="title" className="label-field">Project Title *</label>
              <input
                id="title"
                {...register('title')}
                className={cn('input-field', errors.title && 'border-red-500 focus:border-red-500')}
              />
              {errors.title && <p className="text-sm text-red-500">{errors.title.message}</p>}
            </div>

            <div className="space-y-2">
              <label htmlFor="template_id" className="label-field">Template *</label>
              <select id="template_id" {...register('template_id')} className="input-field">
                <option value="royal-burgundy">Royal Burgundy</option>
                <option value="udaipur-blue-city">Udaipur Blue City</option>
                <option value="pearl-ivory" disabled>Pearl Ivory (Coming Soon)</option>
                <option value="emerald-garden" disabled>Emerald Garden (Coming Soon)</option>
                <option value="golden-palace" disabled>Golden Palace (Coming Soon)</option>
              </select>
            </div>

            <div className="space-y-2">
              <label htmlFor="language" className="label-field">Language *</label>
              <select id="language" {...register('language')} className="input-field">
                <option value="hindi">Hindi</option>
                <option value="english">English</option>
                <option value="bilingual">Bilingual</option>
              </select>
            </div>
          </div>
        </section>

        {/* Couple Details */}
        <section className="card-premium p-6 space-y-6">
          <h2 className="font-heading text-xl font-semibold text-burgundy-950">Couple Details</h2>
          
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="bride_name" className="label-field">Bride Name *</label>
              <input
                id="bride_name"
                {...register('bride_name')}
                className={cn('input-field', errors.bride_name && 'border-red-500 focus:border-red-500')}
              />
              {errors.bride_name && <p className="text-sm text-red-500">{errors.bride_name.message}</p>}
            </div>

            <div className="space-y-2">
              <label htmlFor="groom_name" className="label-field">Groom Name *</label>
              <input
                id="groom_name"
                {...register('groom_name')}
                className={cn('input-field', errors.groom_name && 'border-red-500 focus:border-red-500')}
              />
              {errors.groom_name && <p className="text-sm text-red-500">{errors.groom_name.message}</p>}
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="bride_family_names" className="label-field">Bride's Family</label>
              <textarea
                id="bride_family_names"
                {...register('bride_family_names')}
                rows={2}
                className="input-field"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="groom_family_names" className="label-field">Groom's Family</label>
              <textarea
                id="groom_family_names"
                {...register('groom_family_names')}
                rows={2}
                className="input-field"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="invitation_message" className="label-field">Invitation Message</label>
            <textarea
              id="invitation_message"
              {...register('invitation_message')}
              rows={3}
              className="input-field"
            />
          </div>
        </section>

        {/* Wedding Details */}
        <section className="card-premium p-6 space-y-6">
          <h2 className="font-heading text-xl font-semibold text-burgundy-950">Wedding Details</h2>
          
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="wedding_date" className="label-field">Wedding Date *</label>
              <input
                id="wedding_date"
                type="date"
                {...register('wedding_date')}
                className={cn('input-field', errors.wedding_date && 'border-red-500 focus:border-red-500')}
              />
              {errors.wedding_date && <p className="text-sm text-red-500">{errors.wedding_date.message}</p>}
            </div>

            <div className="space-y-2">
              <label htmlFor="wedding_time" className="label-field">Wedding Time *</label>
              <input
                id="wedding_time"
                type="time"
                {...register('wedding_time')}
                className={cn('input-field', errors.wedding_time && 'border-red-500 focus:border-red-500')}
              />
              {errors.wedding_time && <p className="text-sm text-red-500">{errors.wedding_time.message}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="venue_name" className="label-field">Venue Name *</label>
            <input
              id="venue_name"
              {...register('venue_name')}
              className={cn('input-field', errors.venue_name && 'border-red-500 focus:border-red-500')}
            />
            {errors.venue_name && <p className="text-sm text-red-500">{errors.venue_name.message}</p>}
          </div>

          <div className="space-y-2">
            <label htmlFor="venue_address" className="label-field">Venue Address *</label>
            <textarea
              id="venue_address"
              {...register('venue_address')}
              rows={3}
              className={cn('input-field', errors.venue_address && 'border-red-500 focus:border-red-500')}
            />
            {errors.venue_address && <p className="text-sm text-red-500">{errors.venue_address.message}</p>}
          </div>
        </section>

        {/* Media Upload */}
        <section className="card-premium p-6 space-y-6">
          <h2 className="font-heading text-xl font-semibold text-burgundy-950">Photos & Media</h2>
          
          <div className="grid gap-6 sm:grid-cols-3">
            <MediaUploadField
              label="Couple Photo"
              accept="image/*"
              mediaType="couple"
              existingMedia={media.find(m => m.media_type === 'couple')}
              onUpload={handleMediaUpload}
              onDelete={deleteMedia}
            />
            <MediaUploadField
              label="Bride Photo"
              accept="image/*"
              mediaType="bride"
              existingMedia={media.find(m => m.media_type === 'bride')}
              onUpload={handleMediaUpload}
              onDelete={deleteMedia}
            />
            <MediaUploadField
              label="Groom Photo"
              accept="image/*"
              mediaType="groom"
              existingMedia={media.find(m => m.media_type === 'groom')}
              onUpload={handleMediaUpload}
              onDelete={deleteMedia}
            />
          </div>

          <div className="space-y-2">
            <label className="label-field">Background Music</label>
            <MediaUploadField
              label="Background Music"
              accept="audio/*"
              mediaType="music"
              existingMedia={media.find(m => m.media_type === 'music')}
              onUpload={handleMediaUpload}
              onDelete={deleteMedia}
            />
          </div>
        </section>

        {/* Actions */}
        <div className="flex items-center justify-end gap-4 pt-4 border-t border-champagne-200">
          <NavLink to={`/projects/${id}/render`} className="btn-secondary">
            Preview & Render
          </NavLink>
          <button
            type="submit"
            className="btn-primary"
            disabled={!isDirty || updateProject.isPending}
          >
            {updateProject.isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-1" aria-hidden="true" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-1" aria-hidden="true" />
                Save Changes
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

interface MediaUploadFieldProps {
  label: string;
  accept: string;
  mediaType: Media['media_type'];
  existingMedia?: Media;
  onUpload: (file: File, mediaType: Media['media_type']) => Promise<void>;
  onDelete: (mediaId: string) => Promise<void>;
}

function MediaUploadField({ label, accept, mediaType, existingMedia, onUpload, onDelete }: MediaUploadFieldProps) {
  return (
    <div className="space-y-2">
      <label className="label-field">{label}</label>
      {existingMedia ? (
        <div className="relative aspect-[3/4] bg-champagne-100 rounded-lg border border-champagne-200 overflow-hidden">
          <img
            src={existingMedia.url}
            alt={`${label} preview`}
            className="w-full h-full object-cover"
          />
          <button
            type="button"
            onClick={() => onDelete(existingMedia.id)}
            className="absolute top-2 right-2 p-1 bg-white/90 rounded-full hover:bg-red-50 text-red-600"
            aria-label={`Remove ${label}`}
          >
            <span className="w-4 h-4">✕</span>
          </button>
        </div>
      ) : (
        <FileUpload
          accept={accept}
          onFileSelect={(file) => file && onUpload(file, mediaType)}
          placeholder={`Upload ${label.toLowerCase()}`}
        />
      )}
    </div>
  );
}