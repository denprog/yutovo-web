import { createI18n } from 'vue-i18n'
import { Cookies } from 'quasar'
import { api } from 'boot/boot'
import messages from 'src/translates'

export default ({ app }) => {
    // Create I18n instance
    const i18n = createI18n({
        legacy: false,
        locale: 'en',
        globalInjection: true,
        messages,
        missingWarn: false,
        fallbackWarn: false,
        warnHtmlMessage: false
    })

    // Tell app to use the I18n instance
    app.use(i18n)
}

//Sets the interface language
export function changeLanguage(store, locale: string)
{
    store.commit('editor/setLanguage', locale);

    let lang = 'en_EN';
    switch (locale)
    {
    case 'ru':
        lang = 'ru_RU';
        break;
    case 'es':
        lang = 'es_ES';
        break;
    case 'pt_BR':
        lang = 'pt_BR';
        break;
    case 'de':
        lang = 'de_DE';
        break;
    case 'fr':
        lang = 'fr_FR';
        break;
    case 'it':
        lang = 'it_IT';
        break;
    case 'nl':
        lang = 'nl_NL';
        break;
    }
    Cookies.set('language', lang, {path: '/', expires: '30d'});

    if (store.state.login.login != '')
    {
        api.post('/auth/set-language',
            {
                language: lang
            },
            {
                headers:
                {
                    access_token: store.state.login.access_token
                }
            }
            ).then(
                function()
                {
                    window.dispatchEvent(new CustomEvent('updateLanguage',
                        {
                            'detail':
                            {
                            }
                        }));
                }
            ).catch(
                function(response)
                {
                    console.log(response);
                }
            );
    }
}
