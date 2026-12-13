<template>
<q-dialog ref="changeEmailDialog">
    <div class="column row justify-center items-center">
        <div class="row">
            <q-card square bordered class="q-sm">
                <q-card-section>
                    <q-form @submit="onSubmit" @reset="onReset" class="q-sm">
                        <div class="text-blue text-h5">{{ $t('e-mail') }}</div>
                        <q-input class="q-pa-none" square ref="newEmailRef" v-model="newEmail" lazy-rules :rules="[this.required, this.isEmail]" v-bind:label="$t('new e-mail')" />
                        <br/>
                        <q-img class="q-pa-none" :src="captchaImageRef" />
                        <div class="text-grey-6">{{ $t('Type the symbols above:') }}</div>
                        <template v-if="isProduction">
                            <q-input class="q-pa-none" ref="captchaRef" square v-model="captcha" lazy-rules :rules="[this.required]">
                                <template v-slot:append>
                                    <q-icon name="refresh" class="cursor-pointer" @click="onRefreshCaptcha" />
                                </template>
                            </q-input>
                        </template>
                        <p class="text-grey-6" v-if="lastErrorState != ''">{{ lastErrorState }}</p>
                        <div class="q-pa-md q-gutter-sm">
                            <q-btn unelevated class="bg-primary text-white" @click="onSendCode" :disabled="newEmail == '' || (isProduction && captcha == '')" v-bind:label="$t('Send code')" />
                            <q-btn unelevated class="text-blue" type="reset" v-bind:label="$t('Cancel')" v-close-popup />
                        </div>
                        <q-input ref="emailCodeRef" v-model="emailCode" square v-if="emailCodeSent == true" v-bind:label="$t('Enter code from the e-mail')" />
                        <div class="q-pa-md q-gutter-sm" v-if="emailCodeSent == true">
                            <q-btn ref="changeEmail" unelevated class="bg-primary text-white" type="submit" id="submit" v-bind:label="$t('Change e-mail')" />
                            <q-btn unelevated class="text-blue" type="reset" v-bind:label="$t('Cancel')" v-close-popup />
                        </div>
                    </q-form>
                </q-card-section>
            </q-card>
        </div>
    </div>
</q-dialog>
</template>

<script lang="ts">
import { ref } from 'vue'
import { api } from 'boot/boot'
import { useStore } from 'vuex'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

export default
{
    name: 'ChangeEmailDialog',

    data()
    {
        return {
            isProduction: this.$q.config.production === true
        }
    },

    setup()
    {
        const changeEmailDialog = ref(null);
        const newEmail = ref('');
        const newEmailRef = ref(null);
        const captcha = ref('');
        const captchaRef = ref(null);
        const captchaImageRef = ref(null);
        const emailCode = ref('');
        const emailCodeRef = ref(null);
        const emailCodeSent = ref(false);
        const tr = useI18n();
        const store = useStore();

        api.post('/auth/get-captcha', 
            {
                action: 'change_email'
            })
            .then(
                function(response)
                {
                    captchaImageRef.value = 'data:image/jpeg;base64, ' + response.data.captcha;
                }
            ).catch(
                function(response)
                {
                    console.log(response);
                    if (response.data.error != '')
                        store.commit('login/setLastError', tr.t(response.data.error));
                    else
                        store.commit('login/setLastError', tr.t('Getting captcha failed'));
                }
            );

        const required = (val) => 
        {
            return (val && val.length > 0 || tr.t('The field must be filled'));
        };

        const isEmail = (val) =>
        {
            const emailPattern = /^(?=[a-zA-Z0-9@._%+-]{6,254}$)[a-zA-Z0-9._%+-]{1,64}@(?:[a-zA-Z0-9-]{1,63}\.){1,8}[a-zA-Z]{2,63}$/;
            return (emailPattern.test(val) || tr.t('Enter a correct e-mail'));
        };

        const validateAllFields = () =>
        {
            const fieldRefs = [newEmailRef, captchaRef];
            let valid = true;
            for (const fieldRef of fieldRefs)
            {
                if (fieldRef.value)
                {
                    fieldRef.value.validate();
                    if (fieldRef.value.hasError)
                        valid = false;
                }
            }
            return valid;
        };

        const lastErrorState = computed(
            {
                get: () => (tr.t(store.state.login.last_error))
            });

        const onRefreshCaptcha = () =>
        {
            store.commit('login/setLastError', '');
            api.post('/auth/get-captcha', 
                {
                    action: 'change_email'
                })
                .then(
                    function(response)
                    {
                        captchaImageRef.value = 'data:image/jpeg;base64, ' + response.data.captcha;
                    }
                ).catch(
                    function(response)
                    {
                        console.log(response);
                        if (typeof response.response.data.error !== 'undefined')
                            store.commit('login/setLastError', tr.t(response.data.error));
                        else
                            store.commit('login/setLastError', tr.t('Getting captcha failed'));
                    }
                );
        };

        const onSendCode = () =>
        {
            store.commit('login/setLastError', '');
            if (!validateAllFields())
                return;

            api.post('/auth/send-email-code',
                {
                    email: newEmail.value,
                    captcha: captcha.value,
                    action: 'change_email',
                    language: tr.locale.value
                }
                ).then(
                    function()
                    {
                        emailCodeSent.value = true;
                    }
                ).catch(
                    function(response)
                    {
                        console.log(response);
                        if (typeof response.response.data.error !== 'undefined')
                            store.commit('login/setLastError', tr.t(response.response.data.error));
                        else
                            store.commit('login/setLastError', tr.t('Sending e-mail code failed'));
                    }
                );
        };

        const onSubmit = () =>
        {
            store.commit('login/setLastError', '');
            if (!validateAllFields())
                return;

            api.post('/service/set-user-settings', 
                {
                    email: newEmail.value,
                    captcha: captcha.value,
                    email_code: emailCode.value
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
                        changeEmailDialog.value.hide();
                    }
                ).catch(
                    function(response)
                    {
                        console.log(response);
                        store.dispatch('login/updateAccessToken', '');
                        if (typeof response.response.data.error !== 'undefined')
                            store.commit('login/setLastError', tr.t(response.response.data.error));
                        else
                            store.commit('login/setLastError', tr.t('Submit failed'));
                    }
                );
        };

        const onReset = () =>
        {
            changeEmailDialog.value.hide();
        };

        return {
            changeEmailDialog,
            newEmail,
            required,
            isEmail,
            lastErrorState,
            onSubmit,
            onReset,
            onSendCode,
            onRefreshCaptcha,
            newEmailRef,
            captchaImageRef,
            captcha,
            captchaRef,
            emailCode,
            emailCodeSent,
            emailCodeRef,
            tr
        }
    }
}
</script>