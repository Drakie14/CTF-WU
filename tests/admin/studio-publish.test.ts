import { expect, it, vi } from 'vitest';
import { publishArticle, type StudioApi } from '../../src/lib/studio-publish';
const change = {
  path: 'src/content/posts/Dreamhack/a/index.md',
  source: 'body',
  expectedSha: 'old',
  branch: 'main',
  message: 'content: sửa bài',
  blobs: [],
};
it('dừng trước khi ghi nếu bài trên remote đã đổi', async () => {
  const api = vi
    .fn()
    .mockResolvedValueOnce({ object: { sha: 'head' } })
    .mockResolvedValueOnce({ sha: 'new' });
  await expect(publishArticle(api as StudioApi, change)).rejects.toThrow('đã đổi');
  expect(api).toHaveBeenCalledTimes(2);
});
it('chặn bài mới trùng đường dẫn dù danh sách Studio đã cũ', async () => {
  const api = vi
    .fn()
    .mockResolvedValueOnce({ object: { sha: 'head' } })
    .mockResolvedValueOnce({ sha: 'exists' });
  await expect(publishArticle(api as StudioApi, { ...change, expectedSha: undefined })).rejects.toThrow(
    'đã tồn tại',
  );
  expect(api).toHaveBeenCalledTimes(2);
});
it('commit dùng head vừa đọc, chứa nguyên source và không force-push', async () => {
  const api = vi
    .fn()
    .mockResolvedValueOnce({ object: { sha: 'head' } })
    .mockResolvedValueOnce({ sha: 'old' })
    .mockResolvedValueOnce({ tree: { sha: 'base' } })
    .mockResolvedValueOnce({ sha: 'tree' })
    .mockResolvedValueOnce({ sha: 'commit', html_url: 'https://example.com' })
    .mockResolvedValue({});
  await publishArticle(api as StudioApi, change);
  expect(JSON.parse(api.mock.calls[3][1].body).tree[0].content).toBe('body');
  expect(JSON.parse(api.mock.calls[4][1].body).parents).toEqual(['head']);
  expect(JSON.parse(api.mock.calls[5][1].body)).toEqual({ sha: 'commit', force: false });
});
it('đổi tiêu đề thì dời bài và ảnh sang folder mới trong cùng commit', async () => {
  const api = vi
    .fn()
    .mockResolvedValueOnce({ object: { sha: 'head' } })
    .mockResolvedValueOnce({ sha: 'old' })
    .mockRejectedValueOnce(new Error('GitHub 404: Not Found'))
    .mockResolvedValueOnce({ tree: { sha: 'base' } })
    .mockResolvedValueOnce({ sha: 'tree' })
    .mockResolvedValueOnce({ sha: 'commit', html_url: 'https://example.com' })
    .mockResolvedValue({});
  await publishArticle(api as StudioApi, {
    ...change,
    path: 'src/content/posts/Dreamhack/b/index.md',
    previousPath: change.path,
    moves: [
      { path: 'src/content/posts/Dreamhack/a/1.png', sha: null },
      { path: 'src/content/posts/Dreamhack/b/1.png', sha: 'img' },
    ],
  });
  expect(api.mock.calls[1][0]).toContain('/a/index.md');
  expect(api.mock.calls[2][0]).toContain('/b/index.md');
  const tree = JSON.parse(api.mock.calls[4][1].body).tree;
  expect(tree).toEqual([
    { path: change.path, mode: '100644', type: 'blob', sha: null },
    { path: 'src/content/posts/Dreamhack/a/1.png', mode: '100644', type: 'blob', sha: null },
    { path: 'src/content/posts/Dreamhack/b/1.png', mode: '100644', type: 'blob', sha: 'img' },
    { path: 'src/content/posts/Dreamhack/b/index.md', mode: '100644', type: 'blob', content: 'body' },
  ]);
});
it('chặn đổi tên khi folder đích đã có bài', async () => {
  const api = vi
    .fn()
    .mockResolvedValueOnce({ object: { sha: 'head' } })
    .mockResolvedValueOnce({ sha: 'old' })
    .mockResolvedValueOnce({ sha: 'other' });
  await expect(
    publishArticle(api as StudioApi, {
      ...change,
      path: 'src/content/posts/Dreamhack/b/index.md',
      previousPath: change.path,
    }),
  ).rejects.toThrow('đã tồn tại');
});
