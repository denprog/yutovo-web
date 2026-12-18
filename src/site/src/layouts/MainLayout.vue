<template>
    <div style="height:100%;">
        <q-layout view="hHh lpR fFf">
            <q-header id="header" elevated class="bg-primary text-white">
                <q-toolbar>
                    <q-btn dense flat round icon="menu" @click="toggleLeftDrawer" />

                    <div>
                        <q-toolbar-title>
                            <q-btn no-caps dense flat @click="clickCaption();">
                                <q-avatar>
                                    <img src="/yutovo.png">
                                </q-avatar>
                            </q-btn>
                            <q-btn no-caps dense flat size="15pt" v-if="!$q.screen.lt.md" @click="clickCaption();">
                                {{ $t('yutovo_caption') }}
                            </q-btn>
                        </q-toolbar-title>
                    </div>

                    <div class="text-white text-h6 q-pl-lg ellipsis" id='document-name' style="max-width: 20vw;" v-if="documentName != ''">{{ documentName }}</div>
                    
                    <q-space />

                    <q-select v-model="locale" class="language-select" :options="localeOptions" @update:model-value="onLanguage();"
                        dense borderless no-caps flat emit-value map-options options-dense style="padding-left:10px;padding-right:10px;">
                        <template v-slot:selected-item="scope">
                            <span id="language" class="q-select__selected-value ellipsis">{{ scope.opt.label }}</span>
                        </template>
                    </q-select>

                    <q-btn dense no-caps flat v-if="!$q.screen.lt.md" @click="showSettingsDialog">{{ $t('Settings') }}</q-btn>
                    <q-btn id="login" dense no-caps flat v-if="loginStr != '' && !$q.screen.lt.md" @click="showUserAccountDialog">{{ loginStr }}</q-btn>
                    <q-btn dense no-caps flat v-if="loginState && !$q.screen.lt.md" @click="showLoginDialog">{{ $t('Login') }}</q-btn>
                    <q-btn id="register" dense no-caps flat v-if="loginState && !$q.screen.lt.md" @click="showRegisterDialog">{{ $t('Register') }}</q-btn>
                    <q-btn id="logout" dense no-caps flat v-if="logoutState && !$q.screen.lt.md" @click="logout">{{ $t('Logout') }}</q-btn>
                    <q-btn dense flat round icon="more_vert" v-if="$q.screen.lt.md">
                        <q-menu>
                            <q-list style="min-width: 180px">
                                <q-item clickable v-close-popup @click="showSettingsDialog">
                                    <q-item-section>{{ $t('Settings') }}</q-item-section>
                                </q-item>
                                <q-item clickable v-close-popup v-if="loginStr != ''" @click="showUserAccountDialog">
                                    <q-item-section>{{ loginStr }}</q-item-section>
                                </q-item>
                                <q-item clickable v-close-popup v-if="loginState" @click="showLoginDialog">
                                    <q-item-section>{{ $t('Login') }}</q-item-section>
                                </q-item>
                                <q-item clickable v-close-popup v-if="loginState" @click="showRegisterDialog">
                                    <q-item-section>{{ $t('Register') }}</q-item-section>
                                </q-item>
                                <q-item clickable v-close-popup v-if="logoutState" @click="logout">
                                    <q-item-section>{{ $t('Logout') }}</q-item-section>
                                </q-item>
                            </q-list>
                        </q-menu>
                    </q-btn>
                    <q-btn dense flat round icon="menu" @click="toggleRightDrawer" />
                </q-toolbar>
            </q-header>

            <div style="height:100%;">
                <q-drawer show-if-above :width="leftDrawerWidth" v-model="leftDrawerOpen" side="left" bordered>
                    <div style="height:calc(85vh);">
                        <documents-tree>
                        </documents-tree>
                    </div>
                    <div v-touch-pan.preserveCursor.prevent.mouse.horizontal="resizeLeftDrawer" class="q-left_drawer__resizer"></div>
                </q-drawer>
            </div>

            <div style="height:100%;">
                <q-drawer show-if-above :width="rightDrawerWidth" v-model="rightDrawerOpen" side="right" bordered>
                    <div v-touch-pan.preserveCursor.prevent.mouse.horizontal="resizeRightDrawer" class="q-right_drawer__resizer"></div>
                    <div style="height:calc(85vh);">
                        <identifiers-tree>
                        </identifiers-tree>
                    </div>
                </q-drawer>
            </div>

            <q-page-container>
                <library-menu/>
                <router-view/>
            </q-page-container>

            <q-footer id="footer" class="bg-blue-9 q-pa-none text-white">
                <div class="row wrap justify-end items-center q-gutter-y-xs q-pr-sm">
                    <q-btn class="q-pl-sm text-white" size="1em" id='source' dense no-caps flat target="_blank" 
                        href="https://github.com/denprog/yutovo-web">{{$t('Source code')}}</q-btn>
                    <q-btn class="q-pl-sm text-white" size="1em" id='feedback' dense no-caps flat @click="showFeedbackDialog">{{$t('Send Feedback')}}</q-btn>
                    <q-btn class="q-pl-sm text-white" size="1em" id='download' dense no-caps flat @click="showDownloadDialog">{{$t('Download PC version')}}</q-btn>
                    <q-btn class="q-pl-sm text-white" size="1em" id='license' dense no-caps flat @click="showLicenseDialog">{{$t('Terms of use')}}</q-btn>
                    <q-btn class="q-pl-sm text-white" size="1em" id='privacy' dense no-caps flat @click="showPrivacyDialog">{{$t('Privacy policy')}}</q-btn>
                    <q-btn class="q-pl-sm text-white" size="1em" id='about' dense no-caps flat @click="showAboutDialog">{{$t('About')}}</q-btn>
                </div>
            </q-footer>
        </q-layout>
    </div>

    <q-resize-observer @resize="onResize" />
</template>

<script>
import { ref } from 'vue'
import LoginDialog from 'layouts/LoginDialog.vue';
import RegisterDialog from 'layouts/RegisterDialog.vue';
import DocumentsTree from 'components/DocumentsTree.vue';
import IdentifiersTree from 'components/IdentifiersTree.vue';
import LibraryMenu from 'components/LibraryMenu.vue';
import AboutDialog from 'layouts/AboutDialog.vue';
import LicenseDialog from 'layouts/LicenseDialog.vue';
import PrivacyDialog from 'layouts/PrivacyDialog.vue';
import DownloadDialog from 'layouts/DownloadDialog.vue';
import FeedbackDialog from 'layouts/FeedbackDialog.vue';
import SettingsDialog from 'layouts/SettingsDialog.vue';
import UserAccountDialog from 'layouts/UserAccountDialog.vue';
import { Cookies, useQuasar } from 'quasar'
import { computed } from 'vue'
import { useStore } from 'vuex'
import { api } from 'boot/boot'
import { useI18n } from 'vue-i18n'
import { useMeta } from 'quasar'
import { useRouter } from 'vue-router'

export default
{
    components: { IdentifiersTree, LibraryMenu, DocumentsTree },

    mounted()
    {
        if (!this.$q.cookies.has('app_initialized') || !this.$q.cookies.has('language'))
        {
            var lang = 'en_EN';
            this.locale = 'en';
            if (navigator.language.startsWith('ru'))
            {
                lang = 'ru_RU';
                this.locale = 'ru';
            }
            else if (navigator.language.startsWith('es'))
            {
                lang = 'es_ES';
                this.locale = 'es';
            }
            else if (navigator.language.startsWith('pt'))
            {
                lang = 'pt_BR';
                this.locale = 'pt_BR';
            }
            else if (navigator.language.startsWith('de'))
            {
                lang = 'de_DE';
                this.locale = 'de';
            }
            else if (navigator.language.startsWith('fr'))
            {
                lang = 'fr_FR';
                this.locale = 'fr';
            }
            else if (navigator.language.startsWith('it'))
            {
                lang = 'it_IT';
                this.locale = 'it';
            }
            else if (navigator.language.startsWith('nl'))
            {
                lang = 'nl_NL';
                this.locale = 'nl';
            }

            const store = useStore();
            store.commit('editor/setLanguage', this.locale);
            Cookies.set('language', lang, {path: '/', expires: '30d'});
            this.$q.notify(
                {
                    message: this.$t('cookies_use'),
                    color: 'blue-9',
                    multiLine: true,
                    timeout: 0,
                    actions: [
                        {
                            label: this.$t('OK'), color: 'white', handler: () => { /* ... */ }
                        }
                    ]
                });
            return;
        }

        if (this.$q.cookies.has('language'))
        {
            var lang = Cookies.get('language');
            if (lang == 'ru_RU')
                this.locale = 'ru';
            else if (lang == 'es_ES')
                this.locale = 'es';
            else if (lang == 'pt_BR')
                this.locale = 'pt_BR';
            else if (lang == 'de_DE')
                this.locale = 'de';
            else if (lang == 'fr_FR')
                this.locale = 'fr';
            else if (lang == 'it_IT')
                this.locale = 'it';
            else if (lang == 'nl_NL')
                this.locale = 'nl';
            else
                this.locale = 'en';
            const store = useStore();
            store.commit('editor/setLanguage', this.locale);
        }
    },

    setup()
    {
        const leftDrawerOpen = ref(false);
        const rightDrawerOpen = ref(false);
        let initialLeftDrawerWidth;
        let initialRightDrawerWidth;
        const leftDrawerWidth = ref(200);
        const rightDrawerWidth = ref(200);

        const store = useStore();
        const router = useRouter();

        if (Cookies.has('language'))
        {
            var lang = Cookies.get('language');
            if (lang == 'ru_RU')
            {
                useMeta(
                    {
                        meta:
                        {
                            title: { name: 'title', content: 'Ютово математический блокнот' },
                            description: { name: 'description', content: 'Удобный наглядный математический блокнот (как на бумаге)' },
                            keywords: { name: 'keywords', content: 'калькулятор, математика, физика, вычисления, расчеты, арифметика' }
                        }
                    })
            }
            else
            {
                useMeta(
                    {
                        meta:
                        {
                            title: { name: 'title', content: 'Yutovo math notebook' },
                            description: { name: 'description', content: 'Convenient visual math notebook (as on paper)', },
                            keywords: { name: 'keywords', content: 'calculator, mathematics, physics, calculations, solvings, arithmetics' }
                        }
                    })
            }
        }

        const loginState = computed({
            get: () => (store.state.login.login == '')
        })

        const logoutState = computed({
            get: () => (store.state.login.login != '')
        })

        const loginStr = computed({
            get: () => (store.state.login.login)
        })

        const documentName = computed({
            get: () => {
                const { document_name, document_changed } = store.state.editor;
                return document_changed ? `${document_name} *` : document_name;
            }
        })

        const logout = () =>
        {
            api.post('/auth/logout', 
                {
                    login: store.state.login.login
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
                        store.dispatch('login/updateAccessToken', '');
                        Cookies.remove('document_id');
                        store.commit('editor/setDocumentChanged', false);
                        window.Module.cwrap('SetChanged', 'void', ['bool'])(false);
                        window.dispatchEvent(new CustomEvent('newDocument'));
                    }
                ).catch(
                    function(response)
                    {
                        console.log(response);
                        store.dispatch('login/updateAccessToken', '');
                        Cookies.remove('document_id');
                        store.commit('editor/setDocumentChanged', false);
                        window.Module.cwrap('SetChanged', 'void', ['bool'])(false);
                        window.dispatchEvent(new CustomEvent('newDocument'));
                    }
                );
        };

        const { locale } = useI18n({ useScope: 'global' });

        return {
            drawer: ref(false),

            clickCaption()
            {
                Cookies.remove('document_id', { path: '/' });
                Cookies.set('reset_document', '1', { path: '/' });
                router.go();
            },

            leftDrawerWidth,
            rightDrawerWidth,

            resizeLeftDrawer(ev)
            {
                if (ev.isFirst === true)
                    initialLeftDrawerWidth = leftDrawerWidth.value;
                let w = initialLeftDrawerWidth + ev.offset.x;
                if (w > 50 && w < window.screen.width - 50 - rightDrawerWidth.value)
                    leftDrawerWidth.value = w;
            },

            resizeRightDrawer(ev)
            {
                if (ev.isFirst === true)
                    initialRightDrawerWidth = rightDrawerWidth.value;
                let w = initialRightDrawerWidth - ev.offset.x;
                if (w > 50 && w < window.screen.width - 50 - leftDrawerWidth.value)
                    rightDrawerWidth.value = w;
            },

            leftDrawerOpen,

            toggleLeftDrawer()
            {
                leftDrawerOpen.value = !leftDrawerOpen.value
            },

            rightDrawerOpen,

            toggleRightDrawer()
            {
                rightDrawerOpen.value = !rightDrawerOpen.value
            },

            $q: useQuasar(),

            store,

            onResize()
            {
                store.commit('editor/setResizing', true);
            },

            loginState,
            logoutState,
            logout, 
            loginStr,
            documentName,

            locale,
            localeOptions: [
                { value: 'en', label: 'English' },
                { value: 'ru', label: 'Русский' },
                { value: 'es', label: 'Español' },
                { value: 'pt_BR', label: 'Português brasileiro' },
                { value: 'de', label: 'Deutsch' },
                { value: 'fr', label: 'Français' },
                { value: 'it', label: 'Italiano' },
                { value: 'nl', label: 'Nederlands' }
            ]
        }
    },

    watch:
    {
        'store.state.editor.language': function()
        {
            if (this.locale != this.store.state.editor.language)
                this.locale = this.store.state.editor.language;
        },

        'store.state.login.login': function()
        {
            var s = this.store;
            api.post('/auth/get-language', {},
                {
                    headers:
                    {
                        access_token: s.state.login.access_token
                    }
                }
                ).then(
                    function(response)
                    {
                        s.commit('editor/setLanguage', response.data.language);
                    }
                ).catch(
                    function(response)
                    {
                        console.log(response);
                    }
                );
        }
    },

    methods:
    {
        showRegisterDialog()
        {
            this.registerDialog = this.$q
                .dialog({
                    component: RegisterDialog,
                    parent: this,
                    apiResponse: this.resp
                })
                .onOk(() => {
                    console.log('OK')
                })
                .onCancel(() => {
                    console.log('Cancel')
                })
        },

        showSettingsDialog()
        {
            this.settingsDialog = this.$q.dialog(
                {
                    component: SettingsDialog,
                    parent: this,
                    apiResponse: this.resp
                })
        },

        showUserAccountDialog()
        {
            this.userAccountDialog = this.$q.dialog(
                {
                    component: UserAccountDialog,
                    parent: this,
                    apiResponse: this.resp
                })
        },

        showLoginDialog()
        {
            this.loginDialog = this.$q.dialog(
                {
                    component: LoginDialog,
                    parent: this,
                    apiResponse: this.resp
                })
        },

        onLanguage()
        {
            this.store.commit('editor/setLanguage', this.locale);
            document.title = this.$t('Yutovo - visual online math notebook');
            var lang = 'en_EN';
            switch (this.locale)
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

            if (this.store.state.login.login != '')
            {
                api.post('/auth/set-language', 
                    {
                        language: lang
                    },
                    {
                        headers:
                        {
                            access_token: this.store.state.login.access_token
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
        },

        showDownloadDialog()
        {
            this.downloadDialog = this.$q
                .dialog({
                    component: DownloadDialog,
                    parent: this,
                    apiResponse: this.resp
                })
        },

        showLicenseDialog()
        {
            this.licenseDialog = this.$q
                .dialog({
                    component: LicenseDialog,
                    parent: this,
                    apiResponse: this.resp
                })
        },

        showPrivacyDialog()
        {
            this.privacyDialog = this.$q
                .dialog({
                    component: PrivacyDialog,
                    parent: this,
                    apiResponse: this.resp
                })
        },

        showAboutDialog()
        {
            this.aboutDialog = this.$q
                .dialog({
                    component: AboutDialog,
                    parent: this,
                    apiResponse: this.resp
                })
        },

        showFeedbackDialog()
        {
            this.feedbackDialog = this.$q
                .dialog({
                    component: FeedbackDialog,
                    parent: this,
                    apiResponse: this.resp
                })
        }
    }
}
</script>

<style>
.q-left_drawer__resizer
{
    position: absolute;
    top: 0;
    bottom: 0;
    right: 0px;
    width: 6px;
    cursor: ew-resize;
}

.q-right_drawer__resizer
{
    position: absolute;
    top: 0;
    bottom: 0;
    right: 100%;
    width: 6px;
    cursor: ew-resize;
}

.language-select .q-field__native
{
    color: white;
}

.q-btn
{
    line-height: 1em;
    font-weight: 400;
}

#documents-tree
{
    height: 50%;
    overflow: scroll;
}

.q-dialog-plugin {
    width: 200px !important;
}
</style>
