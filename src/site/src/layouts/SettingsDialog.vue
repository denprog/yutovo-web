<template>
<q-dialog ref="settingsDialog">
    <q-card square bordered id="settings-dialog" class="settings-card">
        <q-card-section class="q-pb-none">
            <div class="text-blue text-h5">{{ $t('Settings') }}</div>
        </q-card-section>

        <!--the form holds all the pages, so the fields are validated before the dialog is accepted-->
        <q-form @submit="onSubmit" @reset="onReset" @validation-error="onValidationError($event);">
        <q-card-section class="row q-col-gutter-md settings-body">
            <div class="col-12 col-sm-4 col-md-3">
                <q-tree :nodes="page_tree" node-key="name" :selected="page" selected-color="primary" dense no-connectors no-selection-unset
                    default-expand-all @update:selected="onPageSelected($event);">
                    <template v-slot:default-header="prop">
                        <div :id="'settings-page-' + prop.node.name">{{ prop.node.label }}</div>
                    </template>
                </q-tree>
            </div>

            <div class="col-12 col-sm-8 col-md-9">
                <div v-show="page === 'system'" class="column q-gutter-md" data-settings-page="system">
                    <q-select v-model="draft.language" :options="languages" dense borderless emit-value map-options options-dense
                        v-bind:label="$t('Interface language')" data-testid="settings-language" />
                    <q-select v-model="draft.log_level" :options="log_levels" dense borderless emit-value map-options options-dense
                        v-bind:label="$t('Logs level')" :option-label="option => $t(option.label)" data-testid="settings-log-level" />
                </div>

                <div v-show="page === 'documents'" class="column q-gutter-md" data-settings-page="documents">
                    <q-select v-model="draft.click_link" :options="click_link_variants" dense borderless emit-value map-options options-dense
                        v-bind:label="$t('Click on the link')" data-testid="settings-click-link" />
                    <q-input dense v-model.number="draft.undo_size" type="tel" inputmode="numeric" :rules="[rangeRule(10, 1000)]"
                        v-bind:label="$t('Maximum Undo/Redo size')" data-testid="settings-undo-size" />
                    <q-checkbox dense v-model="draft.auto_prompt" v-bind:label="$t('Show prompt window')" id="settings-auto-prompt" />
                </div>

                <div v-show="page === 'interface'" class="column q-gutter-sm" data-settings-page="interface">
                    <div class="text-body">{{ $t('Toolbars') }}</div>
                    <q-checkbox dense v-for="toolbar in toolbar_list" :key="toolbar.name" v-model="draft.toolbars[toolbar.name]"
                        v-bind:label="$t(toolbar.label)" :id="'settings-toolbar-' + toolbar.name" />
                </div>

                <div v-show="page === 'fonts'" class="column q-gutter-md" data-settings-page="fonts">
                    <div class="text-body">{{ $t('Number gaps') }}</div>
                    <q-checkbox dense v-model="draft.use_numbers_gaps" v-bind:label="$t('Use numbers gaps')" id="settings-use-numbers-gaps" />
                    <q-input v-for="gap in number_gap_list" :key="gap.key" v-model.number="draft[gap.key]" type="tel" inputmode="numeric"
                        :rules="[rangeRule(0, 10)]" v-bind:label="$t(gap.label)" :data-testid="'settings-' + gap.key" />
                </div>

                <div v-show="page === 'colors'" class="row q-col-gutter-md" data-settings-page="colors">
                    <div v-for="color in color_list" :key="color.key" class="col-12 col-sm-6 row items-center justify-between">
                        <span>{{ $t(color.label) }}</span>
                        <q-btn :id="'settings-color-' + color.key" flat dense class="settings-color"
                            :style="{ 'background-color': draft[color.key] }" @click="onColor(color.key);" />
                    </div>
                </div>

                <div v-show="page === 'computation'" class="column q-gutter-md" data-settings-page="computation">
                    <q-input dense v-model.number="draft.solve_delay" type="tel" inputmode="numeric" v-bind:suffix="$t('s')" :rules="[rangeRule(0, 3600)]"
                        v-bind:label="$t('Delay before solving')" data-testid="settings-solve-delay" />
                    <q-input dense v-model.number="draft.service_timeout" type="tel" inputmode="numeric" v-bind:suffix="$t('s')" :rules="[rangeRule(1, 3600)]"
                        v-bind:label="$t('Solving timeout')" data-testid="settings-service-timeout" />
                </div>

                <div v-show="page === 'result'" class="column q-gutter-md" data-settings-page="result">
                    <q-checkbox dense v-model="result.auto_result.result_auto_advance" v-bind:label="$t('Result auto advance')"
                        id="settings-result-auto-advance" />
                    <div class="text-body">{{ $t('Result advance order') }}</div>
                    <div class="row q-col-gutter-sm">
                        <q-list dense bordered class="col settings-result-order" id="settings-result-order">
                            <q-item dense v-for="(type, index) in result.auto_result.results_order" :key="type" clickable
                                :active="selected_result === index" active-class="settings-result-selected" @click="selected_result = index;">
                                <q-item-section side>
                                    <q-checkbox dense :model-value="result.auto_result.results_enabled[index]"
                                        @update:model-value="enableResult(index, $event);" :id="'settings-result-enabled-' + index" />
                                </q-item-section>
                                <q-item-section>{{ $t(result_labels[type]) }}</q-item-section>
                            </q-item>
                        </q-list>
                        <div class="col-auto column justify-center q-gutter-sm">
                            <q-btn icon="arrow_upward" flat dense round id="settings-result-order-up" @click="moveResult(-1);"
                                :disable="selected_result <= 0" />
                            <q-btn icon="arrow_downward" flat dense round id="settings-result-order-down" @click="moveResult(1);"
                                :disable="selected_result < 0 || selected_result >= result.auto_result.results_order.length - 1" />
                        </div>
                    </div>

                    <q-tabs v-model="resultTab" dense class="text-grey" active-color="primary" indicator-color="primary" align="justify" narrow-indicator>
                        <q-tab name="real" v-bind:label="$t('Real')" data-testid="settings-result-tab-real" />
                        <q-tab name="integer" v-bind:label="$t('Integer')" data-testid="settings-result-tab-integer" />
                        <q-tab name="rational" v-bind:label="$t('Rational')" data-testid="settings-result-tab-rational" />
                        <q-tab name="complex" v-bind:label="$t('Complex')" data-testid="settings-result-tab-complex" />
                    </q-tabs>

                    <q-separator />

                    <!--all the panels stay in the dom, the form validates the fields of the hidden tabs as well-->
                    <q-tab-panels v-model="resultTab" keep-alive>
                        <q-tab-panel name="real" data-result-tab="real">
                            <div class="column q-gutter-md">
                                <q-input dense v-model.number="result.real_result.precision" type="tel" inputmode="numeric" :rules="[tabRule('real', 1, 99)]"
                                    v-bind:label="$t('Precision')" data-testid="settings-real-precision" />
                                <q-input dense v-model.number="result.real_result.exp" type="tel" inputmode="numeric" :rules="[tabRule('real', 1, 99)]"
                                    v-bind:label="$t('Exponential threshold')" data-testid="settings-real-exp" />
                                <q-select v-model="result.real_result.default_angle_measure" :options="angle_measures" dense options-dense borderless
                                    emit-value map-options :option-label="measure => $t(measure.label)"
                                    v-bind:label="$t('Default angle measure')" data-testid="settings-real-default-angle-measure" />
                                <q-select v-model="result.real_result.result_angle_measure" :options="angle_measures" dense options-dense borderless
                                    emit-value map-options :option-label="measure => $t(measure.label)"
                                    v-bind:label="$t('Result angle measure')" data-testid="settings-real-result-angle-measure" />
                                <q-checkbox dense v-model="result.real_result.show_angle_measure" v-bind:label="$t('Show angle measure')"
                                    id="settings-real-show-angle-measure" />
                            </div>
                        </q-tab-panel>

                        <q-tab-panel name="integer" data-result-tab="integer">
                            <div class="column q-gutter-md">
                                <q-select v-model="result.integer_result.default_notation" :options="integer_notations" dense options-dense borderless
                                    emit-value map-options :option-label="notation => $t(notation.label)"
                                    v-bind:label="$t('Default notation')" data-testid="settings-integer-default-notation" />
                                <q-select v-model="result.integer_result.result_notation" :options="integer_notations" dense options-dense borderless
                                    emit-value map-options :option-label="notation => $t(notation.label)"
                                    v-bind:label="$t('Result notation')" data-testid="settings-integer-result-notation" />
                                <q-checkbox dense v-model="result.integer_result.show_notation" v-bind:label="$t('Show result numeral system')"
                                    id="settings-integer-show-notation" />
                            </div>
                        </q-tab-panel>

                        <q-tab-panel name="rational" data-result-tab="rational">
                            <q-select v-model="result.rational_result.fraction_form" :options="fraction_forms" dense options-dense borderless
                                emit-value map-options :option-label="form => $t(form.label)"
                                v-bind:label="$t('Fraction form')" data-testid="settings-rational-fraction-form" />
                        </q-tab-panel>

                        <q-tab-panel name="complex" data-result-tab="complex">
                            <div class="column q-gutter-md">
                                <q-input dense v-model.number="result.complex_result.precision" type="tel" inputmode="numeric" :rules="[tabRule('complex', 1, 99)]"
                                    v-bind:label="$t('Precision')" data-testid="settings-complex-precision" />
                                <q-input dense v-model.number="result.complex_result.exp" type="tel" inputmode="numeric" :rules="[tabRule('complex', 1, 99)]"
                                    v-bind:label="$t('Exponential threshold')" data-testid="settings-complex-exp" />
                                <q-select v-model="result.complex_result.form" :options="complex_forms" dense options-dense borderless
                                    emit-value map-options :option-label="form => $t(form.label)"
                                    v-bind:label="$t('Complex form')" data-testid="settings-complex-form" />
                                <q-input dense v-model.number="result.complex_result.max_count" type="tel" inputmode="numeric" :rules="[tabRule('complex', 10, 99)]"
                                    v-bind:label="$t('Maximum count of results')" data-testid="settings-complex-max-count" />
                                <q-select v-model="result.complex_result.default_angle_measure" :options="angle_measures" dense options-dense borderless
                                    emit-value map-options :option-label="measure => $t(measure.label)"
                                    v-bind:label="$t('Default angle measure')" data-testid="settings-complex-default-angle-measure" />
                                <q-select v-model="result.complex_result.result_angle_measure" :options="angle_measures" dense options-dense borderless
                                    emit-value map-options :option-label="measure => $t(measure.label)"
                                    v-bind:label="$t('Result angle measure')" data-testid="settings-complex-result-angle-measure" />
                                <q-checkbox dense v-model="result.complex_result.show_angle_measure" v-bind:label="$t('Show angle measure')"
                                    id="settings-complex-show-angle-measure" />
                            </div>
                        </q-tab-panel>
                    </q-tab-panels>
                </div>
            </div>
        </q-card-section>

        <q-separator />

        <div class="q-pa-md q-gutter-sm">
            <q-btn unelevated class="bg-primary text-white" id="submit" type="submit" v-bind:label="$t('OK')" />
            <q-btn unelevated class="text-blue" type="reset" v-bind:label="$t('Cancel')" />
        </div>
        </q-form>
    </q-card>
</q-dialog>
</template>

<script lang="ts">
import { ref, reactive, computed, nextTick, defineComponent } from 'vue'
import { useStore } from 'vuex'
import { useQuasar } from 'quasar'
import { useI18n } from 'vue-i18n'
import { api } from 'boot/boot'
import { changeLanguage } from 'boot/locale'
import ColorPickerDialog from 'layouts/ColorPickerDialog.vue'
import type { ResultSettings } from 'components/user_settings'
import { toolbars, languages, log_levels, click_link_variants, angle_measures, integer_notations, fraction_forms, complex_forms, colors,
    number_gaps,
    result_labels, defaultUserSettings, colorToHex, colorToInt, initialResultSettings, withUserResultSettings } from 'components/user_settings'

//The draft of the dialog: the application settings, the colors as hex strings, the delays in seconds
interface SettingsDraft
{
    language: string;
    log_level: number;
    click_link: number;
    undo_size: number;
    auto_prompt: boolean;
    toolbars: Record<string, boolean>;
    use_numbers_gaps: boolean;
    binary_gap: number;
    octal_gap: number;
    decimal_gap: number;
    hexadecimal_gap: number;
    solve_delay: number;
    service_timeout: number;
    //the colors by the settings key
    [key: string]: unknown;
}

//a selected group of the page tree shows its first page like in the desktop
const page_groups: Record<string, string> =
{
    basic: 'system',
    formula: 'fonts',
    calculator: 'computation'
};

export default defineComponent(
{
    name: 'SettingsDialog',

    setup()
    {
        const store = useStore();
        const $q = useQuasar();
        const tr = useI18n();
        const settingsDialog = ref(null);

        const stored: Record<string, unknown> = store.state.editor.settings || {};
        const defaults = defaultUserSettings();

        //the settings are kept as a draft until the dialog is accepted, the colors are edited as hex strings
        const draft = reactive<SettingsDraft>({
            language: store.state.editor.language || 'en',
            log_level: stored.log_level ?? defaults.log_level,
            click_link: stored.click_link === 1 ? 1 : 0,
            undo_size: stored.undo_size ?? defaults.undo_size,
            auto_prompt: stored.auto_prompt ?? defaults.auto_prompt,
            toolbars: { ...store.state.editor.toolbars },
            use_numbers_gaps: stored.use_numbers_gaps ?? defaults.use_numbers_gaps,
            binary_gap: stored.binary_gap ?? defaults.binary_gap,
            octal_gap: stored.octal_gap ?? defaults.octal_gap,
            decimal_gap: stored.decimal_gap ?? defaults.decimal_gap,
            hexadecimal_gap: stored.hexadecimal_gap ?? defaults.hexadecimal_gap,
            //the delays are entered in seconds
            solve_delay: (stored.solve_delay ?? defaults.solve_delay) / 1000,
            service_timeout: (stored.service_timeout ?? defaults.service_timeout) / 1000
        });
        for (const color of colors)
            draft[color.key] = colorToHex((stored[color.key] ?? defaults[color.key]) as number);

        //the result settings are the defaults for new documents
        const initial_result = initialResultSettings(stored);
        const result = reactive(JSON.parse(JSON.stringify(initial_result)));
        const selected_result = ref(-1);
        const resultTab = ref('real');

        const page = ref('system');
        const page_tree = computed(() =>
            [
                {
                    label: tr.t('Basic'), name: 'basic', children: [
                        { label: tr.t('System'), name: 'system' },
                        { label: tr.t('Documents'), name: 'documents' },
                        { label: tr.t('Interface'), name: 'interface' }
                    ]
                },
                {
                    label: tr.t('Formula'), name: 'formula', children: [
                        { label: tr.t('Fonts'), name: 'fonts' },
                        { label: tr.t('Colors'), name: 'colors' }
                    ]
                },
                {
                    label: tr.t('Calculator'), name: 'calculator', children: [
                        { label: tr.t('Computation'), name: 'computation' },
                        { label: tr.t('Result'), name: 'result' }
                    ]
                }
            ]);

        const onPageSelected = (name: string | null) =>
        {
            if (name)
                page.value = page_groups[name] || name;
        };

        const rangeRule = (min: number, max: number) => (val: unknown) =>
            (typeof val === 'number' && val >= min && val <= max) || tr.t('The field must be inside {min} and {max}', { min: min, max: max });

        //a rule of a field of a result tab: an invalid value shows its tab, the panels of the other tabs are not in the dom
        const tabRule = (tab: string, min: number, max: number) => (val: unknown) =>
        {
            const message = rangeRule(min, max)(val);
            if (message !== true)
                resultTab.value = tab;
            return message;
        };

        //Up and Down move the enabled flag together with the result type
        const moveResult = (direction: number) =>
        {
            const p = selected_result.value;
            const to = p + direction;
            const order = result.auto_result.results_order;
            if (p < 0 || to < 0 || to >= order.length)
                return;
            const enabled = result.auto_result.results_enabled;
            [order[p], order[to]] = [order[to], order[p]];
            [enabled[p], enabled[to]] = [enabled[to], enabled[p]];
            selected_result.value = to;
        };

        //at least one result type must stay enabled
        const enableResult = (index: number, value: boolean) =>
        {
            const enabled = result.auto_result.results_enabled;
            if (value || enabled.filter((e, i) => i !== index && e).length > 0)
                enabled[index] = value;
        };

        const onValidationError = () =>
        {
            //show the page and the result tab with the first invalid field
            nextTick(() =>
            {
                const invalid = document.getElementById('settings-dialog')?.querySelector('.settings-body .q-field--error');
                if (!invalid)
                    return;
                const tab = invalid.closest('[data-result-tab]');
                if (tab)
                    resultTab.value = tab.getAttribute('data-result-tab');
                const page_element = invalid.closest('[data-settings-page]');
                if (page_element)
                    page.value = page_element.getAttribute('data-settings-page');
            });
        };

        const onReset = () =>
        {
            settingsDialog.value.hide();
        };

        const onSubmit = () =>
        {
            const settings: Record<string, unknown> = { ...store.state.editor.settings };
            for (const key of Object.keys(defaults))
                settings[key] = draft[key];
            for (const color of colors)
                settings[color.key] = colorToInt(draft[color.key] as string);
            settings.use_numbers_gaps = draft.use_numbers_gaps === true;
            settings.auto_prompt = draft.auto_prompt === true;
            settings.solve_delay = Math.round(draft.solve_delay * 1000);
            settings.service_timeout = Math.round(draft.service_timeout * 1000);

            //the result settings are stored only once they are changed, they are the defaults for new documents
            const result_changed = JSON.stringify(result) !== JSON.stringify(initial_result);
            if (result_changed)
                Object.assign(settings, JSON.parse(JSON.stringify(result)));

            store.commit('editor/setSettings', settings);

            if (result_changed)
            {
                //the changed result settings are applied to the open document without an undo entry, like the other settings
                store.commit('editor/setNoUndoConfig', true);
                store.commit('editor/setConfig', withUserResultSettings(store.state.editor.config, settings as Record<string, unknown> & ResultSettings));
            }

            for (const toolbar of toolbars)
            {
                if (draft.toolbars[toolbar.name] !== store.state.editor.toolbars[toolbar.name])
                    store.commit('editor/setToolbarVisible', { name: toolbar.name, visible: draft.toolbars[toolbar.name] });
            }

            if (draft.language !== store.state.editor.language)
                changeLanguage(store, draft.language);

            if (store.state.login.login != '')
            {
                api.post('/service/set-user-settings',
                    {
                        settings: JSON.stringify(settings)
                    },
                    {
                        headers:
                        {
                            access_token: store.state.login.access_token
                        }
                    }
                    ).catch(
                        function(response)
                        {
                            console.log(response);
                        }
                    );
            }
            settingsDialog.value.hide();
        };

        const onColor = (key: string) =>
        {
            store.commit('editor/setDialogColor', draft[key]);
            $q.dialog({
                component: ColorPickerDialog
            })
            .onOk(() => {
                draft[key] = store.state.editor.dialog_color;
            })
        };

        return {
            store,
            tr,
            settingsDialog,
            page,
            page_tree,
            onPageSelected,
            draft,
            languages,
            log_levels,
            click_link_variants,
            toolbar_list: toolbars,
            color_list: colors,
            number_gap_list: number_gaps,
            angle_measures,
            fraction_forms,
            integer_notations,
            complex_forms,
            result_labels,
            result,
            selected_result,
            resultTab,
            rangeRule,
            tabRule,
            moveResult,
            enableResult,
            onValidationError,
            onSubmit,
            onReset,
            onColor
        }
    },

    methods:
    {
        show()
        {
            this.$refs.settingsDialog.show();
        },

        hide()
        {
            this.$refs.settingsDialog.hide();
        },

        onDialogHide()
        {
            this.$emit('hide');
        }
    }
})
</script>

<style scoped>
.settings-card
{
    width: 760px;
    max-width: 95vw;
}

.settings-body
{
    max-height: 65vh;
    overflow-y: auto;
}

.settings-color
{
    width: 56px;
    height: 24px;
    border: 1px solid rgba(0, 0, 0, 0.3);
}

.settings-result-order
{
    max-height: 212px;
    overflow-y: auto;
}

.settings-result-selected
{
    background-color: rgba(25, 118, 210, 0.12);
}
</style>
