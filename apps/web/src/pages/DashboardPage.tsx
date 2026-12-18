import { useProjects, useDeleteProject, useCreateProject, useDuplicateProject } from '@/hooks/useProjects';
import { Plus, Crown, Film, AlertCircle, Loader2, Trash2, Edit, Play, CheckCircle, Copy, Download, Globe, Users, Monitor, Clapperboard, X, ArrowRight } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { formatDate, getStatusColor, getStatusLabel, isValidDate } from '@/lib/utils';
import { api } from '@/services/api';
import type { Project, ProjectType } from '@/types';
import { useState, useMemo } from 'react';
import { useToast } from '@/components/Toast';

type DashboardTab = 'recent' | 'draft' | 'completed';

export function DashboardPage() {
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();
  const { data: projectsData, isLoading, error, refetch } = useProjects();
  const createProject = useCreateProject();
  const deleteProject = useDeleteProject();
  const duplicateProject = useDuplicateProject();
  const [activeTab, setActiveTab] = useState<DashboardTab>('recent');
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjectType, setNewProjectType] = useState<ProjectType | null>(null);
  const [newProjectTitle, setNewProjectTitle] = useState('');
  const [newProjectTemplate, setNewProjectTemplate] = useState('royal-burgundy');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [renderingId, setRenderingId] = useState<string | null>(null);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectTitle.trim() || !newProjectType) return;
    
    try {
      const project = await createProject.mutateAsync({
        title: newProjectTitle,
        template_id: newProjectTemplate,
        language: 'bilingual',
        project_type: newProjectType,
      });
      setShowNewProject(false);
      setNewProjectTitle('');
      setNewProjectType(null);
      navigate(newProjectType === 'website' 
        ? `/projects/${project.id}/studio` 
        : `/projects/${project.id}/render`);
    } catch (err) {
      console.error('Failed to create project:', err);
      toastError('Failed to create project', 'Please try again');
    }
  };

  const handleDuplicateProject = async (id: string) => {
    setDuplicatingId(id);
    try {
      await duplicateProject.mutateAsync(id);
      success('Project duplicated', 'A draft copy has been added to your dashboard.');
    } catch (err) {
      console.error('Failed to duplicate project:', err);
      toastError('Failed to duplicate project', 'Please try again');
    } finally {
      setDuplicatingId(null);
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!confirm('Are you sure you want to delete this project? This action cannot be undone.')) return;
    
    setDeletingId(id);
    try {
      await deleteProject.mutateAsync(id);
      success('Project deleted', 'The project has been removed.');
    } catch (err) {
      console.error('Failed to delete project:', err);
      toastError('Failed to delete project', 'Please try again');
    } finally {
      setDeletingId(null);
    }
  };

  const handleRenderProject = async (project: Project) => {
    if (project.status === 'completed' || project.status === 'rendering') {
      navigate(`/projects/${project.id}/render`);
      return;
    }

    setRenderingId(project.id);
    try {
      await api.startRender(project.id);
      success('Render started', 'Generating your wedding invitation video...');
      navigate(`/projects/${project.id}/render`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to start render';
      toastError('Failed to start render', message);
    } finally {
      setRenderingId(null);
    }
  };

  const projects = projectsData?.items || [];
  const draftCount = useMemo(() => projects.filter((p) => p.status === 'draft').length, [projects]);
  const completedCount = useMemo(() => projects.filter((p) => p.status === 'completed').length, [projects]);
  const filteredProjects = useMemo(() => {
    if (activeTab === 'draft') return projects.filter((p) => p.status === 'draft');
    if (activeTab === 'completed') return projects.filter((p) => p.status === 'completed');
    return projects;
  }, [projects, activeTab]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-antique-gold-950 animate-spin" aria-hidden="true" />
        <span className="sr-only">Loading projects...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" aria-hidden="true" />
        <h2 className="text-xl font-heading text-burgundy-950 mb-2">Failed to load projects</h2>
        <p className="text-champagne-600 mb-4">{error.message}</p>
        <button 
          onClick={() => refetch()}
          className="btn-primary"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="font-heading text-3xl font-semibold text-burgundy-950">Dashboard</h1>
          <p className="text-champagne-600 mt-1">Manage your wedding invitation projects</p>
        </div>
        <button
          onClick={() => setShowNewProject(true)}
          className="btn-primary w-full sm:w-auto"
        >
          <Plus className="w-5 h-5" aria-hidden="true" />
          <span>New Invitation</span>
        </button>
      </div>

      {/* New Project Modal */}
      {showNewProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" role="dialog" aria-modal="true" aria-labelledby="new-project-title">
          <div className="bg-white rounded-2xl border border-champagne-200 w-full max-w-md p-6 animate-in">
            {!newProjectType ? (
              <>  {/* Type Selector */}
                <h2 id="new-project-title" className="font-heading text-xl font-semibold text-burgundy-950 mb-4">Create New Invitation</h2>
                <p className="text-champagne-600 text-sm mb-6">Choose the type of invitation you want to create</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setNewProjectType('website')}
                    className="relative cursor-pointer p-4 text-left transition-all duration-200 border-2 rounded-xl border-champagne-200 hover:border-antique-gold-300"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#E6F0F2' }}>
                        <Monitor className="w-5 h-5" style={{ color: '#0F4C5C' }} />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-heading font-medium text-burgundy-950">Interactive Website</h4>
                        <p className="text-sm text-champagne-600 mt-1">Live URL, animations, RSVP & calendar</p>
                      </div>
                    </div>
                    <ArrowRight className="absolute bottom-3 right-3 w-4 h-4 text-champagne-500" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewProjectType('video')}
                    className="relative cursor-pointer p-4 text-left transition-all duration-200 border-2 rounded-xl border-champagne-200 hover:border-antique-gold-300"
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
                    <ArrowRight className="absolute bottom-3 right-3 w-4 h-4 text-champagne-500" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNewProject(false)}
                  className="btn-ghost w-full mt-4 text-sm"
                >
                  <X className="w-4 h-4 mr-1" aria-hidden="true" />
                  Cancel
                </button>
              </>
            ) : (
              <>  {/* Create Form */}
                <h2 id="new-project-title" className="font-heading text-xl font-semibold text-burgundy-950 mb-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setNewProjectType(null)}
                    className="p-1 rounded-lg hover:bg-champagne-100 text-champagne-500"
                    aria-label="Back"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  New {newProjectType === 'website' ? 'Website' : 'Video'} Invitation
                </h2>
                <form onSubmit={handleCreateProject} className="space-y-4">
                  <div>
                    <label htmlFor="project-title" className="label-field">Project Title</label>
                    <input
                      id="project-title"
                      type="text"
                      value={newProjectTitle}
                      onChange={(e) => setNewProjectTitle(e.target.value)}
                      className="input-field"
                      placeholder="e.g., Priya & Raj Wedding"
                      autoFocus
                    />
                  </div>
                  <div>
                    <label htmlFor="project-template" className="label-field">Template</label>
                    <select
                      id="project-template"
                      value={newProjectTemplate}
                      onChange={(e) => setNewProjectTemplate(e.target.value)}
                      className="input-field"
                    >
                      <option value="royal-burgundy">Royal Burgundy</option>
                      <option value="pastel-floral">Pastel Floral</option>
                      <option value="royal-palace">Royal Palace</option>
                      <option value="minimal-ivory">Minimal Ivory</option>
                      <option value="traditional-indian">Traditional Indian</option>
                      <option value="botanical-romance">Botanical Romance</option>
                      <option value="kanjeevaram-temple">Kanjeevaram Temple</option>
                      <option value="kerala-kasavu">Kerala Kasavu</option>
                      <option value="punjabi-phulkari">Punjabi Phulkari</option>
                      <option value="rajasthani-pichwai">Rajasthani Pichwai</option>
                      <option value="bengali-alpona">Bengali Alpona</option>
                    </select>
                  </div>
                  <div className="flex gap-3 pt-2">
                    <button type="button" onClick={() => setNewProjectType(null)} className="btn-secondary flex-1">
                      Back
                    </button>
                    <button type="submit" className="btn-primary flex-1" disabled={createProject.isPending}>
                      {createProject.isPending ? 'Creating...' : 'Create'}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 mb-6 border-b border-champagne-200 pb-3" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'recent'}
          onClick={() => setActiveTab('recent')}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
            activeTab === 'recent'
              ? 'bg-burgundy-950 text-ivory-50'
              : 'bg-white text-dark-brown-700 border border-champagne-200 hover:bg-champagne-50'
          }`}
        >
          Recent Projects ({projects.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'draft'}
          onClick={() => setActiveTab('draft')}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
            activeTab === 'draft'
              ? 'bg-burgundy-950 text-ivory-50'
              : 'bg-white text-dark-brown-700 border border-champagne-200 hover:bg-champagne-50'
          }`}
        >
          Draft Projects ({draftCount})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'completed'}
          onClick={() => setActiveTab('completed')}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
            activeTab === 'completed'
              ? 'bg-burgundy-950 text-ivory-50'
              : 'bg-white text-dark-brown-700 border border-champagne-200 hover:bg-champagne-50'
          }`}
        >
          Completed Invitations ({completedCount})
        </button>
      </div>

      {/* Projects Grid */}
      {filteredProjects.length === 0 ? (
        <div className="text-center py-16">
          <Crown className="w-16 h-16 text-champagne-300 mx-auto mb-4" aria-hidden="true" />
          <h2 className="font-heading text-xl text-burgundy-700 mb-2">
            {projects.length === 0 ? 'No projects yet' : 'No projects in this category'}
          </h2>
          <p className="text-champagne-600 mb-6">Create your first wedding invitation website &amp; video</p>
          <button
            onClick={() => setShowNewProject(true)}
            className="btn-primary inline-flex"
          >
            <Plus className="w-5 h-5" aria-hidden="true" />
            <span>Create Invitation</span>
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onEdit={() => navigate(`/projects/${project.id}/edit`)}
              onStudio={() => navigate(`/projects/${project.id}/studio`)}
              onGuests={() => navigate(`/projects/${project.id}/guests`)}
              onExport={() => navigate(`/projects/${project.id}/studio?export=1`)}
              onDuplicate={() => handleDuplicateProject(project.id)}
              onRender={() => handleRenderProject(project)}
              onDelete={() => handleDeleteProject(project.id)}
              isDeleting={deletingId === project.id}
              isDuplicating={duplicatingId === project.id}
              isRendering={renderingId === project.id}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {projectsData && projectsData.total > projectsData.page_size && (
        <div className="flex items-center justify-center gap-2 mt-8">
          <button
            className="btn-secondary"
            disabled={projectsData.page === 1}
            onClick={() => { /* TODO: implement pagination */ }}
          >
            Previous
          </button>
          <span className="text-champagne-600">
            Page {projectsData.page} of {Math.ceil(projectsData.total / projectsData.page_size)}
          </span>
          <button
            className="btn-secondary"
            disabled={projectsData.page >= Math.ceil(projectsData.total / projectsData.page_size)}
            onClick={() => { /* TODO: implement pagination */ }}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

interface ProjectCardProps {
  project: Project;
  onEdit: () => void;
  onStudio: () => void;
  onGuests: () => void;
  onExport: () => void;
  onDuplicate: () => void;
  onRender: () => void;
  onDelete: () => void;
  isDeleting: boolean;
  isDuplicating: boolean;
  isRendering: boolean;
}

function ProjectCard({
  project,
  onEdit,
  onStudio,
  onGuests,
  onExport,
  onDuplicate,
  onRender,
  onDelete,
  isDeleting,
  isDuplicating,
  isRendering,
}: ProjectCardProps) {
  const statusColor = getStatusColor(project.status);
  const statusLabel = getStatusLabel(project.status);
  const isProjectRendering = isRendering || project.status === 'rendering';
  const thumbUrl = project.content_config?.couplePhotoUrl;

  return (
    <article className="card-premium overflow-hidden group">
      <div className="relative aspect-[4/3] bg-gradient-to-br from-burgundy-950 via-burgundy-900 to-deep-wine-950 overflow-hidden">
        {thumbUrl ? (
          <img
            src={thumbUrl}
            alt={project.title}
            className="absolute inset-0 w-full h-full object-cover opacity-75 group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
            <Crown className="w-12 h-12 text-antique-gold-950/60 mb-3" aria-hidden="true" />
            <p className="font-heading text-xl text-ivory-950">
              {project.bride_name || 'Bride'} &amp; {project.groom_name || 'Groom'}
            </p>
            <p className="text-xs text-champagne-300 mt-1 uppercase tracking-widest">
              {project.template_id.replace('-', ' ')}
            </p>
          </div>
        )}
        <div className="absolute top-3 right-3">
          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${statusColor}`}>
            {statusLabel}
          </span>
        </div>
        {project.status === 'completed' && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <button
              onClick={onRender}
              className="btn-primary group-hover:scale-105 transition-transform"
              aria-label="View rendered video"
            >
              <Play className="w-5 h-5 mr-2" aria-hidden="true" />
              View Video
            </button>
          </div>
        )}
      </div>

      <div className="p-4 space-y-3">
        <Link to={`/projects/${project.id}/studio`} className="block group/title">
          <h3 className="font-heading text-lg font-semibold text-burgundy-950 truncate group-hover/title:text-burgundy-700 transition-colors">
            {project.title}
          </h3>
        </Link>
        <p className="text-sm text-champagne-600">{project.bride_name || 'Bride'} &amp; {project.groom_name || 'Groom'}</p>
        <p className="text-sm text-champagne-500">
          {isValidDate(project.wedding_date) ? formatDate(project.wedding_date) : 'Date TBD'} · {project.venue_name || 'Venue TBD'}
        </p>

        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-champagne-100">
          <button
            onClick={onStudio}
            className="btn-primary text-xs py-2 px-3"
            disabled={isDeleting}
          >
            <Globe className="w-3.5 h-3.5" aria-hidden="true" />
            Web Studio
          </button>
          <button
            onClick={onRender}
            className="btn-secondary text-xs py-2 px-3"
            disabled={isDeleting || isRendering}
          >
            {isProjectRendering ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                Rendering
              </>
            ) : project.status === 'completed' ? (
              <>
                <CheckCircle className="w-3.5 h-3.5" aria-hidden="true" />
                Video
              </>
            ) : (
              <>
                <Film className="w-3.5 h-3.5" aria-hidden="true" />
                Render
              </>
            )}
          </button>
        </div>

        <div className="flex items-center justify-between gap-1 pt-1">
          <button
            onClick={onEdit}
            className="btn-ghost text-xs py-1.5 px-2"
            disabled={isDeleting}
            title="Edit project details"
          >
            <Edit className="w-3.5 h-3.5" aria-hidden="true" />
            Edit
          </button>
          <button
            onClick={onGuests}
            className="btn-ghost text-xs py-1.5 px-2"
            disabled={isDeleting}
            title="Manage guests & WhatsApp invitations"
          >
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            Guests
          </button>
          <button
            onClick={onDuplicate}
            className="btn-ghost text-xs py-1.5 px-2"
            disabled={isDeleting || isDuplicating}
            title="Duplicate project"
          >
            {isDuplicating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            Duplicate
          </button>
          <button
            onClick={onExport}
            className="btn-ghost text-xs py-1.5 px-2"
            disabled={isDeleting}
            title="Export guest website"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export
          </button>
          <button
            onClick={onDelete}
            className="btn-ghost text-red-600 hover:bg-red-50 p-1.5"
            disabled={isDeleting || isRendering}
            aria-label="Delete project"
            title="Delete project"
          >
            {isDeleting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </article>
  );
}