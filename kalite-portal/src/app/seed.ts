import { PortalData } from './types';

export const seedData: PortalData = {
  categories: [
    {
      id: 'cat-docs',
      title: 'Doküman Yönetimi',
      description: 'Prosedürler, talimatlar ve kontrollü doküman akışları.',
      color: '#2563eb',
      icon: 'folder',
      docs: [
        {
          id: 'doc-prosedur',
          kind: 'folder',
          title: 'Prosedürler',
          description: 'Süreç sahipleri için temel kalite prosedürleri.',
          body: 'Güncel kalite prosedürlerini ve sorumlulukları burada takip edin.',
          color: '#2563eb',
          icon: 'archive',
          children: [
            {
              id: 'doc-rev-kontrol',
              kind: 'link',
              title: 'Revizyon Kontrol Talimatı',
              description: 'Doküman revizyonlarının nasıl takip edileceği.',
              body: 'Revizyon numarası, yayın tarihi ve onay bilgisi zorunludur.',
              url: 'https://sharepoint.com',
              color: '#2563eb',
              icon: 'file',
              children: []
            }
          ]
        }
      ]
    },
    {
      id: 'cat-audit',
      title: 'Denetimler',
      description: 'İç denetim planları, bulgular ve aksiyon takipleri.',
      color: '#0f766e',
      icon: 'check',
      docs: [
        {
          id: 'doc-audit-plan',
          kind: 'link',
          title: 'İç Denetim Planı',
          description: 'Yıllık denetim takvimi ve sorumlular.',
          body: 'Denetimler bölüm, tarih, denetçi ve kapanış durumu ile izlenir.',
          url: 'https://sharepoint.com',
          color: '#0f766e',
          icon: 'clipboard',
          children: []
        }
      ]
    },
    {
      id: 'cat-risk',
      title: 'Risk ve İyileştirme',
      description: 'Risk kayıtları, kök neden ve sürekli iyileştirme konuları.',
      color: '#7c3aed',
      icon: 'shield',
      docs: [
        {
          id: 'doc-capa',
          kind: 'link',
          title: 'Düzeltici Faaliyet',
          description: 'Uygunsuzluklar için aksiyon ve kapanış akışı.',
          body: 'Her aksiyon sorumlu, hedef tarih ve kanıt bilgisiyle kapatılmalıdır.',
          url: 'https://sharepoint.com',
          color: '#7c3aed',
          icon: 'file',
          children: []
        }
      ]
    }
  ],
  suggestions: []
};
