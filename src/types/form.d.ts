import type { ValidationRuleCollection } from '@vuelidate/core';

export type FormFieldType = 'email' | 'text' | 'textarea';

export interface IsFormField {
  autocomplete?: string;
  disclaimer?: string;
  label: string;
  name: string;
  required: boolean;
  type: FormFieldType;
  validation?: ValidationRuleCollection;
}

export type Recaptcha = {
  ready: (cb: () => void) => void;
  render: (el: HTMLElement, options: { sitekey: string }) => number;
  getResponse: (widgetId?: number) => string;
  reset: (widgetId?: number) => void;
};
