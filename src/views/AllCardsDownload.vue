<template>
  <div class="min-h-screen bg-page py-8 px-4" dir="rtl">
    <div class="max-w-xl mx-auto card text-center py-10">
      <h1 class="text-2xl font-bold text-navy mb-2">تحميل كل البطاقات</h1>
      <p class="text-sm text-navy/60 mb-6">هيتم تنزيل كل البطاقات في ملف ZIP واحد</p>

      <button
        @click="downloadAll"
        :disabled="running"
        class="rounded-lg bg-brand px-6 py-3 text-white font-medium disabled:opacity-50"
      >
        {{ running ? 'جارٍ التحميل...' : '📦 تحميل كل البطاقات' }}
      </button>

      <div v-if="running || done" class="mt-6">
        <div class="h-3 w-full bg-navy/10 rounded-full overflow-hidden">
          <div class="h-full bg-success transition-all" :style="{ width: percent + '%' }"></div>
        </div>
        <p class="text-sm text-navy/60 mt-2">{{ current }} / {{ total }}</p>
      </div>

      <p v-if="error" class="text-danger mt-4">{{ error }}</p>
    </div>

    <!-- بطاقة مخفية بتتصوّر منها كل البطاقات -->
    <div class="offscreen">
      <div v-if="member" ref="cardEl" class="member-card">
        <img :src="watermarkLogo" alt="" class="card-watermark" />

        <div class="card-header">
          <div class="card-logo">
            <div class="logo-badge"><img :src="logo" alt="" /></div>
            <div>
              <p class="logo-title">خدمة إعدادي</p>
              <p class="logo-sub">دير القديسين بالطود</p>
            </div>
          </div>
          <div class="card-id">#{{ member.id }}</div>
        </div>

        <div class="card-body">
          <div class="card-qr"><canvas ref="qrCanvas" class="qr-canvas"></canvas></div>
          <div class="card-info">
            <p class="info-name">{{ member.full_name }}</p>
            <div class="chips">
              <span class="chip chip-gold">📚 {{ member.grade || '—' }}</span>
              <span v-if="member.group_name" class="chip chip-blue">👥 {{ member.group_name }}</span>
            </div>
            <div v-if="member.servant_name" class="info-row"><span class="info-icon">👤</span><span>{{ member.servant_name }}</span></div>
            <div v-if="member.address" class="info-row"><span class="info-icon">📍</span><span>{{ member.address }}</span></div>
          </div>
        </div>

        <div class="card-parent">
          <span class="info-icon">👨‍👩‍👦</span>
          <span>{{ member.parent_name || '—' }}</span>
          <span class="dot">•</span>
          <span dir="ltr">{{ member.parent_phone || '—' }}</span>
        </div>

        <div class="card-footer">🎫 بطاقة مخدوم — احتفظ بها</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, nextTick } from 'vue'
import QRCode from 'qrcode'
import html2canvas from 'html2canvas'
import JSZip from 'jszip'
import { saveAs } from 'file-saver'
import api from '../api/client'
import logo from '../assets/logo.jpeg'
import watermarkLogo from '../assets/logo.jpeg'

const member = ref(null)
const cardEl = ref(null)
const qrCanvas = ref(null)
const running = ref(false)
const done = ref(false)
const error = ref('')
const current = ref(0)
const total = ref(0)
const percent = ref(0)

const qrOptions = {
  width: 300,
  margin: 1,
  color: { dark: '#16324F', light: '#FFFFFF' },
  errorCorrectionLevel: 'M',
}

const safeName = (s) => String(s).replace(/[\\/:*?"<>|]/g, '').trim()

async function downloadAll() {
  running.value = true
  done.value = false
  error.value = ''
  current.value = 0

  try {
    // 1) هات كل المخدومين
    const { data } = await api.get('/members')   // ⚠️ عدّل الـ endpoint لو مختلف
    const list = Array.isArray(data) ? data : data.members || data.data || []
    total.value = list.length

    const zip = new JSZip()

    for (const m of list) {
      member.value = m
      await nextTick()
      await QRCode.toCanvas(qrCanvas.value, String(m.id), qrOptions)
      if (document.fonts?.ready) await document.fonts.ready

      const canvas = await html2canvas(cardEl.value, {
        scale: 3,
        backgroundColor: '#FFFFFF',
        useCORS: true,
        logging: false,
      })
      const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'))
      zip.file(`${m.id}_${safeName(m.full_name)}.png`, blob)

      current.value++
      percent.value = Math.round((current.value / total.value) * 100)
    }

    // 2) نزّل الـ ZIP
    const content = await zip.generateAsync({ type: 'blob' })
    saveAs(content, 'all_cards.zip')
    done.value = true
  } catch (e) {
    console.error(e)
    error.value = 'حصل خطأ أثناء التحميل'
  } finally {
    running.value = false
  }
}
</script>

<style>
/* بطاقة مخفية بره الشاشة (مش display:none عشان html2canvas يقدر يصوّرها) */
.offscreen {
  position: fixed;
  left: -10000px;
  top: 0;
}
/*
  كل المقاسات داخل الكارت بوحدة em،
  فالكارت بيتكبر ويصغر بتغيير font-size بس:
  - الشاشة: 16px  → عرض 400px
  - الطباعة: 3.4mm → عرض 85mm بالظبط
*/
:root {
  --c-navy: #16324f;
  --c-sea: #2b6a8a;
  --c-gold: #d6a756;
  --c-gold-soft: #fbf3e2;
  --c-sky: #eaf3f8;
  --c-text: #3d5a6e;
  --c-muted: #8fa0af;
}

.cards-grid {
  display: flex;
  justify-content: center;
}

.member-card {
  position: relative;
  overflow: hidden;
  font-size: 16px;
  width: 25em;
  max-width: 100%;
  height: 15.9em;
  background: #fff;
  border-radius: 0.9em;
  border: 1px solid #dfe8ee;
  box-shadow: 0 0.5em 1.6em rgba(22, 50, 79, 0.14);
  font-family: 'Cairo', system-ui, sans-serif;
  display: flex;
  flex-direction: column;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

/* على الشاشة: معاينة كارت واحد بس */
.member-card:not(:first-child) {
  display: none;
}

/* العلامة المائية */
.card-watermark {
  position: absolute;
  top: 3.3em;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  height: calc(100% - 3.3em);
  width: auto;
  max-width: 80%;
  object-fit: contain;
  opacity: 0.08;
  pointer-events: none;
  user-select: none;
  z-index: 0;
}

/* الهيدر */
.card-header {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 3.3em;
  padding: 0 1em;
  color: #fff;
  background: linear-gradient(115deg, var(--c-navy) 0%, var(--c-sea) 100%);
  border-bottom: 0.2em solid var(--c-gold);
  flex-shrink: 0;
}

.card-logo {
  display: flex;
  align-items: center;
  gap: 0.6em;
}

.logo-badge {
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

.logo-badge img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  border-radius: 50%;
}

.logo-title {
  margin: 0;
  font-size: 0.95em;
  font-weight: 700;
  line-height: 1.6;
}

.logo-sub {
  margin: 0;
  font-size: 0.6em;
  line-height: 1.6;
  color: rgba(255, 255, 255, 0.78);
}

.card-id {
  direction: ltr;
  font-size: 0.8em;
  font-weight: 700;
  color: var(--c-navy);
  background: var(--c-gold);
  padding: 0.15em 0.8em;
  line-height: 1.7;
  border-radius: 99em;
}

/* المحتوى */
.card-body {
  position: relative;
  z-index: 1;
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  gap: 0.9em;
  padding: 0.5em 1em 0.3em;
}

.card-qr {
  flex-shrink: 0;
  background: #fff;
  border: 1px solid #e3ebf0;
  border-radius: 0.6em;
  padding: 0.3em;
  box-shadow: 0 0.15em 0.5em rgba(22, 50, 79, 0.08);
}

.qr-canvas {
  display: block;
  width: 5.4em !important;
  height: 5.4em !important;
}

.card-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.3em;
}

.info-name {
  margin: 0;
  font-size: 1.05em;
  font-weight: 700;
  color: var(--c-navy);
  line-height: 1.6;
  white-space: normal;
  word-break: break-word;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3em;
}

.chip {
  font-size: 0.6em;
  font-weight: 600;
  padding: 0.1em 0.7em;
  line-height: 1.7;
  border-radius: 99em;
  white-space: nowrap;
}

.chip-gold {
  background: var(--c-gold-soft);
  color: #8a6420;
}

.chip-blue {
  background: var(--c-sky);
  color: var(--c-sea);
}

.info-row {
  display: flex;
  align-items: center;
  gap: 0.4em;
  font-size: 0.6em;
  color: var(--c-text);
  line-height: 1.7;
  white-space: normal;
}

.info-icon {
  flex-shrink: 0;
  font-size: 1em;
}

/* ولي الأمر */
.card-parent {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 0.4em;
  margin: 0 1em;
  padding: 0.3em 0.8em;
  font-size: 0.62em;
  line-height: 1.8;
  color: var(--c-text);
  background: rgba(234, 243, 248, 0.85);
  border-radius: 0.6em;
  flex-wrap: wrap;
}

.card-parent .dot {
  color: var(--c-gold);
}

.card-footer {
  position: relative;
  z-index: 1;
  padding: 0.35em 0 0.45em;
  line-height: 1.8;
  font-size: 0.5em;
  text-align: center;
  color: var(--c-muted);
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

  #print-area,
  #print-area * {
    visibility: visible;
  }

  #print-area {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    background: white;
  }

  .cards-grid {
    display: grid !important;
    grid-template-columns: repeat(2, 85mm);
    justify-content: center;
    gap: 8mm;
    padding: 5mm 0;
  }

  .member-card,
  .member-card:not(:first-child) {
    display: flex !important;
    font-size: 3.4mm; /* 25em = 85mm */
    width: 85mm;
    height: 54mm;
    box-shadow: none;
    border: 0.2mm dashed #b8c4cc;
    border-radius: 3mm;
    page-break-inside: avoid;
    break-inside: avoid;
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