//Local storage of the user settings and of the toolbar visibility.
//The settings of an anonymous user live only here, a logged in user has them on the server.

const USER_SETTINGS_KEY = 'yutovo-user-settings'
const TOOLBAR_VISIBILITY_KEY = 'yutovo-toolbar-visibility'

export const default_toolbars: Record<string, boolean> =
{
    standard: true,
    format: true,
    algebra: true,
    functions: true,
    greek: true,
    currency: true,
    graphs: true,
    matrix: true,
    logical: true,
    calculus: true
}

function readStorage(key: string): unknown
{
    try
    {
        return JSON.parse(window.localStorage.getItem(key) || 'null')
    }
    catch
    {
        // storage unavailable or corrupted - keep defaults
        return null
    }
}

function writeStorage(key: string, value: unknown)
{
    try
    {
        window.localStorage.setItem(key, JSON.stringify(value))
    }
    catch
    {
        // storage unavailable - keep the state for the current page only
    }
}

export function loadStoredSettings(): Record<string, unknown> | null
{
    const saved = readStorage(USER_SETTINGS_KEY)
    //only a plain object is a settings storage
    if (saved == null || typeof saved !== 'object' || Array.isArray(saved))
        return null
    return saved
}

export function storeSettings(settings: Record<string, unknown>)
{
    if (settings != null && typeof settings === 'object' && !Array.isArray(settings))
        writeStorage(USER_SETTINGS_KEY, settings)
}

export function loadToolbarVisibility(): Record<string, boolean>
{
    const toolbars = { ...default_toolbars }
    const saved = readStorage(TOOLBAR_VISIBILITY_KEY)
    //only the hidden panels are stored, an unknown or missing value means the default one
    if (saved != null && typeof saved === 'object')
    {
        for (const name of Object.keys(toolbars))
        {
            if (saved[name] === false)
                toolbars[name] = false
        }
    }
    return toolbars
}

export function storeToolbarVisibility(toolbars: Record<string, boolean>)
{
    writeStorage(TOOLBAR_VISIBILITY_KEY, toolbars)
}
