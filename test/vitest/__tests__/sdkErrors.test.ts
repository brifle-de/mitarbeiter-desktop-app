// @vitest-environment node
import { describe, expect, it } from 'vitest';
import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { ApiResponse } from '@brifle/brifle-sdk';
import { decodeBinaryErrorBodies, passError } from '../../../src-electron/apis/brifle/sdkErrors';

// a request that fails the way the paper-mail preview does: JSON error body, but responseType arraybuffer
const failWith = (body: string) => async (config: InternalAxiosRequestConfig) => {
  const response = { status: 422, statusText: 'Unprocessable', headers: {}, config, data: Buffer.from(body) };
  throw new AxiosError('Request failed with status code 422', 'ERR_BAD_REQUEST', config, null, response);
};

describe('SDK error handling', () => {
  decodeBinaryErrorBodies();

  it('decodes a JSON error body that arrived as a Buffer, so errorAxios keeps code and message', async () => {
    const res = await axios
      .post('http://localhost/preview', {}, { responseType: 'arraybuffer', adapter: failWith('{"code":42200,"message":"cover_letter.name is required"}') })
      .then((r) => ApiResponse.success(r.data))
      .catch((e: AxiosError) => ApiResponse.errorAxios(e));
    expect(res.isError).toBe(true);
    expect(res.error).toEqual({ code: 42200, message: 'cover_letter.name is required', status: 422 });
  });

  it('keeps a body that is not JSON as the message', async () => {
    const res = await axios
      .post('http://localhost/preview', {}, { responseType: 'arraybuffer', adapter: failWith('Bad Gateway') })
      .then((r) => ApiResponse.success(r.data))
      .catch((e: AxiosError) => ApiResponse.errorAxios(e));
    expect(res.error?.message).toBe('Bad Gateway');
    expect(res.error?.status).toBe(422);
  });

  it('turns an empty or HTML error body into a message, so errorAxios does not throw (endless login retries)', async () => {
    for (const [body, expected] of [['', 'Unprocessable'], ['<html><body><h1>404 Not Found</h1></body></html>', '404 Not Found']] as const) {
      const res = await axios
        .post('http://localhost/login', {}, { adapter: failWith(body) })
        .then((r) => ApiResponse.success(r.data))
        .catch((e: AxiosError) => ApiResponse.errorAxios(e));
      expect(res.isError).toBe(true);
      expect(res.error?.message).toBe(expected);
    }
  });

  it('passError hands an SDK error on and lets a success through', () => {
    const failed = passError<string>(ApiResponse.error({ code: 40401, message: 'not found', status: 404 }));
    expect(failed?.isError).toBe(true);
    expect(failed?.error?.code).toBe(40401);
    expect(passError<string>(ApiResponse.success('ok'))).toBeNull();
  });
});
