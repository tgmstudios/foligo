<template>
  <section v-if="state?.enabled || error" class="bg-gray-800 rounded-lg border border-gray-700 p-6">
    <h3 class="text-lg font-semibold text-white">Plan &amp; billing</h3>
    <p v-if="error" role="alert" class="mt-3 text-red-400">{{ error }}</p>
    <p v-if="loading" class="mt-4 text-gray-400">Loading plans…</p>
    <div v-else-if="state" class="mt-4 space-y-4">
      <p class="text-sm text-gray-300">
        Current plan: <strong class="text-white">{{ currentName }}</strong>
        <template v-if="subscribed">
          ({{ state.subscription.status }})
          <span v-if="state.subscription.cancelAtPeriodEnd"> · ends {{ date(state.subscription.currentPeriodEnd) }}</span>
          <span v-else-if="state.subscription.currentPeriodEnd"> · renews {{ date(state.subscription.currentPeriodEnd) }}</span>
        </template>
      </p>
      <div class="grid gap-3 sm:grid-cols-3">
        <div v-for="plan in state.plans" :key="plan.key" class="rounded border p-4" :class="plan.key === currentKey ? 'border-primary-500' : 'border-gray-700'">
          <p class="font-medium text-white">{{ plan.name }}</p>
          <p class="mt-1 text-2xl font-semibold text-white">{{ price(plan) }}</p>
          <p v-if="plan.description" class="mt-1 text-sm text-gray-400">{{ plan.description }}</p>
          <ul class="mt-2 text-sm text-gray-400 space-y-1 list-disc list-inside">
            <li v-for="item in plan.highlights" :key="item">{{ item }}</li>
          </ul>
          <p v-if="plan.key === currentKey" class="mt-3 text-sm text-green-400">Your plan</p>
          <button v-else-if="!subscribed && plan.purchasable" type="button" :disabled="busy" class="mt-3 px-4 py-2 bg-primary-600 rounded text-white disabled:opacity-50" @click="checkout(plan.key)">Subscribe to {{ plan.name }}</button>
        </div>
      </div>
      <p v-if="subscribed" class="text-sm text-gray-400">To switch plans, use the billing portal.</p>
      <button v-if="state.subscription" type="button" :disabled="busy" class="px-4 py-2 bg-gray-700 rounded text-white disabled:opacity-50" @click="portal">Manage subscription &amp; invoices</button>
    </div>
  </section>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import api from '@/services/api'
import { createCheckoutAttemptStore } from './checkoutAttempt.js'
const checkoutAttempts = createCheckoutAttemptStore()
const state = ref<any>(null)
const loading = ref(true); const busy = ref(false); const error = ref('')
const subscribed = computed(() => ['active', 'trialing', 'past_due'].includes(state.value?.subscription?.status))
const currentKey = computed(() => subscribed.value ? state.value.subscription.planKey : 'free')
const currentName = computed(() => state.value.plans.find((plan: any) => plan.key === currentKey.value)?.name || currentKey.value)
const price = (plan: any) => !plan.priceUsd ? '$0' : `$${Number.isInteger(plan.priceUsd) ? plan.priceUsd : plan.priceUsd.toFixed(2)}/${plan.interval || 'month'}`
const date = (value: string) => new Date(value).toLocaleDateString()
const message = (e: any) => e.response?.data?.error || 'Billing request failed'
async function load() {
  try { state.value = (await api.get('/billing/plans')).data } catch (e) { error.value = message(e) } finally { loading.value = false }
}
async function redirect(path: string, body?: object, onSuccess?: () => void, onFailure?: (e: any) => void) {
  busy.value = true; error.value = ''
  try {
    const url = (await api.post(path, body)).data.url
    onSuccess?.()
    window.location.assign(url)
  } catch (e) {
    onFailure?.(e)
    error.value = message(e); busy.value = false
  }
}
const checkout = (planKey: string) => {
  const attemptId = checkoutAttempts.get(planKey)
  return redirect('/billing/checkout', { planKey, attemptId },
    () => checkoutAttempts.clear(planKey),
    (e) => { if ([409, 410].includes(e.response?.status)) checkoutAttempts.clear(planKey) },
  )
}
const portal = () => redirect('/billing/portal')
onMounted(load)
</script>
