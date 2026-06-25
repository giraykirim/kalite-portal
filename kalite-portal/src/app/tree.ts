import { Category, DocNode } from './types';

export function makeId(prefix: string): string {
  return prefix + '-' + Math.random().toString(36).slice(2, 9);
}

export function countDocs(nodes: DocNode[]): number {
  return nodes.reduce(function (total, node) {
    return total + 1 + countDocs(node.children);
  }, 0);
}

export function countLinks(nodes: DocNode[]): number {
  return nodes.reduce(function (total, node) {
    return total + (node.kind === 'link' ? 1 : 0) + countLinks(node.children);
  }, 0);
}

export function descendantFolderIds(nodes: DocNode[]): string[] {
  return nodes.reduce<string[]>(function (ids, node) {
    if (node.kind !== 'link') {
      ids.push(node.id);
    }

    return ids.concat(descendantFolderIds(node.children));
  }, []);
}

export function upsertNode(nodes: DocNode[], node: DocNode, parentId?: string): DocNode[] {
  if (!parentId) {
    return nodes.some(function (item) { return item.id === node.id; })
      ? nodes.map(function (item) { return item.id === node.id ? node : item; })
      : nodes.concat(node);
  }

  return nodes.map(function (item) {
    if (item.id === parentId) {
      return { ...item, children: item.children.concat(node) };
    }

    return { ...item, children: upsertNode(item.children, node, parentId) };
  });
}

export function removeNode(nodes: DocNode[], nodeId: string): DocNode[] {
  return nodes
    .filter(function (item) { return item.id !== nodeId; })
    .map(function (item) { return { ...item, children: removeNode(item.children, nodeId) }; });
}

export function updateNode(nodes: DocNode[], node: DocNode): DocNode[] {
  return nodes.map(function (item) {
    if (item.id === node.id) {
      return node;
    }

    return { ...item, children: updateNode(item.children, node) };
  });
}

export function findNode(nodes: DocNode[], nodeId: string): DocNode | undefined {
  for (const node of nodes) {
    if (node.id === nodeId) {
      return node;
    }

    const child = findNode(node.children, nodeId);
    if (child) {
      return child;
    }
  }

  return undefined;
}

export function filterCategories(categories: Category[], query: string): Category[] {
  const normalized = query.trim().toLocaleLowerCase('tr-TR');
  if (!normalized) {
    return categories;
  }

  return categories
    .map(function (category) {
      const categoryMatch = matchText(category.title, category.description, normalized);
      const docs = filterNodes(category.docs, normalized);
      return categoryMatch ? category : { ...category, docs };
    })
    .filter(function (category) {
      return matchText(category.title, category.description, normalized) || category.docs.length > 0;
    });
}

export function collectMatchingNodeIds(nodes: DocNode[], query: string): string[] {
  const normalized = query.trim().toLocaleLowerCase('tr-TR');
  if (!normalized) {
    return [];
  }

  return nodes.reduce<string[]>(function (ids, node) {
    const childIds = collectMatchingNodeIds(node.children, query);
    if (matchText(node.title, node.description, normalized) || childIds.length > 0) {
      ids.push(node.id);
    }

    return ids.concat(childIds);
  }, []);
}

function filterNodes(nodes: DocNode[], normalizedQuery: string): DocNode[] {
  return nodes
    .map(function (node) {
      const children = filterNodes(node.children, normalizedQuery);
      return { ...node, children };
    })
    .filter(function (node) {
      return matchText(node.title, node.description, normalizedQuery) || node.children.length > 0;
    });
}

function matchText(title: string, description: string, normalizedQuery: string): boolean {
  return (title + ' ' + description).toLocaleLowerCase('tr-TR').indexOf(normalizedQuery) >= 0;
}
