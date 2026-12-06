import axios from "axios";
import { ZodError } from "zod";
import { ApiErrorSchema, type ApiErrorType } from "../schemas/common.schema";

function extractApiError(e: unknown): ApiErrorType {
    // If server return error
    if (axios.isAxiosError(e)) {
        // If the client does not have an internet connection,
        // the request may have timed out, or the server might be down.
        if (!e.response) {
            return {
                message:
                    "Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối.",
            };
        }

        // If the server returns an error as JSON
        // -> Use zod to check the error structure
        const parsed = ApiErrorSchema.safeParse(e.response.data);
        if (parsed.success) {
            return {
                message: parsed.data.message,
                errors: parsed.data.errors,
            };
        }

        // If the server returns an error with an invalid structure
        return {
            message: `Lỗi máy chủ (${e.response.status}).`,
        };
    }

    // If zod fails to successfully parse the data
    if (e instanceof ZodError) {
        console.error("Zod xác minh dữ liệu không thành công: ", e.issues);
        return {
            message: "Dữ liệu trả về từ máy chủ không đúng định dạng",
        };
    }
    // If the server returns other errors
    if (e instanceof Error) {
        return { message: e.message };
    }

    // Fallback
    return { message: "Đã xảy ra lỗi không xác định!" };
}

export default extractApiError;
