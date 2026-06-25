import { seedData } from './seed';
import { Category, DocNode, PortalData, Suggestion } from './types';

const LOCAL_KEY = 'qualityPortal:v1';
const LISTS = {
  categories: 'QualityCategories',
  documents: 'QualityDocuments',
  suggestions: 'QualitySuggestions'
};

const LEGACY_TEXT: Record<string, string> = {
  'Dokuman Yonetimi': 'Doküman Yönetimi',
  'Prosedurler, talimatlar ve kontrollu dokuman akislari.': 'Prosedürler, talimatlar ve kontrollü doküman akışları.',
  Prosedurler: 'Prosedürler',
  'Surec sahipleri icin temel kalite prosedurleri.': 'Süreç sahipleri için temel kalite prosedürleri.',
  'Guncel kalite prosedurlerini ve sorumluluklari burada takip edin.': 'Güncel kalite prosedürlerini ve sorumlulukları burada takip edin.',
  'Revizyon Kontrol Talimati': 'Revizyon Kontrol Talimatı',
  'Dokuman revizyonlarinin nasil takip edilecegi.': 'Doküman revizyonlarının nasıl takip edileceği.',
  'Revizyon numarasi, yayin tarihi ve onay bilgisi zorunludur.': 'Revizyon numarası, yayın tarihi ve onay bilgisi zorunludur.',
  'Ic denetim planlari, bulgular ve aksiyon takipleri.': 'İç denetim planları, bulgular ve aksiyon takipleri.',
  'Ic Denetim Plani': 'İç Denetim Planı',
  'Yillik denetim takvimi ve sorumlular.': 'Yıllık denetim takvimi ve sorumlular.',
  'Denetimler bolum, tarih, denetci ve kapanis durumu ile izlenir.': 'Denetimler bölüm, tarih, denetçi ve kapanış durumu ile izlenir.',
  'Risk ve Iyilestirme': 'Risk ve İyileştirme',
  'Risk kayitlari, kok neden ve surekli iyilestirme konulari.': 'Risk kayıtları, kök neden ve sürekli iyileştirme konuları.',
  'Duzeltici Faaliyet': 'Düzeltici Faaliyet',
  'Uygunsuzluklar icin aksiyon ve kapanis akisi.': 'Uygunsuzluklar için aksiyon ve kapanış akışı.',
  'Her aksiyon sorumlu, hedef tarih ve kanit bilgisiyle kapatilmalidir.': 'Her aksiyon sorumlu, hedef tarih ve kanıt bilgisiyle kapatılmalıdır.'
};

const MOJIBAKE_REPLACEMENTS: Array<[RegExp, string]> = [
  [/Ã¼/g, 'ü'],
  [/Ãœ/g, 'Ü'],
  [/Ã¶/g, 'ö'],
  [/Ã–/g, 'Ö'],
  [/Ã§/g, 'ç'],
  [/Ã‡/g, 'Ç'],
  [/Ä±/g, 'ı'],
  [/Ä°/g, 'İ'],
  [/ÅŸ/g, 'ş'],
  [/Åž/g, 'Ş'],
  [/ÄŸ/g, 'ğ'],
  [/Äž/g, 'Ğ']
];

type SharePointWindow = Window & {
  _spPageContextInfo?: {
    webAbsoluteUrl?: string;
  };
};

export async function loadPortalData(): Promise<PortalData> {
  if (hasSharePointContext()) {
    try {
      return await loadFromSharePoint();
    } catch (error) {
      console.warn('SharePoint load failed, using local data.', error);
    }
  }

  return loadLocal();
}

export async function savePortalData(data: PortalData): Promise<void> {
  saveLocal(data);

  if (hasSharePointContext()) {
    await saveToSharePoint(data);
  }
}

function loadLocal(): PortalData {
  const raw = window.localStorage.getItem(LOCAL_KEY);
  if (!raw) {
    return normalizeData(seedData);
  }

  try {
    return normalizeData(JSON.parse(raw) as PortalData);
  } catch {
    return normalizeData(seedData);
  }
}

function saveLocal(data: PortalData): void {
  window.localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
}

function hasSharePointContext(): boolean {
  return Boolean((window as SharePointWindow)._spPageContextInfo?.webAbsoluteUrl);
}

function siteUrl(): string {
  return (window as SharePointWindow)._spPageContextInfo?.webAbsoluteUrl || '';
}

async function loadFromSharePoint(): Promise<PortalData> {
  const categories = await getListItems(LISTS.categories);
  const documents = await getListItems(LISTS.documents);
  const suggestions = await getListItems(LISTS.suggestions);

  const docMap = documents.map(function (item) {
    return {
      id: item.PortalId,
      kind: (item.Kind === 'link' ? 'link' : 'folder') as 'link' | 'folder',
      title: item.Title,
      description: item.Description || '',
      body: item.Body || '',
      url: item.Url || '',
      color: item.Color || '',
      icon: item.Icon || '',
      parentId: item.ParentId || '',
      categoryId: item.CategoryId || '',
      children: [] as DocNode[]
    };
  });

  const byId: { [id: string]: DocNode & { parentId: string; categoryId: string } } = {};
  docMap.forEach(function (doc) { byId[doc.id] = doc; });

  docMap.forEach(function (doc) {
    if (doc.parentId && byId[doc.parentId]) {
      byId[doc.parentId].children.push(doc);
    }
  });

  return normalizeData({
    categories: categories.map(function (item) {
      const id = item.PortalId;
      return {
        id,
        title: item.Title,
        description: item.Description || '',
        color: item.Color || item.Tone || '#2563eb',
        icon: item.Icon || 'folder',
        docs: docMap.filter(function (doc) { return doc.categoryId === id && !doc.parentId; })
      };
    }),
    suggestions: suggestions.map(function (item) {
      return {
        id: item.PortalId,
        name: item.Requester || '',
        message: item.Message || '',
        categoryId: item.CategoryId || '',
        createdAt: item.CreatedAt || new Date().toISOString(),
        status: item.Status === 'reviewed' ? 'reviewed' : 'new'
      };
    })
  });
}

async function saveToSharePoint(data: PortalData): Promise<void> {
  // ponytail: full-list rewrite, switch to item-level updates if portal data grows.
  await replaceList(LISTS.categories, flattenCategories(data.categories));
  await replaceList(LISTS.documents, flattenDocuments(data.categories));
  await replaceList(LISTS.suggestions, data.suggestions.map(function (item) {
    return {
      Title: item.message.slice(0, 80) || 'Öneri',
      PortalId: item.id,
      Requester: item.name,
      Message: item.message,
      CategoryId: item.categoryId,
      CreatedAt: item.createdAt,
      Status: item.status
    };
  }));
}

function flattenCategories(categories: Category[]): object[] {
  return categories.map(function (category, index) {
    return {
      Title: category.title,
      PortalId: category.id,
      Description: category.description,
      Color: category.color,
      Icon: category.icon,
      SortOrder: index
    };
  });
}

function flattenDocuments(categories: Category[]): object[] {
  const rows: object[] = [];
  categories.forEach(function (category) {
    flattenNodes(category.docs, category.id, '', rows);
  });
  return rows;
}

function flattenNodes(nodes: DocNode[], categoryId: string, parentId: string, rows: object[]): void {
  nodes.forEach(function (node, index) {
    rows.push({
      Title: node.title,
      PortalId: node.id,
      Description: node.description,
      Body: node.body,
      Url: node.url || '',
      Kind: node.kind || 'folder',
      Color: node.color || '',
      Icon: node.icon || '',
      CategoryId: categoryId,
      ParentId: parentId,
      SortOrder: index
    });
    flattenNodes(node.children, categoryId, node.id, rows);
  });
}

function normalizeData(data: PortalData): PortalData {
  return {
    categories: (data.categories || []).map(function (category) {
      const legacy = category as Category & { tone?: string };
      return {
        ...category,
        title: cleanText(category.title),
        description: cleanText(category.description),
        color: category.color || legacy.tone || '#2563eb',
        icon: category.icon || 'folder',
        docs: normalizeNodes(category.docs || [], category.color || legacy.tone || '#2563eb')
      };
    }),
    suggestions: (data.suggestions || []).map(function (suggestion) {
      return {
        ...suggestion,
        name: cleanText(suggestion.name),
        message: cleanText(suggestion.message)
      };
    })
  };
}

function normalizeNodes(nodes: DocNode[], fallbackColor: string): DocNode[] {
  return nodes.map(function (node) {
    const kind = node.kind || (node.children && node.children.length > 0 ? 'folder' : 'link');
    return {
      ...node,
      kind,
      title: cleanText(node.title),
      description: cleanText(node.description),
      body: cleanText(node.body),
      url: node.url || '',
      color: node.color || fallbackColor,
      icon: node.icon || (kind === 'link' ? 'file' : 'folder'),
      children: normalizeNodes(node.children || [], node.color || fallbackColor)
    };
  });
}

function cleanText(value: string | undefined): string {
  let next = value || '';
  next = LEGACY_TEXT[next] || next;

  MOJIBAKE_REPLACEMENTS.forEach(function ([pattern, replacement]) {
    next = next.replace(pattern, replacement);
  });

  return next;
}

async function replaceList(listTitle: string, rows: object[]): Promise<void> {
  const existing = await getListItems(listTitle);
  const digest = await requestDigest();

  for (const item of existing) {
    await fetch(api("/_api/web/lists/getbytitle('" + listTitle + "')/items(" + item.Id + ')'), {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json;odata=nometadata',
        'IF-MATCH': '*',
        'X-HTTP-Method': 'DELETE',
        'X-RequestDigest': digest
      }
    });
  }

  for (const row of rows) {
    await fetch(api("/_api/web/lists/getbytitle('" + listTitle + "')/items"), {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json;odata=nometadata',
        'Content-Type': 'application/json;odata=nometadata',
        'X-RequestDigest': digest
      },
      body: JSON.stringify(row)
    });
  }
}

async function getListItems(listTitle: string): Promise<any[]> {
  const response = await fetch(api("/_api/web/lists/getbytitle('" + listTitle + "')/items"), {
    credentials: 'same-origin',
    headers: { Accept: 'application/json;odata=nometadata' }
  });

  if (!response.ok) {
    throw new Error('Cannot read SharePoint list ' + listTitle);
  }

  const json = await response.json();
  return json.value || [];
}

async function requestDigest(): Promise<string> {
  const response = await fetch(api('/_api/contextinfo'), {
    method: 'POST',
    credentials: 'same-origin',
    headers: { Accept: 'application/json;odata=nometadata' }
  });

  if (!response.ok) {
    throw new Error('Cannot request SharePoint digest');
  }

  const json = await response.json();
  return json.FormDigestValue;
}

function api(path: string): string {
  return siteUrl().replace(/\/$/, '') + path;
}
