//The user (application) settings of the settings dialog.

//The toolbars of the interface, the names are the keys of the store toolbars and of the local storage
export const toolbars =
[
    { name: 'standard', label: 'Standard' },
    { name: 'format', label: 'Format' },
    { name: 'algebra', label: 'Algebraic functions' },
    { name: 'functions', label: 'Math functions' },
    { name: 'greek', label: 'Greek letters' },
    { name: 'currency', label: 'Currencies' },
    { name: 'graphs', label: 'Graphs' },
    { name: 'matrix', label: 'Matrices' },
    { name: 'logical', label: 'Logical operations' },
    { name: 'calculus', label: 'Calculus' }
]

//The interface languages, the values are the store languages
export const languages =
[
    { value: 'en', label: 'English' },
    { value: 'ru', label: 'Русский' },
    { value: 'es', label: 'Español' },
    { value: 'pt_BR', label: 'Português brasileiro' },
    { value: 'de', label: 'Deutsch' },
    { value: 'fr', label: 'Français' },
    { value: 'it', label: 'Italiano' },
    { value: 'nl', label: 'Nederlands' }
]

//The log levels, the values are the LogLevel values of the editor
export const log_levels =
[
    { value: 0, label: 'Trace' },
    { value: 1, label: 'Debug' },
    { value: 2, label: 'Info' },
    { value: 3, label: 'Warning' },
    { value: 4, label: 'Error' },
    { value: 5, label: 'Critical' },
    { value: 6, label: 'Off' }
]

//The ways to follow a link, the values are the ones of the config "click_link"
export const click_link_variants =
[
    { value: 0, label: 'Click' },
    { value: 1, label: 'Ctrl+Click' }
]

//The options of the result selects, the labels are the keys of the translations, the values are the values of the calculator enums
export const angle_measures =
[
    { value: 0, label: 'Radian' },
    { value: 1, label: 'Degree' },
    { value: 2, label: 'Grad' }
]

export const integer_notations =
[
    { value: 0, label: 'Binary' },
    { value: 1, label: 'Octal' },
    { value: 2, label: 'Decimal' },
    { value: 3, label: 'Hexadecimal' }
]

export const fraction_forms =
[
    { value: 0, label: 'Proper' },
    { value: 1, label: 'Improper' }
]

export const complex_forms =
[
    { value: 0, label: 'Arithmetic' },
    { value: 1, label: 'Trigonometric' },
    { value: 2, label: 'Exponential' }
]

//The colors of the formula, the labels are the keys of the translations, the keys are the keys of the settings
export const colors =
[
    { key: 'page_color', label: 'Page' },
    { key: 'page_border_color', label: 'Page frame' },
    { key: 'code_block_border_color', label: 'Calculation block frame' },
    { key: 'numbers_color', label: 'Numbers' },
    { key: 'variables_color', label: 'Variables' },
    { key: 'functions_color', label: 'Functions' },
    { key: 'units_color', label: 'Units' },
    { key: 'statements_color', label: 'Statements' },
    { key: 'shapes_color', label: 'Shapes' },
    { key: 'error_marks_color', label: 'Error marks' },
    { key: 'formula_bg_color', label: 'Formula background' },
    { key: 'bg_selection_color', label: 'Background selection' },
    { key: 'hilight_color', label: 'Formula hilight' },
    { key: 'formula_frame_color', label: 'Formula frame' },
    { key: 'text_block_background_color', label: 'Text block background' },
    { key: 'text_block_frame_color', label: 'Text block frame' },
    { key: 'search_highlight_color', label: 'Search highlight' }
]

//The number gaps, the keys are the keys of the settings
export const number_gaps =
[
    { key: 'binary_gap', label: 'Binary' },
    { key: 'octal_gap', label: 'Octal' },
    { key: 'decimal_gap', label: 'Decimal' },
    { key: 'hexadecimal_gap', label: 'Hexadecimal' }
]

//The labels of the result types in the result advance order, the numbers are the ResultType values of the solver
export const result_labels: Record<number, string> =
{
    1: 'Real',
    2: 'Integer',
    3: 'Rational',
    4: 'Complex',
    6: 'Array of real',
    7: 'Symbolic real',
    8: 'Symbolic rational',
    9: 'Symbolic complex',
    10: 'Vector of real',
    11: 'Vector of rational',
    12: 'Vector of complex'
}

export const result_keys = ['real_result', 'integer_result', 'rational_result', 'complex_result', 'auto_result']

//The defaults of the editor config (yutovo-editor src/config.h), the colors are 0xAARRGGBB
export const defaultUserSettings = (): Record<string, number | boolean> =>
({
    page_color: 0xffffffff,
    page_border_color: 0xff0000ff,
    code_block_border_color: 0xff0000ff,
    numbers_color: 0xff0000ff,
    variables_color: 0xff00193e,
    functions_color: 0xffff5500,
    statements_color: 0xff0000ff,
    units_color: 0xff005500,
    shapes_color: 0xff000000,
    error_marks_color: 0xffff0000,
    formula_bg_color: 0xffffffff,
    formula_frame_color: 0xffb8d3ff,
    bg_selection_color: 0xff0000ff,
    hilight_color: 0xff97deff,
    search_highlight_color: 0xffffb84d,
    text_block_background_color: 0xfff0f0c2,
    text_block_frame_color: 0xffffffff,
    use_numbers_gaps: true,
    binary_gap: 4,
    octal_gap: 3,
    decimal_gap: 3,
    hexadecimal_gap: 4,
    undo_size: 100,
    auto_prompt: true,
    click_link: 0,
    solve_delay: 2000,
    service_timeout: 10000,
    log_level: 2
});

export function colorToHex(color: number): string
{
    const b = color & 0xff
    const g = (color & 0xff00) >>> 8
    const r = (color & 0xff0000) >>> 16
    return '#' + r.toString(16).padStart(2, '0') + g.toString(16).padStart(2, '0') + b.toString(16).padStart(2, '0')
}

export function colorToInt(color: string): number
{
    return parseInt(color.substr(1, 6), 16) + 0xff000000
}

//The result settings in the form they are stored in the user settings
export interface ResultSettings
{
    real_result: Record<string, number | boolean>;
    integer_result: Record<string, number | boolean>;
    rational_result: Record<string, number | boolean>;
    complex_result: Record<string, number | boolean>;
    auto_result:
    {
        result_auto_advance: boolean;
        results_order: number[];
        results_enabled: boolean[];
    };
}

export function defaultResultSettings(): ResultSettings
{
    return {
        real_result: { precision: 3, exp: 10, default_angle_measure: 0, result_angle_measure: 0, show_angle_measure: true },
        integer_result: { default_notation: 2, result_notation: 2, show_notation: true },
        rational_result: { fraction_form: 0 },
        complex_result: { precision: 3, exp: 10, default_angle_measure: 0, result_angle_measure: 0, show_angle_measure: true, form: 0,
            max_count: 10 },
        auto_result: {
            result_auto_advance: true,
            results_order: [1, 2, 3, 4, 6, 10, 11, 12, 7, 8, 9],
            results_enabled: [true, true, true, true, true, true, true, true, true, true, true]
        }
    };
}

export function hasResultSettings(settings: Record<string, unknown> | null | undefined): settings is Record<string, unknown> & ResultSettings
{
    if (settings == null || typeof settings !== 'object')
        return false
    if (!result_keys.every(key => settings[key] != null && typeof settings[key] === 'object'))
        return false
    const auto_result = settings.auto_result as ResultSettings['auto_result']
    return Array.isArray(auto_result.results_order) && Array.isArray(auto_result.results_enabled)
}

//The result settings of the settings dialog: the stored ones, without them the defaults
export function initialResultSettings(settings: Record<string, unknown> | null | undefined): ResultSettings
{
    const result = defaultResultSettings()
    if (hasResultSettings(settings))
    {
        for (const key of result_keys)
            Object.assign(result[key], settings[key])
        //the enabled flags follow the order list
        while (result.auto_result.results_enabled.length < result.auto_result.results_order.length)
            result.auto_result.results_enabled.push(true)
        result.auto_result.results_enabled.length = result.auto_result.results_order.length
    }
    return result
}

//The result settings of the user settings in the form the document config accepts
export function userResultConfig(settings: Record<string, unknown> & ResultSettings): Record<string, unknown>
{
    return {
        real_result: settings.real_result,
        integer_result: settings.integer_result,
        rational_result: settings.rational_result,
        complex_result: settings.complex_result,
        auto_result: {
            result_auto_advance: settings.auto_result.result_auto_advance,
            results_order: settings.auto_result.results_order,
            results_enabled: settings.auto_result.results_enabled,
            real_config: settings.real_result,
            integer_config: settings.integer_result,
            rational_config: settings.rational_result,
            complex_config: settings.complex_result,
            symbolic_real_config: settings.real_result,
            symbolic_rational_config: settings.rational_result,
            symbolic_complex_config: settings.complex_result
        }
    };
}

//The document config with the result settings taken from the user settings
export function withUserResultSettings(config: Record<string, unknown>, settings: Record<string, unknown> & ResultSettings): Record<string, unknown>
{
    const result = userResultConfig(settings)
    return { ...config, ...result, auto_result: { ...((config.auto_result as Record<string, unknown> | undefined) || {}), ...result.auto_result } }
}
