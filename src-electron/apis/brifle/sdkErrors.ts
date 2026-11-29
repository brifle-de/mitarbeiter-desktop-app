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
 * Requests with `responseType: 'arraybuffer'` (paper-mail preview) get the JSON error body
 * of the server as a Buffer, so errorAxios reads `code`/`message` as undefined. Decode it
 * before the SDK's catch runs. The SDK uses this same axios instance (deduped, externalised).
 */
export function decodeBinaryErrorBodies() {
    if (installed) return
    installed = true
    axios.interceptors.response.use(undefined, (error: unknown) => {
        const response = (error as { response?: { data?: unknown } }).response
        const data = response?.data
        if (response && (Buffer.isBuffer(data) || data instanceof ArrayBuffer)) {
            const text = Buffer.from(data).toString('utf8')
            try {
                response.data = JSON.parse(text)
            } catch {
                response.data = { message: text.slice(0, 500) }
            }
        }
        return Promise.reject(error instanceof Error ? error : new Error(String(error)))
    })
}
