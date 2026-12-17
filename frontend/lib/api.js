// One single door from the whole frontend to the API.
// To change the API address, change it only here (or in .env.local); no other file needs to change.
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// path:   the last part of the address, for example "/api/categories"
// method: GET, POST, PUT, PATCH, DELETE (GET if you write nothing)
// body:   the data to send (an object), for example { name: "Cables" }
export async function api(path, { method = "GET", body } = {}) {
    const headers = {
        // CSRF protection: the backend asks for this header on every POST, PUT, PATCH and DELETE
        "X-Requested-With": "XMLHttpRequest",
    };
    if (body) {
        headers["Content-Type"] = "application/json";
    }

    const res = await fetch(`${API_URL}${path}`, {
        method,
        credentials: "include", // send the login cookie along
        headers,
        body: body ? JSON.stringify(body) : undefined,
    });

    let result;
    try {
        result = await res.json();
    } catch {
        result = { success: false, message: "The server's answer could not be read" };
    }

    // Return success, data and message together with the status (200, 401, 422...)
    return { ...result, status: res.status };
}