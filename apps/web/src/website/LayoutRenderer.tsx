import type { Project, WebsiteThemeConfig, WebsiteContentConfig, WebsiteSectionId } from '@/types';
import { ClassicArchLayout } from './layouts/ClassicArchLayout';
import { EditorialSplitLayout } from './layouts/EditorialSplitLayout';
import { ModernMinimalLayout } from './layouts/ModernMinimalLayout';
import { RoyalFramedLayout } from './layouts/RoyalFramedLayout';
import { UdaipurBlueCityLayout } from './layouts/UdaipurBlueCityLayout';
import { UdaipurShadiKaGharLayout } from './layouts/UdaipurShadiKaGharLayout';

interface LayoutRendererProps {
  project: Project;
  theme: WebsiteThemeConfig;
  content: WebsiteContentConfig;
  isMobilePreview?: boolean;
  selectedSection?: WebsiteSectionId | null;
  onSelectSection?: (id: WebsiteSectionId) => void;
}

export function LayoutRenderer({
  project,
  theme,
  content,
  isMobilePreview = false,
  selectedSection = null,
  onSelectSection,
}: LayoutRendererProps) {
  const layoutVariant = theme.layoutVariant || 'classic-arch';

  switch (layoutVariant) {
    case 'editorial-split':
      return (
        <EditorialSplitLayout
          project={project}
          theme={theme}
          content={content}
          isMobilePreview={isMobilePreview}
          selectedSection={selectedSection}
          onSelectSection={onSelectSection}
        />
      );
    case 'modern-minimal':
      return (
        <ModernMinimalLayout
          project={project}
          theme={theme}
          content={content}
          isMobilePreview={isMobilePreview}
          selectedSection={selectedSection}
          onSelectSection={onSelectSection}
        />
      );
    case 'royal-framed':
      return (
        <RoyalFramedLayout
          project={project}
          theme={theme}
          content={content}
          isMobilePreview={isMobilePreview}
          selectedSection={selectedSection}
          onSelectSection={onSelectSection}
        />
      );
    case 'udaipur-blue-city':
      return (
        <UdaipurBlueCityLayout
          project={project}
          theme={theme}
          content={content}
          isMobilePreview={isMobilePreview}
          selectedSection={selectedSection}
          onSelectSection={onSelectSection}
        />
      );
    case 'udaipur-shadi-ka-ghar':
      return (
        <UdaipurShadiKaGharLayout
          project={project}
          theme={theme}
          content={content}
          isMobilePreview={isMobilePreview}
          selectedSection={selectedSection}
          onSelectSection={onSelectSection}
        />
      );
    case 'classic-arch':
    default:
      return (
        <ClassicArchLayout
          project={project}
          theme={theme}
          content={content}
          isMobilePreview={isMobilePreview}
          selectedSection={selectedSection}
          onSelectSection={onSelectSection}
        />
      );
  }
}