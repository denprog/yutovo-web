import { MutationTree } from 'vuex';
import { EditorInterface } from './state';
import { storeSettings, storeToolbarVisibility } from './storage';

const mutation: MutationTree<EditorInterface> =
{
    setDialogColor(state, dialog_color)
    {
        state.dialog_color = dialog_color;
    },

    setLanguage(state, language)
    {
        if (language == '')
        {
            //set system language
            if (navigator.language)
                language = navigator.language;
        }
        if (language.startsWith('ru'))
            state.language = 'ru';
        else if (language.startsWith('es'))
            state.language = 'es';
        else if (language.startsWith('pt_BR'))
            state.language = 'pt_BR';
        else if (language.startsWith('de'))
            state.language = 'de';
        else if (language.startsWith('fr'))
            state.language = 'fr';
        else if (language.startsWith('it'))
            state.language = 'it';
        else if (language.startsWith('nl'))
            state.language = 'nl';
        else
            state.language = 'en';
    },

    setConfig(state, config)
    {
        state.config = config;
    },

    setSettings(state, settings)
    {
        state.settings = settings;
        storeSettings(settings);
    },

    setNoUndoConfig(state, no_undo_config)
    {
        state.no_undo_config = no_undo_config;
    },

    setToolbarVisible(state, { name, visible })
    {
        state.toolbars = { ...state.toolbars, [name]: visible };
        storeToolbarVisibility(state.toolbars);
    },

    setDocumentName(state, document_name)
    {
        state.document_name = document_name;
    },
    
    setDocumentChanged(state, document_changed)
    {
        state.document_changed = document_changed;
    },

    setLastError(state, last_error)
    {
        state.last_error = last_error;
    },
    
    setLoading(state, loading)
    {
        state.loading = loading;
    },

    setResizing(state, resizing)
    {
        state.resizing = resizing;
    }
};

export default mutation;
