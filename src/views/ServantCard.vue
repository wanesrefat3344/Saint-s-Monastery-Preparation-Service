<template>
  <div class="min-h-screen bg-page py-8 px-4" dir="rtl">
    <div class="max-w-4xl mx-auto">

      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 print:hidden">
        <div class="flex items-start gap-3">
          <button
            type="button"
            @click="goBack"
            class="mt-1 shrink-0 w-10 h-10 rounded-full bg-card border border-border text-navy flex items-center justify-center hover:bg-navy hover:text-white transition-colors"
            aria-label="رجوع"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
          <div>
            <h1 class="text-2xl font-bold text-navy">بطاقة الخادم</h1>
            <p class="text-sm text-navy/60 mt-1">الباركود فيه رقم الخادم — استخدمه في تسجيل الحضور</p>
          </div>
        </div>

        <div class="flex gap-2 flex-wrap">
          <button
            @click="printCard"
            class="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm text-white font-medium hover:opacity-90"
          >
            🖨️ طباعة
          </button>
          <button
            @click="downloadPNG"
            :disabled="downloading"
            class="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm text-navy/70 hover:text-brand"
          >
            {{ downloading ? '...' : '🖼️ تحميل PNG' }}
          </button>
          <router-link
            to="/servant-attendance"
            class="inline-flex items-center gap-2 rounded-lg bg-success px-4 py-2 text-sm text-white font-medium hover:opacity-90"
          >
            ✓ حضور الخدام
          </router-link>
        </div>
      </div>

      <!-- Success -->
      <transition name="fade">
        <div
          v-if="successMessage"
          class="mb-4 rounded-lg bg-success/10 border border-success text-success px-4 py-3 text-sm print:hidden"
        >
          {{ successMessage }}
        </div>
      </transition>

      <!-- Loading -->
      <div v-if="loading" class="card text-center py-16">
        <div class="animate-spin w-8 h-8 mx-auto text-navy/40 border-2 border-navy/20 border-t-navy rounded-full"></div>
        <p class="mt-4 text-navy/60">جارٍ تحميل البطاقة...</p>
      </div>

      <!-- Error -->
      <div v-else-if="error" class="card text-center py-16">
        <p class="text-danger mb-4">{{ error }}</p>
        <button @click="loadServant" class="btn-primary">إعادة المحاولة</button>
      </div>

      <!-- Card -->
      <div v-else-if="servant" id="sv-print-area">
        <p class="text-xs text-navy/50 mb-3 text-center print:hidden">معاينة البطاقة</p>

        <div class="sv-wrap">
          <div class="sv-card" ref="cardEl">
            <img :src="logo" alt="" class="sv-watermark" />

            <!-- الهيدر -->
            <div class="sv-header">
              <div class="sv-logo">
                <div class="sv-badge">
                  <img :src="logo" alt="لوجو الخدمة" />
                </div>
                <div>
                  <p class="sv-title">خدمة إعدادي</p>
                  <p class="sv-sub">دير القديسين بالطود</p>
                </div>
              </div>
              <div class="sv-ribbon">خادم</div>
            </div>

            <!-- المحتوى -->
            <div class="sv-body">
              <div class="sv-qr">
                <canvas ref="qrCanvas" class="sv-qr-canvas"></canvas>
              </div>

              <div class="sv-info">
                <p class="sv-name">{{ servant.name }}</p>

                <div class="sv-chips">
                  <span class="sv-chip sv-chip-gold">⭐ {{ roleLabel(servant.role) }}</span>
                  <span class="sv-chip sv-chip-rose">#{{ servant.id }}</span>
                </div>

                <div v-if="servant.email" class="sv-row">
                  <span>✉️</span>
                  <span dir="ltr" class="sv-email">{{ servant.email }}</span>
                </div>
              </div>
            </div>

            <div class="sv-footer">🎫 بطاقة خادم — احتفظ بها</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import QRCode from 'qrcode'
import html2canvas from 'html2canvas'
import api from '../api/client'
import logo from '../assets/logo.jpeg'

const route = useRoute()
const router = useRouter()

const servant = ref(null)
const loading = ref(true)
const error = ref('')
const downloading = ref(false)
const successMessage = ref('')
const qrCanvas = ref(null)
const cardEl = ref(null)

function roleLabel(role) {
  return { admin: 'أدمن', servant: 'خادم', co_servant: 'مساعد', group_leader: 'ليدر', reader: 'قارئ' }[role] || role
}

async function loadServant() {
  loading.value = true
  error.value = ''
  try {
    // نفس الـ endpoint اللي صفحة حضور الخدام بتستخدمه — مفيش باك جديد
    const { data } = await api.get('/team/servants')
    const found = (data || []).find((s) => Number(s.id) === Number(route.params.id))
    if (!found) {
      error.value = 'الخادم مش موجود'
      return
    }
    servant.value = found
    loading.value = false
    await nextTick()
    await generateQR()
  } catch (e) {
    console.error(e)
    error.value = e.response?.data?.message || 'فشل تحميل بيانات الخادم'
  } finally {
    loading.value = false
  }
}

async function generateQR() {
  if (!qrCanvas.value) return
  try {
    // الباركود فيه رقم الخادم بس — زي المخدومين
    await QRCode.toCanvas(qrCanvas.value, String(servant.value.id), {
      width: 300,
      margin: 1,
      color: { dark: '#5B1730', light: '#FFFFFF' },
      errorCorrectionLevel: 'M',
    })
  } catch (e) {
    console.error('QR error:', e)
  }
}

function printCard() {
  window.print()
}

async function downloadPNG() {
  if (!cardEl.value) return
  downloading.value = true
  try {
    if (document.fonts?.ready) await document.fonts.ready
    const canvas = await html2canvas(cardEl.value, {
      scale: 4,
      backgroundColor: '#FFFFFF',
      useCORS: true,
      logging: false,
    })
    const a = document.createElement('a')
    a.href = canvas.toDataURL('image/png')
    a.download = `بطاقة_خادم_${servant.value.name}_${servant.value.id}.png`
    a.click()
    successMessage.value = 'تم تحميل البطاقة كصورة ✅'
    setTimeout(() => (successMessage.value = ''), 2500)
  } catch (e) {
    console.error(e)
    alert('فشل تحميل الصورة')
  } finally {
    downloading.value = false
  }
}

function goBack() {
  if (window.history.length > 1) router.back()
  else router.push('/servants')
}

onMounted(loadServant)
</script>

<style>
/*
  كل المقاسات بوحدة em:
  - الشاشة: 16px → عرض 400px
  - الطباعة: 3.4mm → عرض 85mm
  الأسماء كلها بتبدأ بـ sv- عشان متتعارضش مع كارنيه المخدومين
*/
:root {
  --sv-wine: #5b1730;
  --sv-rose: #a63a5c;
  --sv-gold: #e0b45a;
  --sv-gold-soft: #fbf1dc;
  --sv-blush: #f9e8ee;
  --sv-text: #5a3a47;
  --sv-muted: #a08c95;
}

.sv-wrap {
  display: flex;
  justify-content: center;
}

.sv-card {
  position: relative;
  overflow: hidden;
  font-size: 16px;
  width: 25em;
  max-width: 100%;
  height: 15.9em;
  background: #fff;
  border-radius: 0.9em;
  border: 1px solid #ecd9e0;
  box-shadow: 0 0.5em 1.6em rgba(91, 23, 48, 0.16);
  font-family: 'Cairo', system-ui, sans-serif;
  display: flex;
  flex-direction: column;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

.sv-watermark {
  position: absolute;
  top: 3.3em;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  height: calc(100% - 3.3em);
  width: auto;
  max-width: 80%;
  object-fit: contain;
  opacity: 0.07;
  pointer-events: none;
  user-select: none;
  z-index: 0;
}

/* الهيدر */
.sv-header {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 3.3em;
  padding: 0 1em;
  color: #fff;
  background: linear-gradient(115deg, var(--sv-wine) 0%, var(--sv-rose) 100%);
  border-bottom: 0.2em solid var(--sv-gold);
  flex-shrink: 0;
}

.sv-logo {
  display: flex;
  align-items: center;
  gap: 0.6em;
}

.sv-badge {
  width: 2.3em;
  height: 2.3em;
  border-radius: 50%;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.15em;
  box-shadow: 0 0 0 0.12em rgba(255, 255, 255, 0.35);
  flex-shrink: 0;
}

.sv-badge img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  border-radius: 50%;
}

.sv-title {
  margin: 0;
  font-size: 0.95em;
  font-weight: 700;
  line-height: 1.6;
}

.sv-sub {
  margin: 0;
  font-size: 0.6em;
  line-height: 1.6;
  color: rgba(255, 255, 255, 0.8);
}

/* شريط "خادم" */
.sv-ribbon {
  font-size: 0.95em;
  font-weight: 800;
  letter-spacing: 0.05em;
  color: var(--sv-wine);
  background: var(--sv-gold);
  padding: 0.1em 1.1em;
  line-height: 1.7;
  border-radius: 0.3em;
  box-shadow: 0 0.1em 0.3em rgba(0, 0, 0, 0.18);
}

/* المحتوى */
.sv-body {
  position: relative;
  z-index: 1;
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  gap: 0.9em;
  padding: 0.5em 1em 0.3em;
}

.sv-qr {
  flex-shrink: 0;
  background: #fff;
  border: 0.12em solid var(--sv-gold);
  border-radius: 0.6em;
  padding: 0.3em;
  box-shadow: 0 0.15em 0.5em rgba(91, 23, 48, 0.1);
}

.sv-qr-canvas {
  display: block;
  width: 5.6em !important;
  height: 5.6em !important;
}

.sv-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.35em;
}

.sv-name {
  margin: 0;
  font-size: 1.1em;
  font-weight: 700;
  color: var(--sv-wine);
  line-height: 1.6;
  white-space: normal;
  word-break: break-word;
}

.sv-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3em;
}

.sv-chip {
  font-size: 0.62em;
  font-weight: 600;
  padding: 0.1em 0.75em;
  line-height: 1.7;
  border-radius: 99em;
  white-space: nowrap;
}

.sv-chip-gold {
  background: var(--sv-gold-soft);
  color: #8a6420;
}

.sv-chip-rose {
  background: var(--sv-blush);
  color: var(--sv-rose);
  direction: ltr;
}

.sv-row {
  display: flex;
  align-items: center;
  gap: 0.4em;
  font-size: 0.6em;
  color: var(--sv-text);
  line-height: 1.7;
}

.sv-email {
  word-break: break-all;
}

.sv-footer {
  position: relative;
  z-index: 1;
  padding: 0.4em 0 0.5em;
  line-height: 1.8;
  font-size: 0.5em;
  text-align: center;
  color: var(--sv-muted);
  background: var(--sv-blush);
}

/* ===== Print ===== */
@media print {
  @page {
    size: A4;
    margin: 10mm;
  }

  body * {
    visibility: hidden;
  }

  #sv-print-area,
  #sv-print-area * {
    visibility: visible;
  }

  #sv-print-area {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    background: white;
  }

  .sv-wrap {
    padding: 5mm 0;
  }

  .sv-card {
    font-size: 3.4mm; /* 25em = 85mm */
    width: 85mm;
    height: 54mm;
    box-shadow: none;
    border: 0.2mm dashed #c9b3bb;
    border-radius: 3mm;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .print\:hidden {
    display: none !important;
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>