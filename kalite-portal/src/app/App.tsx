import React, { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  ExternalLink,
  FileText,
  Folder,
  FolderOpen,
  KeyRound,
  Layers,
  Library,
  Link as LinkIcon,
  Loader2,
  LogOut,
  MessageSquarePlus,
  Plus,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  X
} from 'lucide-react';
import { loadPortalData, savePortalData } from './store';
import { Category, DocNode, PortalData } from './types';
import { countLinks, descendantFolderIds, filterCategories, findNode, makeId, removeNode, updateNode, upsertNode } from './tree';

const ADMIN_USER = import.meta.env.VITE_ADMIN_USER || 'admin';
const ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD || '';
const emptyNode: DocNode = { id: '', kind: 'folder', title: '', description: '', body: '', url: '', color: '#2563eb', icon: 'folder', children: [] };
const iconOptions = ['folder', 'archive', 'library', 'shield', 'check', 'clipboard', 'layers', 'file', 'link'];
const colorOptions = [
  '#2563eb', '#0284c7', '#0891b2', '#0f766e', '#16a34a', '#65a30d',
  '#ca8a04', '#ea580c', '#dc2626', '#be123c', '#db2777', '#9333ea',
  '#7c3aed', '#4f46e5', '#475569', '#111827', '#64748b', '#0f172a'
];

type View = 'portal' | 'login' | 'admin';

export function App() {
  const [data, setData] = useState<PortalData>({ categories: [], suggestions: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [view, setView] = useState<View>('portal');
  const [query, setQuery] = useState('');
  const [expandedCategoryId, setExpandedCategoryId] = useState('');
  const [openIds, setOpenIds] = useState<string[]>([]);
  const [suggestionOpen, setSuggestionOpen] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(function () {
    const timer = window.setTimeout(function () {
      loadPortalData()
        .then(setData)
        .catch(function () {
          setToast('Veri yüklenemedi.');
        })
        .finally(function () {
          setIsLoading(false);
        });
    }, 220);

    return function () { window.clearTimeout(timer); };
  }, []);

  const filteredCategories = useMemo(function () {
    return filterCategories(data.categories, query);
  }, [data.categories, query]);

  async function commit(next: PortalData, previous: PortalData = data) {
    setData(next);
    try {
      await savePortalData(next);
      setToast('Kaydedildi.');
    } catch {
      setData(previous);
      setToast('Kayıt başarısız oldu.');
    }
  }

  function toggleCategory(category: Category) {
    if (expandedCategoryId === category.id) {
      setExpandedCategoryId('');
      setOpenIds([]);
      return;
    }

    setExpandedCategoryId(category.id);
    setOpenIds(descendantFolderIds(category.docs));
  }

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (view === 'login') {
    return <LoginPage onBack={() => setView('portal')} onSuccess={() => setView('admin')} />;
  }

  if (view === 'admin') {
    return <AdminPage data={data} onCommit={commit} onBack={() => setView('portal')} />;
  }

  return (
    <div className="portal-shell h-screen overflow-hidden text-slate-950">
      <header className="mx-auto flex h-[92px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Kalite Yönetim Sistemi</p>
          <h1 className="mt-1 truncate text-2xl font-semibold tracking-normal text-slate-950">Kalite Portalı</h1>
        </div>
        <div className="flex shrink-0 gap-2">
          <button className="btn-secondary" onClick={() => setSuggestionOpen(true)}>
            <MessageSquarePlus size={18} />
            Öneri
          </button>
          <button className="btn-primary" onClick={() => setView('login')}>
            <Settings size={18} />
            Admin
          </button>
        </div>
      </header>

      <main className="mx-auto grid h-[calc(100vh-92px)] max-w-7xl grid-rows-[auto_1fr] gap-4 overflow-hidden px-4 pb-4 sm:px-6">
        <section className="glass-panel grid gap-3 p-3 md:grid-cols-[minmax(260px,460px)_1fr] md:items-center">
          <label className="relative block">
            <span className="sr-only">Klasör veya link ara</span>
            <Search className="pointer-events-none absolute left-3 top-3 text-slate-500" size={20} />
            <input
              className="field h-12 pl-10"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Klasör veya link ara"
            />
          </label>
          <p className="text-sm font-medium leading-6 text-slate-600">
            Klasöre tıklayınca içerik kendi kartının içinde açılır. Açılan kart diğer kartları uzatmaz.
          </p>
        </section>

        <section className="min-h-0 overflow-hidden">
          {filteredCategories.length > 0 ? (
            <div className="masonry h-full overflow-auto pr-1">
              {filteredCategories.map(function (category) {
                return (
                  <FolderCard
                    key={category.id}
                    category={category}
                    expanded={category.id === expandedCategoryId}
                    openIds={openIds}
                    setOpenIds={setOpenIds}
                    onToggle={() => toggleCategory(category)}
                  />
                );
              })}
            </div>
          ) : (
            <EmptyState title="Sonuç bulunamadı" text="Aramayı sadeleştirip tekrar deneyin." />
          )}
        </section>
      </main>

      {toast ? <Toast message={toast} onClose={() => setToast('')} /> : null}

      <SuggestionModal
        open={suggestionOpen}
        categories={data.categories}
        onClose={() => setSuggestionOpen(false)}
        onSubmit={(name, message, categoryId) => {
          const next = {
            ...data,
            suggestions: data.suggestions.concat({
              id: makeId('sug'),
              name,
              message,
              categoryId,
              createdAt: new Date().toISOString(),
              status: 'new' as const
            })
          };
          setSuggestionOpen(false);
          void commit(next);
        }}
      />
    </div>
  );
}

function FolderCard({ category, expanded, openIds, setOpenIds, onToggle }: { category: Category; expanded: boolean; openIds: string[]; setOpenIds: (ids: string[]) => void; onToggle: () => void }) {
  const [preview, setPreview] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const Icon = iconFor(category.icon);
  const folderIds = descendantFolderIds(category.docs);
  const allOpen = folderIds.length > 0 && folderIds.every(function (id) { return openIds.indexOf(id) >= 0; });

  function enter() {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(function () { setPreview(true); }, 700);
  }

  function leave() {
    window.clearTimeout(timer.current);
    setPreview(false);
  }

  function toggleAll(event: React.MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    setOpenIds(allOpen ? openIds.filter(function (id) { return folderIds.indexOf(id) < 0; }) : Array.from(new Set(openIds.concat(folderIds))));
  }

  function handleToggle() {
    setPreview(false);
    onToggle();
  }

  return (
    <article
      className={'folder-card ' + (expanded ? 'is-expanded' : '')}
      onMouseEnter={enter}
      onMouseLeave={leave}
      onFocus={enter}
      onBlur={leave}
    >
      <button className="flex min-h-[84px] w-full cursor-pointer items-center gap-3 rounded-[inherit] px-3 py-3 text-left" onClick={handleToggle} aria-expanded={expanded}>
        <span className="liquid-icon" style={{ backgroundColor: category.color }}>
          <Icon size={21} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-semibold text-slate-950">{category.title}</span>
          <span className="mt-0.5 block truncate text-sm text-slate-600">{category.description}</span>
        </span>
        <span className="rounded-full border border-white/70 bg-white/70 px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-sm">{countLinks(category.docs)} link</span>
        {expanded ? <ChevronDown className="text-slate-500" size={19} /> : <ChevronRight className="text-slate-500" size={19} />}
      </button>

      {expanded ? (
        <div className="folder-content">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">İçerik</p>
            <button className="btn-secondary min-h-9 px-3 py-1 text-xs" onClick={toggleAll}>
              {allOpen ? 'Tümünü kapat' : 'Tümünü aç'}
            </button>
          </div>
          <div className="max-h-[44vh] overflow-auto pr-1">
            <FolderTree nodes={category.docs} openIds={openIds} setOpenIds={setOpenIds} />
          </div>
        </div>
      ) : null}

      {preview && !expanded ? <HoverPreview category={category} /> : null}
    </article>
  );
}

function HoverPreview({ category }: { category: Category }) {
  const items = category.docs.slice(0, 6);

  return (
    <div className="preview-panel">
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">İçindekiler</p>
      {items.length ? (
        <div className="space-y-1.5">
          {items.map(function (item) {
            const Icon = item.kind === 'link' ? LinkIcon : iconFor(item.icon || 'folder');
            return (
              <div key={item.id} className="flex items-center gap-2 rounded-lg bg-slate-50/90 px-2 py-1.5 text-sm font-semibold text-slate-700">
                <Icon size={16} />
                <span className="truncate">{item.title}</span>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-sm text-slate-600">Boş klasör.</p>
      )}
    </div>
  );
}

function FolderTree({ nodes, openIds, setOpenIds }: { nodes: DocNode[]; openIds: string[]; setOpenIds: (ids: string[]) => void }) {
  if (nodes.length === 0) {
    return <EmptyState title="Klasör boş" text="Admin panelinden klasör veya link ekleyin." />;
  }

  return (
    <div className="space-y-1.5">
      {nodes.map(function (node) {
        return <TreeRow key={node.id} node={node} level={0} openIds={openIds} setOpenIds={setOpenIds} />;
      })}
    </div>
  );
}

function TreeRow({ node, level, openIds, setOpenIds }: { node: DocNode; level: number; openIds: string[]; setOpenIds: (ids: string[]) => void }) {
  const isFolder = node.kind !== 'link';
  const isOpen = openIds.indexOf(node.id) >= 0;
  const Icon = isFolder ? iconFor(node.icon || 'folder') : LinkIcon;

  function toggle() {
    if (isFolder) {
      setOpenIds(isOpen ? openIds.filter(function (id) { return id !== node.id; }) : openIds.concat(node.id));
    }
  }

  return (
    <div className="tree-row">
      <button className="flex min-h-10 w-full cursor-pointer items-center gap-2 px-2 py-1.5 text-left" style={{ paddingLeft: 8 + level * 14 }} onClick={toggle}>
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-white" style={{ backgroundColor: node.color || '#2563eb' }}>
          <Icon size={16} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-slate-900">{node.title}</span>
          <span className="block truncate text-xs text-slate-600">{isFolder ? countLinks(node.children) + ' link' : node.url || node.description}</span>
        </span>
        {isFolder ? (isOpen ? <ChevronDown className="text-slate-500" size={16} /> : <ChevronRight className="text-slate-500" size={16} />) : null}
        {!isFolder ? (
          <a className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-600" href={node.url || '#'} target="_blank" rel="noreferrer" aria-label="Linki aç" onClick={(event) => event.stopPropagation()}>
            <ExternalLink size={15} />
          </a>
        ) : null}
      </button>
      {isFolder && isOpen ? (
        <div className="space-y-1.5 border-t border-slate-200/70 p-1.5">
          {node.children.map(function (child) {
            return <TreeRow key={child.id} node={child} level={level + 1} openIds={openIds} setOpenIds={setOpenIds} />;
          })}
        </div>
      ) : null}
    </div>
  );
}

function LoginPage({ onBack, onSuccess }: { onBack: () => void; onSuccess: () => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  return (
    <div className="portal-shell grid h-screen place-items-center px-4">
      <form className="glass-panel w-full max-w-md p-5" onSubmit={(event) => {
        event.preventDefault();
        if (!ADMIN_PASSWORD) {
          setError('Admin parolası .env dosyasında tanımlı değil.');
        } else if (username === ADMIN_USER && password === ADMIN_PASSWORD) {
          setError('');
          onSuccess();
        } else {
          setError('Kullanıcı adı veya parola hatalı.');
        }
      }}>
        <button type="button" className="mb-5 text-sm font-semibold text-slate-600 hover:text-slate-950" onClick={onBack}>Portala dön</button>
        <h1 className="text-2xl font-semibold text-slate-950">Yönetici Girişi</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">İçerik, renk ve sembol ayarları için giriş yapın.</p>
        <div className="mt-5 space-y-4">
          <Field label="Kullanıcı adı">
            <input className="field" value={username} onChange={(event) => setUsername(event.target.value)} autoFocus />
          </Field>
          <Field label="Parola">
            <input className="field" type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
          </Field>
          {error ? <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700" role="alert">{error}</p> : null}
          <button className="btn-primary w-full" type="submit">
            <KeyRound size={18} />
            Giriş
          </button>
        </div>
      </form>
    </div>
  );
}

function AdminPage({ data, onBack, onCommit }: { data: PortalData; onBack: () => void; onCommit: (next: PortalData, previous?: PortalData) => Promise<void> }) {
  const [categoryId, setCategoryId] = useState(data.categories[0]?.id || '');
  const [categoryDraft, setCategoryDraft] = useState<Category>(data.categories[0] || { id: '', title: '', description: '', color: '#2563eb', icon: 'folder', docs: [] });
  const [nodeDraft, setNodeDraft] = useState<DocNode>(emptyNode);
  const [parentId, setParentId] = useState('');

  const category = data.categories.find(function (item) { return item.id === categoryId; }) || data.categories[0];
  const flatFolders = category ? flattenFolders(category.docs) : [];
  const flatNodes = category ? flattenNodes(category.docs) : [];

  useEffect(function () {
    if (category) {
      setCategoryDraft(category);
    }
  }, [category]);

  function resetNode(kind: 'folder' | 'link' = 'folder', nextParentId = '') {
    setNodeDraft({ ...emptyNode, kind, color: category?.color || '#2563eb', icon: kind === 'link' ? 'link' : 'folder' });
    setParentId(nextParentId);
  }

  function setNodeKind(kind: 'folder' | 'link') {
    setNodeDraft({
      ...nodeDraft,
      kind,
      description: kind === 'link' ? '' : nodeDraft.description,
      body: kind === 'link' ? '' : nodeDraft.body,
      url: kind === 'link' ? nodeDraft.url : '',
      icon: kind === 'link' ? 'link' : nodeDraft.icon === 'link' ? 'folder' : nodeDraft.icon || 'folder'
    });
  }

  function saveCategory(event: FormEvent) {
    event.preventDefault();
    const previous = data;
    const id = categoryDraft.id || makeId('cat');
    const nextCategory = { ...categoryDraft, id };
    const exists = data.categories.some(function (item) { return item.id === id; });
    const next = {
      ...data,
      categories: exists
        ? data.categories.map(function (item) { return item.id === id ? nextCategory : item; })
        : data.categories.concat(nextCategory)
    };
    setCategoryId(id);
    void onCommit(next, previous);
  }

  function saveNode(event: FormEvent) {
    event.preventDefault();
    if (!category) {
      return;
    }

    const previous = data;
    const isLink = nodeDraft.kind === 'link';
    const kind: 'folder' | 'link' = isLink ? 'link' : 'folder';
    const node: DocNode = {
      ...nodeDraft,
      id: nodeDraft.id || makeId(isLink ? 'link' : 'folder'),
      kind,
      description: isLink ? '' : nodeDraft.description,
      body: isLink ? '' : nodeDraft.body,
      url: isLink ? nodeDraft.url || '' : '',
      color: nodeDraft.color || category.color,
      icon: isLink ? 'link' : nodeDraft.icon || 'folder',
      children: isLink ? [] : nodeDraft.children || []
    };
    const exists = Boolean(findNode(category.docs, node.id));
    const docs = exists ? updateNode(category.docs, node) : upsertNode(category.docs, node, parentId || undefined);
    const next = {
      ...data,
      categories: data.categories.map(function (item) {
        return item.id === category.id ? { ...item, docs } : item;
      })
    };
    setNodeDraft({ ...emptyNode, kind, color: category.color, icon: kind === 'link' ? 'link' : 'folder' });
    setParentId('');
    void onCommit(next, previous);
  }

  function deleteNode(nodeId: string) {
    if (!category) {
      return;
    }

    const previous = data;
    const next = {
      ...data,
      categories: data.categories.map(function (item) {
        return item.id === category.id ? { ...item, docs: removeNode(item.docs, nodeId) } : item;
      })
    };
    void onCommit(next, previous);
  }

  return (
    <div className="portal-shell h-screen overflow-hidden text-slate-950">
      <header className="mx-auto flex h-[92px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Admin</p>
          <h1 className="mt-1 text-2xl font-semibold">Yönetici Paneli</h1>
        </div>
        <button className="btn-secondary" onClick={onBack}>
          <LogOut size={18} />
          Portala dön
        </button>
      </header>

      <main className="mx-auto grid h-[calc(100vh-92px)] max-w-7xl gap-4 overflow-hidden px-4 pb-4 sm:px-6 lg:grid-cols-[minmax(320px,420px)_1fr]">
        <section className="space-y-4 overflow-auto pr-1">
          <form className="glass-panel p-4" onSubmit={saveCategory}>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="font-semibold text-slate-950">Ana klasör</h2>
              <button type="button" className="btn-secondary" onClick={() => {
                setCategoryId('');
                setCategoryDraft({ id: '', title: '', description: '', color: '#2563eb', icon: 'folder', docs: [] });
              }}>
                <Plus size={18} />
                Yeni
              </button>
            </div>
            <div className="space-y-3">
              <Field label="Klasör seç">
                <select className="field" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
                  {data.categories.map(function (item) {
                    return <option key={item.id} value={item.id}>{item.title}</option>;
                  })}
                </select>
              </Field>
              <Field label="Başlık">
                <input className="field" required value={categoryDraft.title} onChange={(event) => setCategoryDraft({ ...categoryDraft, title: event.target.value })} />
              </Field>
              <Field label="Açıklama">
                <textarea className="field min-h-20" value={categoryDraft.description} onChange={(event) => setCategoryDraft({ ...categoryDraft, description: event.target.value })} />
              </Field>
              <VisualFields color={categoryDraft.color} icon={categoryDraft.icon} onColor={(color) => setCategoryDraft({ ...categoryDraft, color })} onIcon={(icon) => setCategoryDraft({ ...categoryDraft, icon })} />
              <button className="btn-primary" type="submit">
                <Save size={18} />
                Kaydet
              </button>
            </div>
          </form>

          <form className="glass-panel p-4" onSubmit={saveNode}>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="font-semibold text-slate-950">{nodeDraft.id ? 'Öğeyi düzenle' : 'Yeni öğe ekle'}</h2>
              <div className="flex gap-2">
                <button type="button" className="btn-secondary px-3" onClick={() => resetNode('folder')}>
                  <Folder size={18} />
                  Klasör
                </button>
                <button type="button" className="btn-secondary px-3" onClick={() => resetNode('link')}>
                  <LinkIcon size={18} />
                  Link
                </button>
              </div>
            </div>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className={'type-choice ' + (nodeDraft.kind !== 'link' ? 'is-active' : '')} onClick={() => setNodeKind('folder')}>
                  <Folder size={18} />
                  Klasör
                </button>
                <button type="button" className={'type-choice ' + (nodeDraft.kind === 'link' ? 'is-active' : '')} onClick={() => setNodeKind('link')}>
                  <LinkIcon size={18} />
                  Link
                </button>
              </div>
              <Field label="Nereye eklensin">
                <select className="field" value={parentId} onChange={(event) => setParentId(event.target.value)} disabled={Boolean(nodeDraft.id)}>
                  <option value="">Ana klasörün içine</option>
                  {flatFolders.map(function (item) {
                    return <option key={item.id} value={item.id}>{item.label}</option>;
                  })}
                </select>
              </Field>
              <Field label="Başlık">
                <input className="field" required value={nodeDraft.title} onChange={(event) => setNodeDraft({ ...nodeDraft, title: event.target.value })} />
              </Field>
              {nodeDraft.kind === 'link' ? (
                <Field label="Link adresi">
                  <input className="field" required type="url" value={nodeDraft.url || ''} onChange={(event) => setNodeDraft({ ...nodeDraft, url: event.target.value })} placeholder="https://..." />
                </Field>
              ) : (
                <>
                  <Field label="Kısa açıklama">
                    <input className="field" value={nodeDraft.description} onChange={(event) => setNodeDraft({ ...nodeDraft, description: event.target.value })} />
                  </Field>
                  <Field label="Not">
                    <textarea className="field min-h-20" value={nodeDraft.body} onChange={(event) => setNodeDraft({ ...nodeDraft, body: event.target.value })} />
                  </Field>
                  <VisualFields color={nodeDraft.color || '#2563eb'} icon={nodeDraft.icon || 'folder'} onColor={(color) => setNodeDraft({ ...nodeDraft, color })} onIcon={(icon) => setNodeDraft({ ...nodeDraft, icon })} />
                </>
              )}
              <button className="btn-primary" type="submit">
                <Save size={18} />
                Kaydet
              </button>
            </div>
          </form>
        </section>

        <section className="glass-panel min-h-0 overflow-hidden p-4">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold text-slate-950">Mevcut yapı</h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">Klasör ve linkler burada gerçek ağaç düzeninde görünür. Düzenlemek için satıra dokunun.</p>
            </div>
            <span className="shrink-0 rounded-full border border-slate-200 bg-white/80 px-3 py-1 text-xs font-semibold text-slate-600">{flatNodes.length} öğe</span>
          </div>
          <div className="h-[calc(100%-72px)] overflow-auto pr-1">
            {category && category.docs.length > 0 ? (
              <AdminStructureTree
                nodes={category.docs}
                selectedId={nodeDraft.id}
                onEdit={(node) => {
                  setParentId('');
                  setNodeDraft(node);
                }}
                onAddChild={(nextParentId, kind) => resetNode(kind, nextParentId)}
                onDelete={deleteNode}
              />
            ) : (
              <EmptyState title="Klasör boş" text="Sol panelden bu ana klasörün içine klasör veya link ekleyin." />
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

function AdminStructureTree({ nodes, selectedId, onEdit, onAddChild, onDelete }: { nodes: DocNode[]; selectedId: string; onEdit: (node: DocNode) => void; onAddChild: (parentId: string, kind: 'folder' | 'link') => void; onDelete: (id: string) => void }) {
  return (
    <div className="space-y-2">
      {nodes.map(function (node) {
        return <AdminStructureRow key={node.id} node={node} level={0} selectedId={selectedId} onEdit={onEdit} onAddChild={onAddChild} onDelete={onDelete} />;
      })}
    </div>
  );
}

function AdminStructureRow({ node, level, selectedId, onEdit, onAddChild, onDelete }: { node: DocNode; level: number; selectedId: string; onEdit: (node: DocNode) => void; onAddChild: (parentId: string, kind: 'folder' | 'link') => void; onDelete: (id: string) => void }) {
  const isFolder = node.kind !== 'link';
  const Icon = isFolder ? iconFor(node.icon || 'folder') : LinkIcon;

  return (
    <div className="admin-branch" style={{ marginLeft: level ? 16 : 0 }}>
      <div className={'admin-row ' + (selectedId === node.id ? 'is-selected' : '')}>
        <button type="button" className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-xl px-2 py-2 text-left focus:outline-none focus:ring-2 focus:ring-blue-600" onClick={() => onEdit(node)}>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white shadow-sm" style={{ backgroundColor: node.color || '#2563eb' }}>
            <Icon size={18} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-slate-950">{node.title || 'Başlıksız öğe'}</span>
            <span className="mt-0.5 block truncate text-xs font-medium text-slate-600">
              {isFolder ? 'Klasör · ' + countLinks(node.children) + ' link' : 'Link · ' + (node.url || node.description || 'Adres yok')}
            </span>
          </span>
        </button>
        <button type="button" className="btn-secondary min-h-10 px-3 py-1 text-xs" onClick={() => onEdit(node)}>
          Düzenle
        </button>
        {isFolder ? (
          <>
            <button type="button" className="btn-secondary min-h-10 px-3 py-1 text-xs" onClick={() => onAddChild(node.id, 'folder')}>
              <Folder size={15} />
              Klasör
            </button>
            <button type="button" className="btn-secondary min-h-10 px-3 py-1 text-xs" onClick={() => onAddChild(node.id, 'link')}>
              <LinkIcon size={15} />
              Link
            </button>
          </>
        ) : null}
        <button type="button" className="icon-button min-h-10 min-w-10 text-rose-700" aria-label="Sil" onClick={() => onDelete(node.id)}>
          <Trash2 size={17} />
        </button>
      </div>
      {isFolder && node.children.length > 0 ? (
        <div className="admin-children">
          {node.children.map(function (child) {
            return <AdminStructureRow key={child.id} node={child} level={level + 1} selectedId={selectedId} onEdit={onEdit} onAddChild={onAddChild} onDelete={onDelete} />;
          })}
        </div>
      ) : null}
    </div>
  );
}

function VisualFields({ color, icon, onColor, onIcon }: { color: string; icon: string; onColor: (color: string) => void; onIcon: (icon: string) => void }) {
  return (
    <div className="space-y-3">
      <Field label="Renk">
        <div className="grid grid-cols-9 gap-2">
          {colorOptions.map(function (item) {
            return <button key={item} type="button" className={'h-8 rounded-lg border-2 shadow-sm ' + (item === color ? 'border-slate-950' : 'border-white')} style={{ backgroundColor: item }} onClick={() => onColor(item)} aria-label={'Renk ' + item} />;
          })}
        </div>
      </Field>
      <Field label="Sembol">
        <div className="grid grid-cols-9 gap-2">
          {iconOptions.map(function (item) {
            const Icon = iconFor(item);
            return (
              <button key={item} type="button" className={'grid h-9 place-items-center rounded-lg border bg-white text-slate-700 shadow-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-600 ' + (item === icon ? 'border-slate-950' : 'border-slate-200')} onClick={() => onIcon(item)} aria-label={'Sembol ' + item}>
                <Icon size={18} />
              </button>
            );
          })}
        </div>
      </Field>
    </div>
  );
}

function SuggestionModal({ open, categories, onClose, onSubmit }: { open: boolean; categories: Category[]; onClose: () => void; onSubmit: (name: string, message: string, categoryId: string) => void }) {
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [categoryId, setCategoryId] = useState('');

  return (
    <Modal open={open} title="Öneri Bırak" onClose={onClose}>
      <form className="space-y-4" onSubmit={(event) => {
        event.preventDefault();
        if (message.trim()) {
          onSubmit(name.trim(), message.trim(), categoryId);
          setName('');
          setMessage('');
          setCategoryId('');
        }
      }}>
        <Field label="Ad Soyad">
          <input className="field" value={name} onChange={(event) => setName(event.target.value)} />
        </Field>
        <Field label="İlgili klasör">
          <select className="field" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
            <option value="">Seçilmedi</option>
            {categories.map(function (category) {
              return <option key={category.id} value={category.id}>{category.title}</option>;
            })}
          </select>
        </Field>
        <Field label="Öneri">
          <textarea className="field min-h-32" required value={message} onChange={(event) => setMessage(event.target.value)} />
        </Field>
        <button className="btn-primary w-full" type="submit">
          <Save size={18} />
          Gönder
        </button>
      </form>
    </Modal>
  );
}

function LoadingScreen() {
  return (
    <div className="portal-shell grid min-h-screen place-items-center">
      <div className="glass-panel px-8 py-7 text-center">
        <Loader2 className="mx-auto animate-spin text-blue-700" size={34} />
        <p className="mt-4 text-sm font-semibold text-slate-700">Yükleniyor...</p>
      </div>
    </div>
  );
}

function Modal({ open, title, children, onClose, wide }: { open: boolean; title: string; children: React.ReactNode; onClose: () => void; wide?: boolean }) {
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(function () {
    if (open) {
      window.setTimeout(function () { closeButton.current?.focus(); }, 30);
    }
  }, [open]);

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 px-4 py-6 animate-fade-in" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className={(wide ? 'max-w-6xl' : 'max-w-lg') + ' max-h-[90vh] w-full overflow-auto rounded-2xl bg-white shadow-2xl'}>
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <h2 id="modal-title" className="text-xl font-semibold text-slate-950">{title}</h2>
          <button ref={closeButton} className="icon-button" onClick={onClose} aria-label="Kapat">
            <X size={20} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>
      {children}
    </label>
  );
}

function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="glass-panel p-8 text-center">
      <p className="font-semibold text-slate-800">{title}</p>
      <p className="mt-2 text-sm text-slate-600">{text}</p>
    </div>
  );
}

function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  useEffect(function () {
    const timer = window.setTimeout(onClose, 2400);
    return function () { window.clearTimeout(timer); };
  }, [onClose]);

  return <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white shadow-lg">{message}</div>;
}

function flattenFolders(nodes: DocNode[], prefix = ''): Array<{ id: string; label: string }> {
  return nodes.reduce<Array<{ id: string; label: string }>>(function (items, node) {
    if (node.kind === 'link') {
      return items;
    }

    const label = prefix + node.title;
    return items.concat({ id: node.id, label }, flattenFolders(node.children, prefix + ' / '));
  }, []);
}

function flattenNodes(nodes: DocNode[], prefix = ''): Array<{ id: string; label: string }> {
  return nodes.reduce<Array<{ id: string; label: string }>>(function (items, node) {
    const label = prefix + (node.kind === 'link' ? 'Link: ' : 'Klasör: ') + node.title;
    return items.concat({ id: node.id, label }, flattenNodes(node.children, prefix + ' / '));
  }, []);
}

function iconFor(name: string) {
  const icons: Record<string, typeof Folder> = {
    folder: FolderOpen,
    archive: Archive,
    library: Library,
    shield: ShieldCheck,
    check: ClipboardCheck,
    clipboard: ClipboardCheck,
    layers: Layers,
    file: FileText,
    link: LinkIcon
  };

  return icons[name] || Folder;
}
