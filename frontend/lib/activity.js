// Log ki action ko insani zuban mein badalta hai: "product.create" -> "Created product #5"
export function describeAction(action, entityType, entityId) {
    const target = entityId ? `${entityType} #${entityId}` : entityType;

    const known = {
        "auth.login": "Signed in",
        "auth.logout": "Signed out",
        "profile.update": "Updated own profile",
        "profile.password_change": "Changed own password",
        "settings.update": "Updated settings",
        "user.status_disabled": `Disabled ${target}`,
        "user.status_active": `Enabled ${target}`,
    };
    if (known[action]) return known[action];

    const [entity, verb] = action.split(".");
    if (verb && verb.startsWith("status_")) {
        return `Marked ${target} as ${verb.replace("status_", "")}`;
    }
    const verbs = { create: "Created", update: "Updated", delete: "Deleted" };
    return `${verbs[verb] || verb} ${target}`;
}

export function timeAgo(dateText) {
    const minutes = Math.floor((Date.now() - new Date(dateText.replace(" ", "T")).getTime()) / 60000);
    if (minutes < 60) return `${Math.max(minutes, 1)}m ago`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
    return `${Math.floor(minutes / 1440)}d ago`;
}