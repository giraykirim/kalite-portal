export type DocNode = {
  id: string;
  kind?: 'folder' | 'link';
  title: string;
  description: string;
  body: string;
  url?: string;
  color?: string;
  icon?: string;
  children: DocNode[];
};

export type Category = {
  id: string;
  title: string;
  description: string;
  color: string;
  icon: string;
  docs: DocNode[];
};

export type Suggestion = {
  id: string;
  name: string;
  message: string;
  categoryId: string;
  createdAt: string;
  status: 'new' | 'reviewed';
};

export type PortalData = {
  categories: Category[];
  suggestions: Suggestion[];
};
