import { describe, expect, it } from 'vitest';
import { api, ApiError, setAccessToken } from '../lib/api';
import { mockApi, testUser } from '../test/utils';

describe('api client', () => {
  it('sends the bearer token and parses JSON', async () => {
    const { fetchMock } = mockApi({ 'GET /cycles': () => ({ body: { cycles: [] } }) });
    setAccessToken('abc');
    await expect(api.get('/cycles')).resolves.toEqual({ cycles: [] });
    const headers = fetchMock.mock.calls[0]![1]!.headers as Headers;
    expect(headers.get('Authorization')).toBe('Bearer abc');
  });

  it('refreshes the session once on 401 and retries the request', async () => {
    let first = true;
    const { calls } = mockApi({
      'GET /feedback': () => {
        if (first) {
          first = false;
          return { status: 401, body: { error: { code: 'TOKEN_INVALID' } } };
        }
        return { body: { feedback: [] } };
      },
      'POST /auth/refresh': () => ({ body: { accessToken: 'new', user: testUser() } }),
    });
    setAccessToken('expired');
    await expect(api.get('/feedback')).resolves.toEqual({ feedback: [] });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual(['GET /feedback', 'POST /auth/refresh', 'GET /feedback']);
  });

  it('throws ApiError with the server code', async () => {
    mockApi({ 'POST /auth/login': () => ({ status: 401, body: { error: { code: 'INVALID_CREDENTIALS' } } }) });
    await expect(api.post('/auth/login', {})).rejects.toMatchObject(new ApiError(401, 'INVALID_CREDENTIALS'));
  });
});
