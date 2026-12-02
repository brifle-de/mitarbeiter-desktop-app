import axios from 'axios'
import { ApiResponse } from '@brifle/brifle-sdk'

/**
 * SDK 0.3.x resolves failed requests with ApiResponse.errorAxios(error) instead of rejecting.
 * A route that maps `res.data` must hand such an error on, otherwise it turns into a
 * "success" without data and the UI only sees `error: undefined`.
 */
export function passError<T>(res: ApiResponse<unknown>): ApiResponse<T> | null {
    if (!res.isError) return null
    return ApiResponse.error<T>(res.error ?? { code: 50000, message: 'Unknown error', status: 500 })
}

let installed = false

/**
 * The SDK's errorAxios reads `response.data.code`/`.message`. Make sure data is an object:
 * decode Buffers (JSON or text), and replace empty or text bodies (proxy 404/502 pages),
 * on which errorAxios would throw a TypeError instead of returning an error.
 */
export function normalizeErrorBody(data: unknown, status?: number, statusText?: string): unknown {
    let body = data
    if (Buffer.isBuffer(body) || body instanceof ArrayBuffer) {
        const text = Buffer.from(body).toString('utf8')
        try { body = JSON.parse(text) } catch { body = text }
    }
    if (body !== null && typeof body === 'object') return body
    const text = typeof body === 'string' ? body.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300) : ''
    return { message: text || statusText || `HTTP ${status ?? '?'}` }
}

/**
 * Requests with `responseType: 'arraybuffer'` (paper-mail preview) get the JSON error body
 * of the server as a Buffer, so errorAxios reads `code`/`message` as undefined. Decode it
 * before the SDK's catch runs. The SDK uses this same axios instance (deduped, externalised).
 */
export function decodeBinaryErrorBodies() {
    if (installed) return
    installed = true
    axios.interceptors.response.use(undefined, (error: unknown) => {
        const response = (error as { response?: { data?: unknown, status?: number, statusText?: string } }).response
        if (response) response.data = normalizeErrorBody(response.data, response.status, response.statusText)
        return Promise.reject(error instanceof Error ? error : new Error(String(error)))
    })
}
