import { Routes, Route } from 'react-router-dom';
import { MainLayout } from '@/layouts/MainLayout';
import { DashboardPage } from '@/pages/DashboardPage';
import { InvitationWizardPage } from '@/pages/InvitationWizardPage';
import { TemplateGalleryPage } from '@/pages/TemplateGalleryPage';
import { ProjectEditorPage } from '@/pages/ProjectEditorPage';
import { WebsiteStudioPage } from '@/pages/WebsiteStudioPage';
import { GuestManagementPage } from '@/pages/GuestManagementPage';
import { SendInvitationsPage } from '@/pages/SendInvitationsPage';
import { PublishedInvitationsPage } from '@/pages/PublishedInvitationsPage';
import { PublicInvitePage } from '@/pages/PublicInvitePage';
import { RenderPage } from '@/pages/RenderPage';
import { PreviewPage } from '@/pages/PreviewPage';
import { SettingsPage } from '@/pages/SettingsPage';

function App() {
  return (
    <Routes>
      <Route path="/invite/:slug" element={<PublicInvitePage />} />
      <Route path="/preview/:projectId" element={<PreviewPage />} />
      <Route path="/studio" element={<WebsiteStudioPage />} />
      <Route path="/projects/:id/studio" element={<WebsiteStudioPage />} />
      <Route path="/" element={<MainLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="guests" element={<GuestManagementPage />} />
        <Route path="send" element={<SendInvitationsPage />} />
        <Route path="published" element={<PublishedInvitationsPage />} />
        <Route path="render" element={<RenderPage />} />
        <Route path="templates" element={<TemplateGalleryPage />} />
        <Route path="projects/new" element={<InvitationWizardPage />} />
        <Route path="projects/:id/edit" element={<ProjectEditorPage />} />
        <Route path="projects/:id/guests" element={<GuestManagementPage />} />
        <Route path="projects/:id/send" element={<SendInvitationsPage />} />
        <Route path="projects/:id/render" element={<RenderPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  );
}

export default App;