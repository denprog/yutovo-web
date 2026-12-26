import { loadToolbarVisibility } from './storage';

export interface EditorInterface
{
    dialog_color: string;
    language: string;
    config: Record<string, unknown>;
    settings: Record<string, unknown>;
    no_undo_config: boolean;
    toolbars: Record<string, boolean>;
    document_name: string;
    document_changed: boolean;
    last_error: string;
    loading: boolean;
    resizing: boolean;
}

function state(): EditorInterface
{
    return {
        dialog_color: '',
        language: '',
        config: {},
        settings: {},
        no_undo_config: false,
        toolbars: loadToolbarVisibility(),
        document_name: '',
        document_changed: false,
        last_error: '',
        loading: true,
        resizing: false
    };
}

export default state;
