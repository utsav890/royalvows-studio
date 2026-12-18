import axios, { AxiosInstance, AxiosError } from 'axios';
import type { 
  Project, 
  Media, 
  Event, 
  Template, 
  RenderJob,
  CreateProjectData,
  UpdateProjectData,
  PaginatedResponse,
  Guest,
  GuestCategory,
  InvitationStatus,
  RSVPStats,
  RSVPEntry,
  PublishResponse,
  PublishStatusData,
  PublicInviteData,
  MessageTemplate,
} from '@/types';

const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || '/api';

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });

    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError<{ detail?: string | any[] }>) => {
        let message = 'An error occurred';
        const detail = error.response?.data?.detail;
        if (Array.isArray(detail)) {
          // FastAPI validation errors: extract messages from each error
          message = detail.map(e => e.msg || e.message || JSON.stringify(e)).join('; ');
        } else if (typeof detail === 'string') {
          message = detail;
        } else if (error.message) {
          message = error.message;
        }
        return Promise.reject(new Error(message));
      }
    );
  }

  // Projects
  async getProjects(page = 1, pageSize = 20): Promise<PaginatedResponse<Project>> {
    const response = await this.client.get<PaginatedResponse<Project>>('/projects', {
      params: { page, page_size: pageSize },
    });
    return response.data;
  }

  async getProject(id: string): Promise<Project> {
    const response = await this.client.get<Project>(`/projects/${id}`);
    return response.data;
  }

  async createProject(data: CreateProjectData): Promise<Project> {
    const response = await this.client.post<Project>('/projects', data);
    return response.data;
  }

  async updateProject(id: string, data: UpdateProjectData): Promise<Project> {
    const response = await this.client.put<Project>(`/projects/${id}`, data);
    return response.data;
  }

  async deleteProject(id: string): Promise<void> {
    await this.client.delete(`/projects/${id}`);
  }

  async duplicateProject(id: string): Promise<Project> {
    const response = await this.client.post<Project>(`/projects/${id}/duplicate`);
    return response.data;
  }

  // Media
  async uploadMedia(projectId: string, file: File, mediaType: Media['media_type']): Promise<Media> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('media_type', mediaType);

    const response = await this.client.post<Media>(`/projects/${projectId}/media`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }

  async getProjectMedia(projectId: string): Promise<Media[]> {
    const response = await this.client.get<Media[]>(`/projects/${projectId}/media`);
    return response.data;
  }

  async deleteMedia(projectId: string, mediaId: string): Promise<void> {
    await this.client.delete(`/projects/${projectId}/media/${mediaId}`);
  }

  // Events
  async getProjectEvents(projectId: string): Promise<Event[]> {
    const response = await this.client.get<Event[]>(`/projects/${projectId}/events`);
    return response.data;
  }

  async createEvent(projectId: string, data: Omit<Event, 'id' | 'project_id' | 'created_at'>): Promise<Event> {
    const response = await this.client.post<Event>(`/projects/${projectId}/events`, data);
    return response.data;
  }

  async updateEvent(projectId: string, eventId: string, data: Partial<Event>): Promise<Event> {
    const response = await this.client.put<Event>(`/projects/${projectId}/events/${eventId}`, data);
    return response.data;
  }

  async deleteEvent(projectId: string, eventId: string): Promise<void> {
    await this.client.delete(`/projects/${projectId}/events/${eventId}`);
  }

  // Templates
  async getTemplates(): Promise<Template[]> {
    const response = await this.client.get<Template[]>('/templates');
    return response.data;
  }

  async getTemplate(id: string): Promise<Template> {
    const response = await this.client.get<Template>(`/templates/${id}`);
    return response.data;
  }

  // Rendering
  async startRender(projectId: string): Promise<RenderJob> {
    const response = await this.client.post<RenderJob>('/renders', { project_id: projectId });
    return response.data;
  }

  async getRenderJob(id: string): Promise<RenderJob> {
    const response = await this.client.get<RenderJob>(`/renders/${id}`);
    return response.data;
  }

  async getProjectRenders(projectId: string): Promise<RenderJob[]> {
    const response = await this.client.get<RenderJob[]>(`/projects/${projectId}/renders`);
    return response.data;
  }

  async downloadRender(id: string): Promise<Blob> {
    const response = await this.client.get(`/renders/${id}/download`, {
      responseType: 'blob',
    });
    return response.data;
  }

  // Health check
  async healthCheck(): Promise<{ status: string }> {
    const response = await this.client.get<{ status: string }>('/health');
    return response.data;
  }

  // Guests & WhatsApp Invitations
  async getProjectGuests(
    projectId: string,
    params?: { search?: string; category?: string; group_name?: string }
  ): Promise<{ items: Guest[]; stats: RSVPStats }> {
    const response = await this.client.get<{ items: Guest[]; stats: RSVPStats }>(
      `/projects/${projectId}/guests`,
      { params }
    );
    return response.data;
  }

  async createGuest(
    projectId: string,
    data: {
      name: string;
      phone_number: string;
      category: GuestCategory;
      group_name?: string;
      personalized_greeting?: string;
      invitation_status?: InvitationStatus;
    }
  ): Promise<Guest> {
    const response = await this.client.post<Guest>(`/projects/${projectId}/guests`, data);
    return response.data;
  }

  async updateGuest(
    projectId: string,
    guestId: string,
    data: Partial<Guest>
  ): Promise<Guest> {
    const response = await this.client.put<Guest>(`/projects/${projectId}/guests/${guestId}`, data);
    return response.data;
  }

  async deleteGuest(projectId: string, guestId: string): Promise<void> {
    await this.client.delete(`/projects/${projectId}/guests/${guestId}`);
  }

  async importGuestsCsv(
    projectId: string,
    file: File
  ): Promise<{ imported: number; skipped_duplicates: number; errors: string[] }> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await this.client.post(`/projects/${projectId}/guests/import-csv`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }

  async importGuestsBatch(
    projectId: string,
    guests: {
      name: string;
      phone_number: string;
      category: GuestCategory;
      group_name?: string;
      personalized_greeting?: string;
    }[]
  ): Promise<{ imported: number; skipped_duplicates: number; errors: string[] }> {
    const response = await this.client.post(`/projects/${projectId}/guests/import`, { guests });
    return response.data;
  }

  async revokeGuestToken(projectId: string, guestId: string): Promise<Guest> {
    const response = await this.client.post<Guest>(
      `/projects/${projectId}/guests/${guestId}/revoke-token`
    );
    return response.data;
  }

  async updateGuestInvitationStatus(
    projectId: string,
    guestId: string,
    invitation_status: InvitationStatus
  ): Promise<Guest> {
    const response = await this.client.put<Guest>(
      `/projects/${projectId}/guests/${guestId}/invitation-status`,
      { invitation_status }
    );
    return response.data;
  }

  async listMessageTemplates(projectId: string): Promise<MessageTemplate[]> {
    const response = await this.client.get<MessageTemplate[]>(`/projects/${projectId}/messages`);
    return response.data;
  }

  async saveMessageTemplate(
    projectId: string,
    data: { name: string; language: string; message_body: string; is_default?: boolean }
  ): Promise<MessageTemplate> {
    const response = await this.client.post<MessageTemplate>(`/projects/${projectId}/messages`, data);
    return response.data;
  }

  async previewMessage(
    projectId: string,
    data: { guest_id?: string; message_body: string; base_url?: string }
  ): Promise<{ rendered_message: string; whatsapp_url?: string; invitation_link: string }> {
    const response = await this.client.post(`/projects/${projectId}/messages/preview`, data);
    return response.data;
  }

  async prepareInvitations(
    projectId: string,
    guest_ids: string[]
  ): Promise<{ prepared_ids: string[]; failed: { id: string; reason: string }[] }> {
    const response = await this.client.post(`/projects/${projectId}/invitations/prepare`, {
      guest_ids,
    });
    return response.data;
  }

  async publishProject(
    projectId: string,
    publicBaseUrl?: string,
    useRootUrl?: boolean,
    options?: { slug?: string; noindex?: boolean; og_image_url?: string }
  ): Promise<PublishResponse> {
    const response = await this.client.post<PublishResponse>(`/projects/${projectId}/publish`, {
      public_base_url: publicBaseUrl || null,
      use_root_url: useRootUrl,
      slug: options?.slug || null,
      noindex: options?.noindex,
      og_image_url: options?.og_image_url || null,
    });
    return response.data;
  }

  async listPublishedInvitations(): Promise<PublishStatusData[]> {
    const response = await this.client.get<PublishStatusData[]>('/published');
    return response.data;
  }

  async unpublishProject(projectId: string): Promise<PublishStatusData> {
    const response = await this.client.post<PublishStatusData>(`/projects/${projectId}/unpublish`);
    return response.data;
  }

  async removePublicUrl(projectId: string): Promise<PublishStatusData> {
    try {
      const response = await this.client.delete<PublishStatusData>(`/projects/${projectId}/public-url`);
      return response.data;
    } catch {
      await this.client.post(`/projects/${projectId}/publish`, {
        public_base_url: null,
      });
      const status = await this.client.get<PublishStatusData>(`/projects/${projectId}/publish-status`);
      return status.data;
    }
  }

  async getProjectRsvps(projectId: string): Promise<{ items: RSVPEntry[]; stats: RSVPStats }> {
    const response = await this.client.get<{ items: RSVPEntry[]; stats: RSVPStats }>(
      `/projects/${projectId}/rsvps`
    );
    return response.data;
  }

  async getPublicInvite(slug: string, token?: string | null): Promise<PublicInviteData> {
    const response = await this.client.get<PublicInviteData>(`/public/invites/${slug}`, {
      params: token ? { t: token } : undefined,
    });
    return response.data;
  }

  async submitPublicRsvp(
    slug: string,
    data: {
      guest_name: string;
      response: 'yes' | 'no';
      attendee_count: number;
      message?: string;
      token?: string | null;
    }
  ): Promise<RSVPEntry> {
    const response = await this.client.post<RSVPEntry>(`/public/invites/${slug}/rsvp`, data);
    return response.data;
  }
}

export const api = new ApiClient();