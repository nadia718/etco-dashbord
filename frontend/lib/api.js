// Poore frontend ka "ek hi darwaza" API tak.
// Address badalna ho to sirf yahan (ya .env.local mein) badlein, baqi files ko haath nahi lagana.
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// path: address ka aakhri hissa, jaise "/api/categories"
// method: GET, POST, PUT, DELETE (kuch na likhein to GET)
// body: bhejne wala data (object), jaise { name: "Cables" }
export async function api(path, { method = "GET", body } = {}) {
    const res = await fetch(`${API_URL}${path}`, {
        method,
        credentials: "include", // login ki cookie saath bhejo
        headers: body ? { "Content-Type": "application/json" } : undefined,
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