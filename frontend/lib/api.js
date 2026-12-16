// Poore frontend ka "ek hi darwaza" API tak.
// Address badalna ho to sirf yahan (ya .env.local mein) badlein, baqi files ko haath nahi lagana.
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// path: address ka aakhri hissa, jaise "/api/categories"
// method: GET, POST, PUT, PATCH, DELETE (kuch na likhein to GET)
// body: bhejne wala data (object), jaise { name: "Cables" }
export async function api(path, { method = "GET", body } = {}) {
    const headers = {
        // CSRF protection: backend har POST/PUT/PATCH/DELETE par ye header mangta hai
        "X-Requested-With": "XMLHttpRequest",
    };
    if (body) {
        headers["Content-Type"] = "application/json";
    }

    const res = await fetch(`${API_URL}${path}`, {
        method,
        credentials: "include", // login ki cookie saath bhejo
        headers,
        body: body ? JSON.stringify(body) : undefined,
    });

    let result;
    try {
        result = await res.json();
    } catch {
        result = { success: false, message: "Server ka jawab samajh nahi aaya" };
    }

    // success, data, message ke saath status (200, 401, 422...) bhi wapas do
    return { ...result, status: res.status };
}