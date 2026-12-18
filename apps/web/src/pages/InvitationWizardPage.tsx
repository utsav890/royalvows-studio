import { useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, ArrowRight, Check, X, Save, Loader2, Plus, Image, Film, Globe, Clapperboard } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '@/services/api';
import type { WizardFormData, EventFormData, ProjectType } from '@/types';
import { cn, formatDate, formatTime } from '@/lib/utils';
import { useToast } from '@/components/Toast';
import { StepIndicator } from '@/components/StepIndicator';
import { FileUpload } from '@/components/FileUpload';

const wizardSchema = z.object({
  bride_name: z.string().min(1, 'Bride name is required'),
  groom_name: z.string().min(1, 'Groom name is required'),
  bride_family_names: z.string().min(1, 'Bride family names are required'),
  groom_family_names: z.string().min(1, 'Groom family names are required'),
  invitation_message: z.string().min(10, 'Please add an invitation message'),
  wedding_date: z.string().min(1, 'Wedding date is required'),
  wedding_time: z.string().min(1, 'Wedding time is required'),
  venue_name: z.string().min(1, 'Venue name is required'),
  venue_address: z.string().min(1, 'Venue address is required'),
  template_id: z.string().min(1, 'Template is required'),
  language: z.enum(['hindi', 'english', 'bilingual']),
  events: z.array(z.object({
    name: z.string().min(1, 'Event name is required'),
    event_date: z.string().min(1, 'Event date is required'),
    event_time: z.string().min(1, 'Event time is required'),
    venue: z.string().min(1, 'Venue is required'),
    sort_order: z.number(),
  })).optional(),
});

type WizardFormValues = z.infer<typeof wizardSchema>;

const STEPS = [
  { id: 1, label: 'Couple', description: 'Bride & Groom details' },
  { id: 2, label: 'Family', description: 'Family & message' },
  { id: 3, label: 'Wedding', description: 'Date, time & venue' },
  { id: 4, label: 'Events', description: 'Ceremonies & events' },
  { id: 5, label: 'Design', description: 'Template & style' },
  { id: 6, label: 'Preview', description: 'Review & generate' },
];

const DEFAULT_EVENTS: EventFormData[] = [
  { name: 'Haldi', event_date: '', event_time: '', venue: '', sort_order: 0 },
  { name: 'Mehendi', event_date: '', event_time: '', venue: '', sort_order: 1 },
  { name: 'Sangeet', event_date: '', event_time: '', venue: '', sort_order: 2 },
  { name: 'Wedding', event_date: '', event_time: '', venue: '', sort_order: 3 },
];

function validateStep(step: number, data: WizardFormValues, errors: any): boolean {
  const stepFields: Record<number, string[]> = {
    1: ['bride_name', 'groom_name'],
    2: ['bride_family_names', 'groom_family_names', 'invitation_message'],
    3: ['wedding_date', 'wedding_time', 'venue_name', 'venue_address'],
    4: ['events'],
    5: ['template_id', 'language'],
  };

  const fields = stepFields[step];
  if (!fields) return true;

  for (const field of fields) {
    if (field === 'events') {
      const events = data.events || [];
      const hasAnyEventData = events.some(e => e.name || e.event_date || e.event_time || e.venue);
      if (hasAnyEventData) {
        const validEvents = events.filter(e => e.name && e.event_date && e.event_time && e.venue);
        if (validEvents.length === 0) return false;
        for (const event of validEvents) {
          if (!event.name || !event.event_date || !event.event_time || !event.venue) return false;
        }
      }
    } else if (errors[field]) {
      return false;
    } else if (!data[field as keyof WizardFormValues]) {
      return false;
    }
  }
  return true;
}

export function InvitationWizardPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const templateParam = searchParams.get('template') || 'royal-burgundy';
  const typeParam = searchParams.get('type') as ProjectType | null;
  const { success, error: toastError, info } = useToast();
  
  const [currentStep, setCurrentStep] = useState(1);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<WizardFormData | null>(null);
  const [couplePhoto, setCouplePhoto] = useState<File | null>(null);
  const [musicFile, setMusicFile] = useState<File | null>(null);
  const [eventPhotos, setEventPhotos] = useState<Map<number, File>>(new Map());
  const [projectType, setProjectType] = useState<ProjectType>(typeParam || 'website');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    trigger,
    formState: { errors },
  } = useForm<WizardFormValues>({
    resolver: zodResolver(wizardSchema),
    defaultValues: {
      bride_name: '',
      groom_name: '',
      bride_family_names: '',
      groom_family_names: '',
      invitation_message: 'We warmly invite you to celebrate the union of our children.',
      wedding_date: '',
      wedding_time: '',
      venue_name: '',
      venue_address: '',
      template_id: templateParam,
      language: 'bilingual',
      events: DEFAULT_EVENTS,
    },
  });

  const watchedEvents = watch('events') || [];
  const watchedTemplate = watch('template_id');
  const watchedLanguage = watch('language');

  const isWebsite = projectType === 'website';
  const isVideo = projectType === 'video';

  const validateAndGoNext = async (targetStep: number) => {
    const data = watch();
    await trigger();
    
    if (!validateStep(currentStep, data, errors)) {
      toastError('Please fill in all required fields', 'Check the highlighted fields above');
      return;
    }
    
    // Couple photo required only for video invitations
    if (currentStep === 1 && isVideo && !couplePhoto) {
      toastError('Couple photo is required for video invitations', 'Please upload a photo of the couple together');
      return;
    }
    
    if (targetStep > currentStep && targetStep <= STEPS.length) {
      setCurrentStep(targetStep);
    }
  };

  const prevStep = useCallback(() => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  }, [currentStep]);

  const goToStep = useCallback((step: number) => {
    setCurrentStep(step);
  }, []);

  const addEvent = useCallback(() => {
    const newEvent: EventFormData = {
      name: '',
      event_date: '',
      event_time: '',
      venue: '',
      sort_order: watchedEvents.length,
    };
    setValue('events', [...watchedEvents, newEvent]);
  }, [watchedEvents, setValue]);

  const removeEvent = useCallback((index: number) => {
    const updated = watchedEvents.filter((_, i) => i !== index);
    setValue('events', updated.map((e, i) => ({ ...e, sort_order: i })));
    setEventPhotos(prev => {
      const next = new Map(prev);
      next.delete(index);
      const reindexed = new Map<number, File>();
      let newIndex = 0;
      for (const [_oldIndex, file] of next.entries()) {
        reindexed.set(newIndex++, file);
      }
      return reindexed;
    });
  }, [watchedEvents, setValue]);

  const updateEvent = useCallback((index: number, data: Partial<EventFormData>) => {
    const updated = [...watchedEvents];
    updated[index] = { ...updated[index], ...data };
    setValue('events', updated);
  }, [watchedEvents, setValue]);

  const handleSaveDraft = async () => {
    const data = watch();
    await trigger();
    
    if (!validateStep(1, data, errors) || !validateStep(2, data, errors) || 
        !validateStep(3, data, errors) || !validateStep(5, data, errors)) {
      toastError('Please fill in all required fields before saving draft');
      return;
    }

    setIsSavingDraft(true);
    try {
      let projectIdToUse = projectId;
      
      if (!projectIdToUse) {
        const project = await api.createProject({
          title: `${data.bride_name} & ${data.groom_name} Wedding`,
          template_id: data.template_id,
          language: data.language,
          project_type: projectType,
        });
        projectIdToUse = project.id;
        setProjectId(projectIdToUse);
      }

      await api.updateProject(projectIdToUse, {
        bride_name: data.bride_name,
        groom_name: data.groom_name,
        invitation_message: data.invitation_message,
        wedding_date: data.wedding_date,
        wedding_time: data.wedding_time,
        venue_name: data.venue_name,
        venue_address: data.venue_address,
        status: 'draft',
      });

      for (const event of (data.events || [])) {
        if (event.name && event.event_date && event.event_time && event.venue) {
          await api.createEvent(projectIdToUse, {
            name: event.name,
            event_date: event.event_date,
            event_time: event.event_time,
            venue: event.venue,
            sort_order: event.sort_order,
          });
        }
      }

      success('Draft saved!', 'Your invitation draft has been saved successfully.');
      info('You can continue editing or generate when ready.');
    } catch (err) {
      console.error('Failed to save draft:', err);
      let errorMessage = 'Please try again';
      if (err instanceof Error) {
        errorMessage = err.message;
      } else if (err && typeof err === 'object') {
        const axiosErr = err as any;
        errorMessage = axiosErr.response?.data?.detail 
          || axiosErr.response?.data?.message 
          || axiosErr.message 
          || JSON.stringify(err);
      }
      toastError('Failed to save draft', errorMessage);
    } finally {
      setIsSavingDraft(false);
    }
  };

  const onSubmit = async (data: WizardFormValues) => {
    const events = data.events || [];
    const validEvents = events.filter(e => e.name && e.event_date && e.event_time && e.venue);
    if (validEvents.length === 0) {
      toastError('At least one complete event is required', 'Please add event details (name, date, time, venue) before generating');
      return;
    }
    for (const event of validEvents) {
      if (!event.name || !event.event_date || !event.event_time || !event.venue) {
        toastError('Incomplete event details', 'Please fill in all fields for each event');
        return;
      }
    }

    setIsGenerating(true);
    try {
      let projectIdToUse = projectId;
      
      if (!projectIdToUse) {
        const project = await api.createProject({
          title: `${data.bride_name} & ${data.groom_name} Wedding`,
          template_id: data.template_id,
          language: data.language,
          project_type: projectType,
        });
        projectIdToUse = project.id;
        setProjectId(projectIdToUse);
      }

      await api.updateProject(projectIdToUse, {
        bride_name: data.bride_name,
        groom_name: data.groom_name,
        invitation_message: data.invitation_message,
        wedding_date: data.wedding_date,
        wedding_time: data.wedding_time,
        venue_name: data.venue_name,
        venue_address: data.venue_address,
        status: 'ready',
      });

      for (const event of (data.events || [])) {
        if (event.name && event.event_date && event.event_time && event.venue) {
          await api.createEvent(projectIdToUse, {
            name: event.name,
            event_date: event.event_date,
            event_time: event.event_time,
            venue: event.venue,
            sort_order: event.sort_order,
          });
        }
      }

      setPreviewData({ ...data, events: data.events || [] } as WizardFormData);
      success('Ready!', 'All details saved. Review and continue.');
      goToStep(6);
    } catch (err) {
      console.error('Failed to save project:', err);
      let errorMessage = 'Please try again';
      if (err instanceof Error) {
        errorMessage = err.message;
      } else if (err && typeof err === 'object') {
        const axiosErr = err as any;
        errorMessage = axiosErr.response?.data?.detail 
          || axiosErr.response?.data?.message 
          || axiosErr.message 
          || JSON.stringify(err);
      }
      toastError('Failed to save project', errorMessage);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateVideo = async () => {
    if (!previewData) {
      toastError('No preview data available', 'Please complete all steps first');
      return;
    }

    setIsGenerating(true);
    try {
      if (!projectId) {
        toastError('Project not found', 'Please save the project first');
        return;
      }

      await api.startRender(projectId);
      success('Rendering started!', 'Your video is being generated. You can check progress on the render page.');
      navigate(`/projects/${projectId}/render`);
    } catch (err) {
      console.error('Failed to start render:', err);
      let errorMessage = 'Please try again';
      if (err instanceof Error) {
        errorMessage = err.message;
      } else if (err && typeof err === 'object') {
        const axiosErr = err as any;
        errorMessage = axiosErr.response?.data?.detail 
          || axiosErr.response?.data?.message 
          || axiosErr.message 
          || JSON.stringify(err);
      }
      toastError('Failed to start rendering', errorMessage);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleContinueToStudio = () => {
    if (!projectId) {
      toastError('Project not found', 'Please save the project first');
      return;
    }
    navigate(`/projects/${projectId}/studio`);
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return <StepCoupleDetails register={register} errors={errors} couplePhoto={couplePhoto} onCouplePhotoChange={setCouplePhoto} isVideo={isVideo} projectType={projectType} setProjectType={setProjectType} />;
      case 2:
        return <StepFamilyDetails register={register} errors={errors} />;
      case 3:
        return <StepWeddingDetails register={register} errors={errors} />;
      case 4:
        return (
          <StepEvents
            events={watchedEvents}
            onAddEvent={addEvent}
            onRemoveEvent={removeEvent}
            onUpdateEvent={updateEvent}
            eventPhotos={eventPhotos}
            onEventPhotoChange={(index, file) => setEventPhotos(prev => {
              const next = new Map(prev);
              if (file) next.set(index, file);
              else next.delete(index);
              return next;
            })}
          />
        );
      case 5:
        return <StepDesign register={register} errors={errors} watchedTemplate={watchedTemplate} watchedLanguage={watchedLanguage} 
          musicFile={musicFile} onMusicChange={setMusicFile} />;
      case 6:
        return <StepPreview 
          previewData={previewData} 
          couplePhoto={couplePhoto}
          onEdit={() => goToStep(1)} 
          onGenerateVideo={handleGenerateVideo}
          onContinueToStudio={handleContinueToStudio}
          isGenerating={isGenerating}
          isVideo={isVideo}
        />;
      default:
        return null;
    }
  };

  const subtitle = isWebsite 
    ? 'Create an interactive website invitation with live URL, animations, and RSVP'
    : 'Create a cinematic wedding invitation video (MP4)';

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <button onClick={() => navigate('/')} className="btn-ghost mb-4 inline-flex">
          <ArrowLeft className="w-4 h-4 mr-1" aria-hidden="true" />
          Back to Dashboard
        </button>
        <h1 className="font-heading text-3xl font-semibold text-burgundy-950">Create Invitation</h1>
        <p className="text-champagne-600 mt-1">{subtitle}</p>
      </div>

      <StepIndicator steps={STEPS} currentStep={currentStep} onStepClick={goToStep} />

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8">
        <div className="animate-in">
          {renderStepContent()}
        </div>

        <div className="flex items-center justify-between mt-8 pt-6 border-t border-champagne-200">
          <button
            type="button"
            onClick={prevStep}
            disabled={currentStep === 1 || isSavingDraft || isGenerating}
            className="btn-secondary"
          >
            <ArrowLeft className="w-4 h-4 mr-1" aria-hidden="true" />
            Back
          </button>

          <div className="flex items-center gap-3">
            {currentStep < STEPS.length && (
              <>
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  className="btn-ghost"
                  disabled={isSavingDraft || isGenerating}
                >
                  {isSavingDraft ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-1" aria-hidden="true" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-1" aria-hidden="true" />
                      Save Draft
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => validateAndGoNext(currentStep + 1)}
                  className="btn-primary"
                  disabled={isSavingDraft || isGenerating}
                >
                  {currentStep === 5 ? (
                    <>
                      <Check className="w-4 h-4 mr-1" aria-hidden="true" />
                      Review & Continue
                    </>
                  ) : (
                    <>
                      Next
                      <ArrowRight className="w-4 h-4 ml-1" aria-hidden="true" />
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}

function StepCoupleDetails({ register, errors, couplePhoto, onCouplePhotoChange, isVideo, projectType, setProjectType }: { register: any; errors: any; couplePhoto: File | null; onCouplePhotoChange: (file: File | null) => void; isVideo: boolean; projectType: ProjectType; setProjectType: (type: ProjectType) => void }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-xl font-semibold text-burgundy-950">Couple Details</h2>
        <p className="text-champagne-600 mt-1">Enter the names and photos of the bride and groom</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="bride_name" className="label-field">Bride Name *</label>
          <input
            id="bride_name"
            {...register('bride_name')}
            className={cn('input-field', errors.bride_name && 'border-red-500 focus:border-red-500')}
            placeholder="e.g., Priya Sharma"
          />
          {errors.bride_name && <p className="text-sm text-red-500">{errors.bride_name.message}</p>}
        </div>

        <div className="space-y-2">
          <label htmlFor="groom_name" className="label-field">Groom Name *</label>
          <input
            id="groom_name"
            {...register('groom_name')}
            className={cn('input-field', errors.groom_name && 'border-red-500 focus:border-red-500')}
            placeholder="e.g., Raj Patel"
          />
          {errors.groom_name && <p className="text-sm text-red-500">{errors.groom_name.message}</p>}
        </div>
      </div>

      <div className="space-y-2">
        <label className="label-field">
          Couple Photo {isVideo ? <span className="text-red-500">*</span> : <span className="text-champagne-500">(optional)</span>}
        </label>
        <FileUpload
          accept="image/*"
          onFileSelect={(file) => onCouplePhotoChange(file)}
          placeholder={isVideo ? "Upload a photo of the couple together" : "Optional: Upload a photo of the couple together"}
          previewFile={couplePhoto}
        />
        {!isVideo && couplePhoto === null && (
          <p className="text-xs text-champagne-500">Photo is optional for website invitations — you can add it later in Website Studio</p>
        )}
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <label className="label-field">Bride Photo</label>
          <FileUpload
            accept="image/*"
            onFileSelect={(file) => console.log('Bride photo:', file)}
            placeholder="Optional: Upload bride's individual photo"
          />
        </div>
        <div className="space-y-2">
          <label className="label-field">Groom Photo</label>
          <FileUpload
            accept="image/*"
            onFileSelect={(file) => console.log('Groom photo:', file)}
            placeholder="Optional: Upload groom's individual photo"
          />
        </div>
      </div>

      {/* Invitation Type Selector */}
      <div className="pt-4 border-t border-champagne-200">
        <label className="label-field">Invitation Type</label>
        <div className="grid gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setProjectType('website')}
            className={cn(
              'relative cursor-pointer p-4 text-left transition-all duration-200 border-2 rounded-xl',
              projectType === 'website'
                ? 'border-burgundy-950 bg-burgundy-50'
                : 'border-champagne-200 hover:border-antique-gold-300'
            )}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#E6F0F2' }}>
                <Globe className="w-5 h-5" style={{ color: '#0F4C5C' }} />
              </div>
              <div className="flex-1">
                <h4 className="font-heading font-medium text-burgundy-950">Interactive Website</h4>
                <p className="text-sm text-champagne-600 mt-1">Live URL, animations, RSVP & calendar</p>
              </div>
            </div>
            {projectType === 'website' && (
              <div className="absolute top-2 right-2 w-5 h-5 bg-burgundy-950 text-white rounded-full flex items-center justify-center">
                <Check className="w-3 h-3" aria-hidden="true" />
              </div>
            )}
          </button>
          <button
            type="button"
            onClick={() => setProjectType('video')}
            className={cn(
              'relative cursor-pointer p-4 text-left transition-all duration-200 border-2 rounded-xl',
              projectType === 'video'
                ? 'border-burgundy-950 bg-burgundy-50'
                : 'border-champagne-200 hover:border-antique-gold-300'
            )}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#FDF2F5' }}>
                <Clapperboard className="w-5 h-5" style={{ color: '#7E3B4E' }} />
              </div>
              <div className="flex-1">
                <h4 className="font-heading font-medium text-burgundy-950">Video Invitation</h4>
                <p className="text-sm text-champagne-600 mt-1">Cinematic MP4 for WhatsApp & social media</p>
              </div>
            </div>
            {projectType === 'video' && (
              <div className="absolute top-2 right-2 w-5 h-5 bg-burgundy-950 text-white rounded-full flex items-center justify-center">
                <Check className="w-3 h-3" aria-hidden="true" />
              </div>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function StepFamilyDetails({ register, errors }: { register: any; errors: any }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-xl font-semibold text-burgundy-950">Family Details</h2>
        <p className="text-champagne-600 mt-1">Enter family names and your invitation message</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="bride_family_names" className="label-field">Bride's Family *</label>
          <textarea
            id="bride_family_names"
            {...register('bride_family_names')}
            rows={3}
            className={cn('input-field', errors.bride_family_names && 'border-red-500 focus:border-red-500')}
            placeholder="e.g., Mr. & Mrs. Ramesh Sharma"
          />
          {errors.bride_family_names && <p className="text-sm text-red-500">{errors.bride_family_names.message}</p>}
        </div>

        <div className="space-y-2">
          <label htmlFor="groom_family_names" className="label-field">Groom's Family *</label>
          <textarea
            id="groom_family_names"
            {...register('groom_family_names')}
            rows={3}
            className={cn('input-field', errors.groom_family_names && 'border-red-500 focus:border-red-500')}
            placeholder="e.g., Mr. & Mrs. Prakash Patel"
          />
          {errors.groom_family_names && <p className="text-sm text-red-500">{errors.groom_family_names.message}</p>}
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="invitation_message" className="label-field">Invitation Message *</label>
        <textarea
          id="invitation_message"
          {...register('invitation_message')}
          rows={4}
          className={cn('input-field', errors.invitation_message && 'border-red-500 focus:border-red-500')}
          placeholder="Write a heartfelt invitation message for your guests..."
        />
        {errors.invitation_message && <p className="text-sm text-red-500">{errors.invitation_message.message}</p>}
      </div>
    </div>
  );
}

function StepWeddingDetails({ register, errors }: { register: any; errors: any }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-xl font-semibold text-burgundy-950">Wedding Details</h2>
        <p className="text-champagne-600 mt-1">Enter the main wedding ceremony date, time, and venue</p>
      </div>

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
          placeholder="e.g., The Grand Palace"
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
          placeholder="Full address including city, state, and pincode"
        />
        {errors.venue_address && <p className="text-sm text-red-500">{errors.venue_address.message}</p>}
      </div>
    </div>
  );
}

function StepEvents({ 
  events, 
  onAddEvent, 
  onRemoveEvent, 
  onUpdateEvent,
  eventPhotos,
  onEventPhotoChange
}: { 
  events: EventFormData[]; 
  onAddEvent: () => void;
  onRemoveEvent: (index: number) => void;
  onUpdateEvent: (index: number, data: Partial<EventFormData>) => void;
  eventPhotos: Map<number, File>;
  onEventPhotoChange: (index: number, file: File | null) => void;
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-heading text-xl font-semibold text-burgundy-950">Wedding Events</h2>
          <p className="text-champagne-600 mt-1">Add Haldi, Mehendi, Sangeet, and other ceremonies</p>
        </div>
        <button type="button" onClick={onAddEvent} className="btn-secondary">
          <Plus className="w-4 h-4 mr-1" aria-hidden="true" />
          Add Event
        </button>
      </div>

      {events.map((event, index) => (
        <div key={index} className="card p-5 space-y-4">
          <div className="flex items-start justify-between">
            <h3 className="font-heading font-medium text-burgundy-950">Event {index + 1}</h3>
            <button
              type="button"
              onClick={() => onRemoveEvent(index)}
              className="btn-ghost text-red-600 hover:bg-red-50 p-1"
              aria-label={`Remove event ${index + 1}`}
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor={`event-name-${index}`} className="label-field">Event Name *</label>
              <input
                id={`event-name-${index}`}
                type="text"
                value={event.name}
                onChange={(e) => onUpdateEvent(index, { name: e.target.value })}
                className="input-field"
                placeholder="e.g., Haldi, Mehendi, Sangeet"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor={`event-date-${index}`} className="label-field">Date *</label>
              <input
                id={`event-date-${index}`}
                type="date"
                value={event.event_date}
                onChange={(e) => onUpdateEvent(index, { event_date: e.target.value })}
                className="input-field"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor={`event-time-${index}`} className="label-field">Time *</label>
              <input
                id={`event-time-${index}`}
                type="time"
                value={event.event_time}
                onChange={(e) => onUpdateEvent(index, { event_time: e.target.value })}
                className="input-field"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor={`event-venue-${index}`} className="label-field">Venue *</label>
              <input
                id={`event-venue-${index}`}
                type="text"
                value={event.venue}
                onChange={(e) => onUpdateEvent(index, { venue: e.target.value })}
                className="input-field"
                placeholder="Venue name and address"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="label-field">Event Photo</label>
            <FileUpload
              accept="image/*"
              onFileSelect={(file) => onEventPhotoChange(index, file)}
              placeholder="Optional: Upload a photo for this event"
              previewFile={eventPhotos.get(index) || null}
            />
          </div>
        </div>
      ))}

      {events.length === 0 && (
        <div className="text-center py-8 bg-champagne-50 rounded-xl border-2 border-dashed border-champagne-200">
          <p className="text-champagne-600">No events added yet. Click "Add Event" to start.</p>
        </div>
      )}
    </div>
  );
}

function StepDesign({ register, errors, watchedTemplate, watchedLanguage, musicFile, onMusicChange }: { register: any; errors: any; watchedTemplate: string; watchedLanguage: string; musicFile: File | null; onMusicChange: (file: File | null) => void }) {
  const templates = [
    { id: 'royal-burgundy', name: 'Royal Burgundy', description: 'Classic burgundy & gold palace theme' },
    { id: 'udaipur-blue-city', name: 'Udaipur Blue City', description: 'Periwinkle blue & gold jharokha arches, marigold garlands & Polaroid carousel' },
    { id: 'pearl-ivory', name: 'Pearl Ivory', description: 'Soft ivory with pearl accents (Coming Soon)', disabled: true },
    { id: 'emerald-garden', name: 'Emerald Garden', description: 'Lush green garden with floral motifs (Coming Soon)', disabled: true },
    { id: 'golden-palace', name: 'Golden Palace', description: 'Opulent gold with marble textures (Coming Soon)', disabled: true },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-xl font-semibold text-burgundy-950">Design & Style</h2>
        <p className="text-champagne-600 mt-1">Choose your template, language, and music</p>
      </div>

      <div className="space-y-2">
        <label className="label-field">Template *</label>
        <div className="grid gap-4 sm:grid-cols-2">
          {templates.map((template) => (
            <label
              key={template.id}
              className={cn(
                'relative cursor-pointer',
                template.disabled && 'opacity-50 cursor-not-allowed'
              )}
            >
              <input
                type="radio"
                {...register('template_id')}
                value={template.id}
                className="sr-only"
                disabled={template.disabled}
              />
              <div className={cn(
                'card p-4 text-left transition-all duration-200 border-2',
                watchedTemplate === template.id 
                  ? 'border-burgundy-950 bg-burgundy-50' 
                  : 'border-champagne-200 hover:border-antique-gold-300'
              )}>
                <h4 className="font-heading font-medium text-burgundy-950">{template.name}</h4>
                <p className="text-sm text-champagne-600 mt-1">{template.description}</p>
                {watchedTemplate === template.id && (
                  <div className="absolute top-2 right-2 w-5 h-5 bg-burgundy-950 text-white rounded-full flex items-center justify-center">
                    <Check className="w-3 h-3" aria-hidden="true" />
                  </div>
                )}
              </div>
            </label>
          ))}
        </div>
        {errors.template_id && <p className="text-sm text-red-500">{errors.template_id.message}</p>}
      </div>

      <div className="space-y-2">
        <label className="label-field">Language *</label>
        <div className="flex gap-4">
          {['hindi', 'english', 'bilingual'].map((lang) => (
            <label
              key={lang}
              className={cn('flex-1 cursor-pointer')}
            >
              <input
                type="radio"
                {...register('language')}
                value={lang}
                className="sr-only"
              />
              <div className={cn(
                'card p-4 text-center transition-all duration-200 border-2',
                watchedLanguage === lang 
                  ? 'border-burgundy-950 bg-burgundy-50' 
                  : 'border-champagne-200 hover:border-antique-gold-300'
              )}>
                <span className="font-heading font-medium text-burgundy-950 capitalize">{lang}</span>
              </div>
            </label>
          ))}
        </div>
        {errors.language && <p className="text-sm text-red-500">{errors.language.message}</p>}
      </div>

      <div className="space-y-2">
        <label className="label-field">Background Music</label>
        <FileUpload
          accept="audio/*"
          onFileSelect={(file) => onMusicChange(file)}
          placeholder="Optional: Upload background music (MP3/WAV)"
          previewFile={musicFile}
        />
      </div>
    </div>
  );
}

function StepPreview({ 
  previewData, 
  couplePhoto,
  onEdit, 
  onGenerateVideo, 
  onContinueToStudio,
  isGenerating,
  isVideo
}: { 
  previewData: WizardFormData | null; 
  couplePhoto: File | null;
  onEdit: () => void; 
  onGenerateVideo: () => void;
  onContinueToStudio: () => void;
  isGenerating: boolean;
  isVideo: boolean;
}) {
  if (!previewData) return null;

  const couplePhotoUrl = couplePhoto ? URL.createObjectURL(couplePhoto) : null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-xl font-semibold text-burgundy-950">Preview & Continue</h2>
        <p className="text-champagne-600 mt-1">Review all details before {isVideo ? 'generating your video' : 'opening Website Studio'}</p>
      </div>

      <div className="card-premium p-6 space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <PreviewSection title="Couple" icon={<span>👰🤵</span>}>
            <div className="flex items-center gap-4">
              {couplePhotoUrl ? (
                <img 
                  src={couplePhotoUrl} 
                  alt={`${previewData.bride_name} & ${previewData.groom_name}`}
                  className="w-20 h-20 object-cover rounded-lg border-2 border-antique-gold-200"
                />
              ) : (
                <div className="w-20 h-20 bg-champagne-100 rounded-lg flex items-center justify-center border-2 border-dashed border-champagne-200">
                  <Image className="w-8 h-8 text-champagne-400" aria-hidden="true" />
                </div>
              )}
              <div>
                <p className="font-medium text-dark-brown-900">{previewData.bride_name} & {previewData.groom_name}</p>
                <p className="text-sm text-champagne-600">
                  {previewData.bride_family_names} & {previewData.groom_family_names}
                </p>
              </div>
            </div>
          </PreviewSection>
          <PreviewSection title="Wedding" icon={<span>💒</span>}>
            <p>{formatDate(previewData.wedding_date)} at {formatTime(previewData.wedding_time)}</p>
            <p className="text-sm text-champagne-600 mt-1">{previewData.venue_name}</p>
            <p className="text-sm text-champagne-600">{previewData.venue_address}</p>
          </PreviewSection>
        </div>

        <div className="border-t border-champagne-200 pt-4">
          <h3 className="font-heading font-medium text-burgundy-950 mb-3">Events</h3>
          <div className="space-y-2">
            {previewData.events.filter(e => e.name && e.event_date && e.event_time && e.venue).map((event, index) => (
              <div key={index} className="flex items-center justify-between py-2 border-b border-champagne-100 last:border-0">
                <span className="font-medium text-dark-brown-900">{event.name}</span>
                <span className="text-champagne-600">{formatDate(event.event_date)} at {formatTime(event.event_time)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-champagne-200 pt-4">
          <h3 className="font-heading font-medium text-burgundy-950 mb-3">Design</h3>
          <p>Template: {previewData.template_id}</p>
          <p>Language: {previewData.language}</p>
        </div>

        <div className="border-t border-champagne-200 pt-4">
          <h3 className="font-heading font-medium text-burgundy-950 mb-3">Invitation Message</h3>
          <p className="text-champagne-600 italic">"{previewData.invitation_message}"</p>
        </div>
      </div>

      <div className="flex gap-4">
        <button type="button" onClick={onEdit} className="btn-secondary flex-1">
          <ArrowLeft className="w-4 h-4 mr-1" aria-hidden="true" />
          Edit Details
        </button>
        {isVideo ? (
          <button type="button" onClick={onGenerateVideo} className="btn-primary flex-1" disabled={isGenerating}>
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-1" aria-hidden="true" />
                Generating Video...
              </>
            ) : (
              <>
                <Film className="w-4 h-4 mr-1" aria-hidden="true" />
                Generate Video
              </>
            )}
          </button>
        ) : (
          <button type="button" onClick={onContinueToStudio} className="btn-primary flex-1">
            <Globe className="w-4 h-4 mr-1" aria-hidden="true" />
            Open Website Studio
          </button>
        )}
      </div>
    </div>
  );
}

interface PreviewSectionProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}

function PreviewSection({ title, icon, children }: PreviewSectionProps) {
  return (
    <div className="p-4 bg-champagne-50 rounded-lg border border-champagne-100">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-2xl">{icon}</span>
        <h4 className="font-heading font-medium text-burgundy-950">{title}</h4>
      </div>
      <div>{children}</div>
    </div>
  );
}