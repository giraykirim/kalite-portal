import assert from 'node:assert/strict';
import { countDocs, filterCategories, findNode, removeNode, updateNode, upsertNode } from '../src/app/tree';
import { Category, DocNode } from '../src/app/types';

const root: DocNode = {
  id: 'root',
  kind: 'folder',
  title: 'Prosedurler',
  description: 'Kalite prosedurleri',
  body: '',
  color: '#2563eb',
  icon: 'folder',
  children: []
};

const child: DocNode = {
  id: 'child',
  kind: 'link',
  title: 'Revizyon',
  description: 'Revizyon kontrolu',
  body: '',
  url: 'https://sharepoint.com',
  color: '#2563eb',
  icon: 'link',
  children: []
};

const withChild = upsertNode([root], child, 'root');
assert.equal(countDocs(withChild), 2);
assert.equal(findNode(withChild, 'child')?.title, 'Revizyon');

const edited = updateNode(withChild, { ...child, title: 'Revizyon Kontrol' });
assert.equal(findNode(edited, 'child')?.title, 'Revizyon Kontrol');

const removed = removeNode(edited, 'child');
assert.equal(countDocs(removed), 1);

const categories: Category[] = [{
  id: 'cat',
  title: 'Denetimler',
  description: 'Ic denetim',
  color: '#0f766e',
  icon: 'folder',
  docs: withChild
}];

assert.equal(filterCategories(categories, 'revizyon')[0].docs[0].children[0].id, 'child');
console.log('self-check passed');
