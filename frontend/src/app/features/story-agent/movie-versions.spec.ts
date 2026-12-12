import {
  LOCAL_VERSIONS_KEY, ScriptVersion, addLocalVersion, isMovieId, mergeVersions, moviesFrom, newMovieId, readLocalVersions,
  titleOfScript, writeLocalVersions, filterVersions, withoutVersion, withoutMovie, withChange, withMovieTitle,
} from './movie-versions';

const v = (id: string, at: string, kind: 'draft' | 'saved' = 'draft', script = id, movieId = 'm-1', where: 'browser' | 'account' = 'browser'): ScriptVersion =>
  ({ id, movieId, title: `T ${id}`, kind, label: kind === 'saved' ? 'kept' : '', at, chars: script.length, script, where });

describe('movie script versions', () => {
  it('reads the title line and makes valid movie ids', () => {
    expect(titleOfScript('# note\n[TITLE]: लड्डू भाई\n[CAST]: A')).toBe('लड्डू भाई');
    expect(titleOfScript('[CAST]: A')).toBeNull();
    const id = newMovieId(() => 0.5);
    expect(id).toBe('m-iiiiiiiiii');
    expect(isMovieId(id)).toBe(true);
    expect(isMovieId('Bad Id')).toBe(false);
  });

  it('does not keep a draft that changes nothing, and keeps a changed one first', () => {
    const list = [v('a', '2026-12-12T10:00:00Z')];
    expect(addLocalVersion(list, v('b', '2026-12-12T10:01:00Z', 'draft', 'a'))).toHaveLength(1);
    const next = addLocalVersion(list, v('c', '2026-12-12T10:02:00Z', 'draft', 'changed'));
    expect(next.map((x) => x.id)).toEqual(['c', 'a']);
  });

  it('drops only the oldest drafts of that movie, never saved versions or other movies', () => {
    let list: ScriptVersion[] = [v('saved', '2026-12-12T09:00:00Z', 'saved'), v('other', '2026-12-12T09:00:00Z', 'draft', 'o', 'm-2')];
    for (let i = 0; i < 5; i++) list = addLocalVersion(list, v(`d${i}`, `2026-12-12T10:0${i}:00Z`), 3);
    expect(list.filter((x) => x.movieId === 'm-1' && x.kind === 'draft').map((x) => x.id)).toEqual(['d4', 'd3', 'd2']);
    expect(list.some((x) => x.id === 'saved')).toBe(true);
    expect(list.some((x) => x.id === 'other')).toBe(true);
  });

  it('merges browser and account versions of one movie, newest first, and lists movies', () => {
    const local = [v('l1', '2026-12-12T10:05:00Z'), v('x', '2026-12-12T11:00:00Z', 'draft', 'x', 'm-2')];
    const account = [v('a1', '2026-12-12T10:10:00Z', 'saved', 'a1', 'm-1', 'account')];
    expect(mergeVersions(local, account, 'm-1').map((x) => x.id)).toEqual(['a1', 'l1']);
    const movies = moviesFrom(local, [{ movieId: 'm-1', title: 'On account', updatedAt: '2026-12-12T10:10:00Z', versions: 1, saved: 1 }]);
    expect(movies.map((m) => m.movieId)).toEqual(['m-2', 'm-1']);
    expect(movies[1]).toMatchObject({ title: 'On account', versions: 2, saved: 1 });
    // A browser version already on the account is not counted again.
    const synced = moviesFrom([{ ...local[0], synced: true }], [{ movieId: 'm-1', title: 'On account', updatedAt: '2026-12-12T10:10:00Z', versions: 1, saved: 1 }]);
    expect(synced[0].versions).toBe(1);
  });

  it('shows a browser version kept on the account only once', () => {
    const local = [{ ...v('l1', '2026-12-12T10:05:00Z'), synced: true }, v('l2', '2026-12-12T10:06:00Z')];
    const account = [v('a1', '2026-12-12T10:05:01Z', 'draft', 'l1', 'm-1', 'account')];
    expect(mergeVersions(local, account, 'm-1').map((x) => x.id)).toEqual(['l2', 'a1']);
    // Signed out (no account list): the browser's copy is shown.
    expect(mergeVersions(local, [], 'm-1').map((x) => x.id)).toEqual(['l2', 'l1']);
  });

  it('reads back only well-formed versions from the browser', () => {
    const good = v('a', '2026-12-12T10:00:00Z');
    const store = { getItem: () => JSON.stringify([good, { id: 'bad' }, { ...good, movieId: '../x' }]) };
    expect(readLocalVersions(store).map((x) => x.id)).toEqual(['a']);
    expect(readLocalVersions({ getItem: () => '{not json' })).toEqual([]);
  });

  it('frees space by dropping the oldest drafts when the browser is full', () => {
    const list = [v('s', '2026-12-12T08:00:00Z', 'saved'), v('d1', '2026-12-12T09:00:00Z'), v('d2', '2026-12-12T10:00:00Z')];
    let calls = 0;
    const store = {
      setItem: (key: string, value: string) => {
        expect(key).toBe(LOCAL_VERSIONS_KEY);
        if (calls++ === 0) throw new Error('QuotaExceededError');
        expect(JSON.parse(value).map((x: ScriptVersion) => x.id)).toEqual(['d2', 's']);
      },
    };
    expect(writeLocalVersions(list, store).map((x) => x.id)).toEqual(['d2', 's']);
  });

  it('filters by kind and search, and edits or removes browser versions', () => {
    const list = [v('a', '2026-12-12T10:00:00Z'), v('b', '2026-12-12T11:00:00Z', 'saved'), v('c', '2026-12-12T12:00:00Z', 'draft', 'c', 'm-2')];
    expect(filterVersions(list, 'saved', '').map((x) => x.id)).toEqual(['b']);
    expect(filterVersions(list, 'all', 'T C').map((x) => x.id)).toEqual(['c']);
    expect(filterVersions(list, 'draft', 'kept')).toEqual([]);
    expect(withoutVersion(list, 'a').map((x) => x.id)).toEqual(['b', 'c']);
    expect(withoutMovie(list, 'm-1').map((x) => x.id)).toEqual(['c']);
    const kept = withChange(list, 'a', 'saved', '  ');
    expect(kept[0]).toMatchObject({ kind: 'saved', label: 'Saved version' });
    expect(withChange(list, 'b', 'draft', 'x')[1]).toMatchObject({ kind: 'draft', label: '' });
    expect(withMovieTitle(list, 'm-1', 'Pushpa 3D').map((x) => x.title)).toEqual(['Pushpa 3D', 'Pushpa 3D', 'T c']);
    expect(withMovieTitle(list, 'm-1', '  ').map((x) => x.title)).toEqual(['T a', 'T b', 'T c']);
  });
});
