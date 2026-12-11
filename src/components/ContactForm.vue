<script setup lang="ts">
import AlertMessage from '@/components/AlertMessage.vue';
import FormField from '@/components/FormField.vue';
import { contactForm, nameField } from '@/constants/form';
import { successPage } from '@/constants/navigation';
import { getFormModel, getValidation } from '@/helpers';
import type { Recaptcha } from '@/types/form';
import emailjs from '@emailjs/browser';
import { useVuelidate } from '@vuelidate/core';
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

const formId = 'contact-form';
const router = useRouter();
const isProcessing = ref(false);
const hasError = ref(false);
const hasCaptchaError = ref(false);
const model = ref(getFormModel(contactForm));
const recaptchaEl = ref<HTMLElement | null>(null);
const widgetId = ref<number | undefined>(undefined);

const v$ = useVuelidate(getValidation(contactForm), model);
const getRecaptcha = () => (window as unknown as { grecaptcha?: Recaptcha }).grecaptcha;

const onChange = (fieldId: string, e: Event) => {
  const value = (e.target as HTMLInputElement).value;
  model.value = {
    ...model.value,
    [fieldId]: value,
  };
};

const onSubmit = async (e: Event) => {
  isProcessing.value = true;
  hasError.value = false;
  hasCaptchaError.value = false;

  const form = e.target as HTMLFormElement;

  const honeypot = form.elements.namedItem('website') as HTMLInputElement | null;
  if (honeypot?.value) {
    isProcessing.value = false;
    router.push({ name: successPage.name });
    return;
  }

  const isValid = await v$.value.$validate();
  if (!isValid) {
    isProcessing.value = false;
    return;
  }

  if (!getRecaptcha()?.getResponse(widgetId.value)) {
    hasCaptchaError.value = true;
    isProcessing.value = false;
    return;
  }

  try {
    // sendForm picks up the g-recaptcha-response field the widget adds inside the form
    const response = await emailjs.sendForm(
      import.meta.env.VITE_EMAILJS_SERVICE_ID,
      import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
      form,
      import.meta.env.VITE_EMAILJS_KEY,
    );

    if (response.status === 200) {
      const nameValue = model.value[nameField.name];
      router.push({ name: successPage.name, query: { name: nameValue ? nameValue : '' } });
    }
  } catch (error) {
    hasError.value = true;
    console.error(error);
    getRecaptcha()?.reset(widgetId.value); // tokens are single-use, so reset for a retry
  } finally {
    isProcessing.value = false;
  }
};

onMounted(() => {
  getRecaptcha()?.ready(() => {
    if (recaptchaEl.value) {
      widgetId.value = getRecaptcha()!.render(recaptchaEl.value, {
        sitekey: import.meta.env.VITE_RECAPTCHA_SITE_KEY,
      });
    }
  });
});
</script>

<template>
  <form :name="formId" @submit.prevent="onSubmit" novalidate>
    <AlertMessage v-if="hasError" message="There was an issue sending the message, try again later." />
    <AlertMessage v-if="hasCaptchaError" message='Please tick the "I&apos;m not a robot" box.' />
    <FormField
      v-for="formField in contactForm"
      :key="formField.name"
      :formField="formField"
      :formId="formId"
      :errors="v$[formField.name].$errors"
      @onChange="(e: Event) => onChange(formField.name, e)"
    />

    <!-- Honeypot -->
    <input
      type="text"
      name="website"
      tabindex="-1"
      autocomplete="off"
      aria-hidden="true"
      style="position: absolute; left: -9999px"
    />

    <div ref="recaptchaEl"></div>
    <button type="submit" :disabled="isProcessing">Send Message</button>
  </form>
</template>
