<template>
  <div class="rdl min-h-screen px-4 sm:px-6 py-6 sm:py-9 pb-24" dir="rtl">
    <div class="max-w-2xl mx-auto">

      <!-- الهيرو -->
      <section class="rdl-hero mb-5">
        <svg viewBox="0 0 200 200" class="absolute -start-16 -bottom-20 w-64 h-64 pointer-events-none" aria-hidden="true">
          <circle cx="100" cy="100" r="96" fill="none" stroke="rgb(255 255 255 / .07)" stroke-width="1.5" />
          <circle cx="100" cy="100" r="68" fill="none" stroke="rgb(255 255 255 / .07)" stroke-width="1.5" />
          <path fill="rgb(255 255 255 / .06)" d="M92 52h16v40h40v16h-40v40H92v-40H52V92h40z" />
        </svg>

        <div class="relative p-6 sm:p-8">
          <span class="rdl-pill">قراءات الإنجيل</span>
          <h1 class="mt-4 text-3xl sm:text-5xl font-extrabold leading-tight">القراءات</h1>
          <p class="mt-2 text-[15px] leading-relaxed max-w-md" style="color: rgb(255 255 255 / .78)">تصفح قراءات المخدومين.</p>
          <router-link to="/readings/new" class="rdl-btn-gold mt-6">
            <Icon name="plus" class="w-4 h-4" />
            تسجيل قراءة
          </router-link>
        </div>
      </section>

      <!-- التحميل -->
      <div v-if="loading" class="space-y-3 animate-pulse motion-reduce:animate-none">
        <div v-for="i in 5" :key="i" class="rdl-card flex items-center gap-3.5">
          <div class="rdl-skel w-12 h-12 !rounded-2xl"></div>
          <div class="space-y-2 flex-1">
            <div class="rdl-skel h-4 w-3/4"></div>
            <div class="rdl-skel h-3 w-1/2"></div>
          </div>
        </div>
      </div>

      <!-- خطأ -->
      <div v-else-if="errorMessage" class="rdl-card text-center py-10">
        <span class="rdl-chip t-coral mx-auto mb-3 !w-12 !h-12"><Icon name="alert" class="w-6 h-6" /></span>
        <p class="rdl-muted text-sm mb-4">{{ errorMessage }}</p>
        <button @click="loadReadings" class="rdl-btn-solid">إعادة المحاولة</button>
      </div>

      <!-- فاضي -->
      <div v-else-if="readings.length === 0" class="rdl-card text-center py-14">
        <div class="text-5xl mb-3">📖</div>
        <p class="font-extrabold mb-1">لا توجد قراءات بعد</p>
        <p class="rdl-muted text-sm mb-5">
          <span v-if="isAuthenticated">كن أول من يسجل قراءة!</span>
          <span v-else>سجل دخولك لتسجيل قراءة أو تصفح القراءات العامة</span>
        </p>
        <router-link v-if="!isAuthenticated" to="/login" class="rdl-btn-solid">تسجيل الدخول</router-link>
        <router-link v-else to="/readings/new" class="rdl-btn-solid">
          <Icon name="plus" class="w-4 h-4" />
          تسجيل قراءة جديدة
        </router-link>
      </div>

      <!-- القراءات -->
      <div v-else class="space-y-3">
        <article
          v-for="reading in readings"
          :key="reading.id"
          class="rdl-card rdl-item"
          :class="reading.visibility === 'public' ? 't-aqua' : 't-saffron'"
        >
          <div class="flex items-start gap-3.5">
            <span class="rdl-chip">📖</span>
            <div class="flex-1 min-w-0">
              <div class="flex items-start justify-between gap-3 mb-1">
                <h3 class="font-extrabold">{{ reading.book_name }} <span class="rdl-muted font-bold">· أصحاح {{ reading.chapter }}</span></h3>
                <span class="rdl-muted text-xs whitespace-nowrap font-semibold mt-1">{{ formatDate(reading.created_at) }}</span>
              </div>
              <p class="rdl-muted text-sm mb-3">{{ reading.member_name }} · {{ reading.country }}</p>
              <div class="flex items-center gap-2 flex-wrap">
                <span class="rdl-pill-soft">
                  {{ reading.visibility === 'public' ? '🌐 عامة' : '🔒 خاصة' }}
                </span>
                <span v-if="reading.notes && isAuthenticated" class="rdl-note">{{ reading.notes }}</span>
              </div>
            </div>
          </div>
        </article>
      </div>

      <!-- التنقل بين الصفحات -->
      <div v-if="!loading && readings.length > 0 && totalPages > 1" class="mt-6 flex items-center justify-center gap-3">
        <button @click="prevPage" :disabled="currentPage === 1" class="rdl-btn-line disabled:opacity-50 disabled:cursor-not-allowed">السابق</button>
        <span class="rdl-muted text-sm font-semibold tabular-nums">صفحة {{ currentPage }} من {{ totalPages }}</span>
        <button @click="nextPage" :disabled="currentPage === totalPages" class="rdl-btn-line disabled:opacity-50 disabled:cursor-not-allowed">التالي</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, h } from 'vue'
import { useRouter } from 'vue-router'
import api from '../api/client'

const ICONS = {
  plus: 'M12 5v14M5 12h14',
  alert: 'M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01',
}

const Icon = {
  props: { name: String },
  setup(props) {
    return () =>
      h('svg', {
        viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8,
        'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
      }, [h('path', { d: ICONS[props.name] || '' })])
  },
}

const router = useRouter()

const user = JSON.parse(localStorage.getItem('user') || '{}')
const token = localStorage.getItem('token')
const isAuthenticated = computed(() => !!token)

const readings = ref([])
const loading = ref(true)
const errorMessage = ref('')

// Pagination
const currentPage = ref(1)
const pageSize = 20
const totalPages = ref(1)

async function loadReadings() {
  loading.value = true
  errorMessage.value = ''
  try {
    // الـ API بيتعامل مع التوثيق عن طريق interceptor
    // لو مفيش token بيرجّع القراءات العامة بس
    const { data } = await api.get('/readings', {
      params: {
        page: currentPage.value,
        limit: pageSize,
      },
    })

    readings.value = data.data || data.readings || data
    totalPages.value = data.totalPages || Math.ceil((data.total || readings.value.length) / pageSize)
  } catch (e) {
    console.error('Failed to load readings:', e)
    errorMessage.value = e.response?.data?.message || 'فشل تحميل القراءات، تأكد من الاتصال بالإنترنت وحاول تاني'
  } finally {
    loading.value = false
  }
}

function nextPage() {
  if (currentPage.value < totalPages.value) {
    currentPage.value++
    loadReadings()
  }
}

function prevPage() {
  if (currentPage.value > 1) {
    currentPage.value--
    loadReadings()
  }
}

function formatDate(dateString) {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleDateString('ar-EG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

onMounted(loadReadings)
</script>

<style>
/* نفس هوية الداشبورد: حبر + لازورد + زعفران + أكوا + مرجاني */
.rdl {
  --hero: 11 27 58; --lapis: 47 91 255; --aqua: 14 165 146; --saffron: 232 163 23; --coral: 226 85 88;
  --page: 243 246 252; --card: 255 255 255; --line: 228 233 243; --text: 14 27 51; --muted: 99 112 140;
  background: rgb(var(--page)); color: rgb(var(--text));
}
:is(.dark, [data-theme='dark']) .rdl {
  --hero: 20 36 84; --lapis: 125 154 255; --aqua: 45 212 191; --saffron: 251 191 36; --coral: 255 120 120;
  --page: 8 14 30; --card: 15 25 50; --line: 33 47 84; --text: 232 238 251; --muted: 142 158 192;
}
.rdl .t-lapis { --tone: var(--lapis); }
.rdl .t-aqua { --tone: var(--aqua); }
.rdl .t-saffron { --tone: var(--saffron); }
.rdl .t-coral { --tone: var(--coral); }
.rdl .rdl-muted { color: rgb(var(--muted)); }

.rdl .rdl-hero {
  position: relative; overflow: hidden; border-radius: 2rem; color: #fff;
  background:
    radial-gradient(55% 90% at 100% 0%, rgb(47 91 255 / 0.5), transparent 62%),
    radial-gradient(50% 80% at 0% 100%, rgb(20 184 166 / 0.32), transparent 62%),
    rgb(var(--hero));
}
.rdl .rdl-pill { display: inline-flex; align-items: center; padding: 0.35rem 0.9rem; border-radius: 99px; font-size: 0.75rem; font-weight: 700; background: rgb(255 255 255 / 0.12); border: 1px solid rgb(255 255 255 / 0.18); }
.rdl .rdl-btn-gold, .rdl .rdl-btn-solid, .rdl .rdl-btn-line { display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem; border-radius: 1rem; font-size: 0.85rem; font-weight: 800; padding: 0.75rem 1.4rem; transition: all 0.15s; }
.rdl .rdl-btn-gold { background: rgb(var(--saffron)); color: #231703; box-shadow: 0 10px 24px -10px rgb(245 176 36 / 0.7); }
.rdl .rdl-btn-gold:hover { transform: translateY(-2px); }
.rdl .rdl-btn-solid { background: rgb(var(--hero)); color: #fff; }
.rdl .rdl-btn-solid:hover { transform: translateY(-1px); }
.rdl .rdl-btn-line { padding: 0.55rem 1.1rem; border: 1px solid rgb(var(--line)); color: rgb(var(--muted)); background: rgb(var(--card)); }
.rdl .rdl-btn-line:hover:not(:disabled) { color: rgb(var(--lapis)); border-color: rgb(var(--lapis) / 0.6); }

.rdl .rdl-card { background: rgb(var(--card)); border: 1px solid rgb(var(--line)); border-radius: 1.5rem; padding: 1.1rem; }
.rdl .rdl-skel { background: rgb(var(--line) / 0.7); border-radius: 0.6rem; }
.rdl .rdl-item { position: relative; overflow: hidden; padding: 1.15rem 1.25rem; transition: transform 0.15s ease, border-color 0.15s, box-shadow 0.15s; }
.rdl .rdl-item::before { content: ''; position: absolute; inset-block: 0; inset-inline-start: 0; width: 4px; background: rgb(var(--tone)); }
.rdl .rdl-item:hover { transform: translateY(-2px); border-color: rgb(var(--tone) / 0.55); box-shadow: 0 14px 30px -18px rgb(var(--tone) / 0.7); }
.rdl .rdl-chip { width: 3rem; height: 3rem; border-radius: 1rem; display: grid; place-items: center; flex-shrink: 0; font-size: 1.3rem; background: rgb(var(--tone, var(--lapis)) / 0.14); color: rgb(var(--tone, var(--lapis))); }
.rdl .rdl-pill-soft { display: inline-flex; align-items: center; padding: 0.18rem 0.7rem; border-radius: 99px; font-size: 0.72rem; font-weight: 800; background: rgb(var(--tone) / 0.13); color: rgb(var(--tone)); }
.rdl .rdl-note { padding: 0.18rem 0.7rem; border-radius: 99px; font-size: 0.72rem; font-weight: 600; background: rgb(var(--page)); border: 1px solid rgb(var(--line)); color: rgb(var(--muted)); }

.rdl a:focus-visible, .rdl button:focus-visible { outline: 2px solid rgb(var(--lapis)); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .rdl * { transition: none !important; animation: none !important; } }
</style>